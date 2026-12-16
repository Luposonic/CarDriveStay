import "server-only";
import { randomUUID } from "node:crypto";
import {
  type Booking, type Guest, type Holder, type Occupancy, type Money,
  transition, isTerminal,
} from "@/domain/booking";
import type { RoomOffer } from "@/domain/rates";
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
 * Step 1: user picked a rate. We re-check it is still in a live rates response
 * (never trust price or offerId from the browser), then create the draft booking.
 */
export async function startBooking(input: {
  hotelId: string; hotelName?: string; checkin: string; checkout: string;
  occupancies: Occupancy[]; offerId: string;
}): Promise<Booking> {
  const now = new Date().toISOString();
  let b: Booking = {
    id: randomUUID().replace(/-/g, ""),
    state: "draft",
    supplier: "liteapi",
    hotelId: input.hotelId,
    hotelName: input.hotelName,
    checkin: input.checkin,
    checkout: input.checkout,
    occupancies: input.occupancies,
    offerId: input.offerId,
    quotedPrice: { amount: 0, currency: "EUR" },
    clientReference: `ms-${randomUUID()}`,
    history: [],
    createdAt: now,
    updatedAt: now,
  };
  const offers = await getHotelRates(input);
  const offer: RoomOffer | undefined = offers.find((o) => o.offerId === input.offerId);
  if (!offer) {
    b = { ...transition(b, "failed", "Offer not in live rates"), lastError: { message: "Rate no longer available" } };
    await putBooking(b);
    throw new BookingFlowError("That rate is no longer available. Please choose another.", 410);
  }
  b = {
    ...transition(b, "availability_checked", "Offer confirmed in live rates"),
    roomName: offer.roomName,
    boardName: offer.boardName,
    quotedPrice: offer.total,
    quotedCancellation: describeCancellation(offer),
  };
  await putBooking(b);
  return b;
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
      const p = await prebookOffer(b.offerId);
      const priceChanged = p.price.amount !== b.quotedPrice.amount || p.price.currency !== b.quotedPrice.currency;
      b = {
        ...transition(b, "prebooked", priceChanged ? `Price changed to ${p.price.amount} ${p.price.currency}` : undefined),
        prebookId: p.prebookId,
        transactionId: p.transactionId,
        prebookPrice: p.price,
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
