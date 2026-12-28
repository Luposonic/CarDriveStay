import "server-only";
import { randomUUID } from "node:crypto";
import {
  type Booking, type Guest, type Holder, type Occupancy, type Money,
  transition, isTerminal,
} from "@/domain/booking";
import { describeCancellation } from "@/domain/rates";
import { getHotelRates } from "@/providers/liteapi/rates";
import { prebookOffer } from "@/providers/liteapi/prebook";
import { bookPrebook, classifyBookData, getSupplierBooking } from "@/providers/liteapi/book";
import { getBooking, putBooking, withBookingLock } from "./booking-store";

/** Above this, the user must re-accept the price before paying. */
export const PRICE_CHANGE_TOLERANCE_PERCENT = 0;

export class BookingFlowError extends Error {
  constructor(public userMessage: string, public status = 400) { super(userMessage); }
}

async function load(id: string): Promise<Booking> {
  const b = await getBooking(id);
  if (!b) throw new BookingFlowError("Booking not found", 404);
  return b;
}

/**
 * Step 1: user picked a rate from a live rates response.
 * LiteAPI offerIds are tied to the search that produced them (a fresh search returns new ids),
 * so we don't re-search here. Prebook is the supplier-side validation: it returns the
 * authoritative price, room and cancellation terms, which replace what the browser showed.
 */
export async function startBooking(input: {
  hotelId: string; hotelName?: string; checkin: string; checkout: string;
  occupancies: Occupancy[]; offerId: string;
  shown: { total: Money; roomName?: string; boardName?: string; cancellation?: string };
}): Promise<Booking> {
  const now = new Date().toISOString();
  const b: Booking = {
    id: randomUUID().replace(/-/g, ""),
    state: "draft",
    supplier: "liteapi",
    hotelId: input.hotelId,
    hotelName: input.hotelName,
    checkin: input.checkin,
    checkout: input.checkout,
    occupancies: input.occupancies,
    offerId: input.offerId,
    roomName: input.shown.roomName,
    boardName: input.shown.boardName,
    quotedPrice: input.shown.total,
    quotedCancellation: input.shown.cancellation,
    clientReference: `ms-${randomUUID()}`,
    history: [],
    createdAt: now,
    updatedAt: now,
  };
  const checked = transition(b, "availability_checked", "Offer selected from live hotels/rates response");
  await putBooking(checked);
  return checked;
}

/**
 * Step 2: prebook with usePaymentSdk. Returns the SDK secretKey to hand to the browser once;
 * it is deliberately not persisted.
 */
export async function prebook(id: string): Promise<{ booking: Booking; secretKey: string; priceChanged: boolean }> {
  return withBookingLock(id, async () => {
    let b = await load(id);
    if (!["availability_checked", "prebooked", "payment_failed"].includes(b.state)) {
      throw new BookingFlowError(`Cannot prebook from state ${b.state}`, 409);
    }
    b = transition(b, "prebooking");
    await putBooking(b);
    try {
      const p = await prebookOffer(b.offerId).catch(async (e) => {
        // Offers go stale while someone builds a tour. Look for the same room on the same terms before giving up.
        const fresh = await findSameRate(b);
        if (!fresh) throw e;
        b = { ...b, offerId: fresh };
        return prebookOffer(fresh);
      });
      if (p.hotelId !== b.hotelId || (p.checkin && p.checkin !== b.checkin) || (p.checkout && p.checkout !== b.checkout)) {
        throw new Error("Prebook returned a different hotel or dates than requested");
      }
      const priceChanged = p.price.amount !== b.quotedPrice.amount || p.price.currency !== b.quotedPrice.currency;
      b = {
        ...transition(b, "prebooked", priceChanged ? `Price changed to ${p.price.amount} ${p.price.currency}` : undefined),
        prebookId: p.prebookId,
        transactionId: p.transactionId,
        prebookPrice: p.price,
        ...(p.offer ? {
          roomName: p.offer.roomName,
          boardName: p.offer.boardName,
          quotedCancellation: describeCancellation(p.offer),
        } : {}),
        lastError: undefined,
      };
      await putBooking(b);
      return { booking: b, secretKey: p.secretKey, priceChanged };
    } catch (e) {
      const message = e instanceof Error ? e.message : "Prebook failed";
      b = { ...transition(b, "availability_checked", "Prebook failed"), lastError: { message } };
      await putBooking(b);
      throw new BookingFlowError("We couldn't hold that rate. It may have sold out or changed. Please pick again.", 409);
    }
  });
}

/** A current offer id for the room, board and refundability this booking was made for, cheapest first. */
async function findSameRate(b: Booking): Promise<string | undefined> {
  const offers = await getHotelRates({ hotelId: b.hotelId, checkin: b.checkin, checkout: b.checkout, occupancies: b.occupancies });
  const refundable = b.quotedCancellation !== "Non-refundable";
  return offers.find((o) => o.offerId !== b.offerId && o.roomName === b.roomName && o.boardName === b.boardName && o.refundable === refundable)?.offerId;
}

/** Step 3: browser is about to submit the payment SDK form; capture guest details. */
export async function beginPayment(id: string, holder: Holder, guests: Guest[]): Promise<Booking> {
  return withBookingLock(id, async () => {
    let b = await load(id);
    if (b.state === "payment_pending") return b; // idempotent
    if (b.state !== "prebooked") throw new BookingFlowError(`Cannot pay from state ${b.state}`, 409);
    validateParty(holder, guests, b.occupancies.length);
    b = { ...transition(b, "payment_pending"), holder, guests };
    await putBooking(b);
    return b;
  });
}

/**
 * Step 4: returnUrl hit after the SDK payment. Calls /rates/book with TRANSACTION_ID.
 * Safe to call repeatedly: lock + state check + clientReference idempotency key.
 */
export async function finalise(id: string): Promise<Booking> {
  return withBookingLock(id, async () => {
    let b = await load(id);
    if (isTerminal(b.state)) return b;
    if (b.state === "booking_pending" && b.supplierBookingId) return reconcileLocked(b);
    if (b.state !== "payment_pending" && b.state !== "booking_pending") {
      throw new BookingFlowError(`Cannot finalise from state ${b.state}`, 409);
    }
    const { prebookId, transactionId, holder, guests, clientReference } = b;
    if (!prebookId || !transactionId || !holder || !guests) {
      throw new BookingFlowError("Booking is missing prebook or guest details", 409);
    }
    if (b.state === "payment_pending") {
      b = transition(b, "booking_pending", "Payment SDK returned; calling rates/book");
      await putBooking(b);
    }
    const out = await bookPrebook({ prebookId, transactionId, clientReference, holder, guests });
    b = applyOutcome(b, out);
    await putBooking(b);
    return b;
  });
}

/**
 * The payment SDK (Stripe under the hood) redirects to returnUrl with redirect_status.
 * Anything but "succeeded" means no money moved: record payment_failed and don't call book.
 */
export async function recordPaymentFailure(id: string, redirectStatus: string): Promise<Booking> {
  return withBookingLock(id, async () => {
    let b = await load(id);
    if (b.state !== "payment_pending") return b;
    b = { ...transition(b, "payment_failed", `Payment SDK redirect_status=${redirectStatus}`), lastError: { message: "Payment was not completed." } };
    await putBooking(b);
    return b;
  });
}

/** Re-check a pending booking with the supplier. */
export async function reconcile(id: string): Promise<Booking> {
  return withBookingLock(id, async () => reconcileLocked(await load(id)));
}

async function reconcileLocked(b: Booking): Promise<Booking> {
  if (b.state !== "booking_pending" || !b.supplierBookingId) return b;
  const data = await getSupplierBooking(b.supplierBookingId);
  b = applyOutcome(b, classifyBookData(data));
  await putBooking(b);
  return b;
}

function applyOutcome(b: Booking, out: Awaited<ReturnType<typeof bookPrebook>>): Booking {
  switch (out.kind) {
    case "confirmed":
      return {
        ...transition(b, "confirmed", `Supplier status ${out.data.status}`),
        supplierBookingId: out.data.bookingId,
        hotelName: out.data.hotel?.name ?? b.hotelName,
        hotelConfirmationCode: out.data.hotelConfirmationCode,
        supplierStatus: out.data.status,
        confirmation: redact(out.data),
        lastError: undefined,
      };
    case "pending":
      return {
        ...transition(b, "booking_pending", out.reason),
        supplierBookingId: out.data?.bookingId ?? b.supplierBookingId,
        supplierStatus: out.data?.status ?? b.supplierStatus,
      };
    case "failed":
      if (out.retryable) {
        return { ...transition(b, "booking_pending", `Retryable: ${out.message}`), lastError: { code: out.code, message: out.message } };
      }
      return { ...transition(b, "failed", out.message), lastError: { code: out.code, message: out.message } };
  }
}

const PII_KEYS = new Set(["email", "phone", "firstName", "lastName", "holder", "guests", "remarks"]);
function redact(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(redact);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, PII_KEYS.has(k) ? "[redacted]" : redact(x)]),
    );
  }
  return v;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateParty(holder: Holder, guests: Guest[], rooms: number) {
  const ok = (p: { firstName: string; lastName: string; email: string }) =>
    p.firstName?.trim() && p.lastName?.trim() && EMAIL.test(p.email ?? "");
  if (!ok(holder)) throw new BookingFlowError("Please enter the lead guest's name and a valid email.");
  if (guests.length < rooms || guests.some((g) => !ok(g) || g.occupancyNumber < 1 || g.occupancyNumber > rooms)) {
    throw new BookingFlowError("Each room needs a named guest with a valid email.");
  }
}

export type { Money };
