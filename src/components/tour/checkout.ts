"use client";
import { nextStop, stayKey, type TourStay } from "@/domain/basket";
import { splitOccupancies } from "@/lib/search-params";
import type { PublicBooking } from "@/server/http";
import { readTour, tripFor, updateTour } from "./store";

export type CheckoutResult =
  | { kind: "go"; href: string }
  /** Something the visitor must see before paying. `gone` holds the keys of stays whose room has sold out. */
  | { kind: "stop"; message: string; gone: string[] };

const patch = (key: string, p: Partial<TourStay>) => updateTour((all) => all.map((s) => (stayKey(s) === key ? { ...s, ...p } : s)));

async function post(url: string, body?: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  return { ok: res.ok, body: await res.json().catch(() => ({})) };
}

/** Reuse the booking already started for this stay unless it ended badly, so nobody pays twice. */
async function ensureBooking(s: TourStay): Promise<PublicBooking> {
  if (s.bookingId) {
    const res = await fetch(`/api/bookings/${s.bookingId}`);
    if (!res.ok && res.status !== 404) throw new Error("Could not check your booking");
    if (res.ok) {
      const b: PublicBooking = await res.json();
      if (b.state !== "failed" && b.state !== "cancelled") return b;
    }
  }
  const { ok, body } = await post("/api/bookings", {
    hotelId: s.hotelId, hotelName: s.hotelName, offerId: s.offerId, checkin: s.checkin, checkout: s.checkout,
    occupancies: splitOccupancies(s.adults, s.rooms),
    shown: { total: s.total, roomName: s.roomName, boardName: s.boardName, cancellation: s.cancellation },
  });
  if (!ok) throw new Error(body.error ?? "Could not start booking");
  patch(stayKey(s), { bookingId: body.id });
  return body;
}

/**
 * Continue to checkout. One hotel goes straight there. With several, every room is re-checked with its
 * hotel first, so a sold-out second stop shows up before the first one is paid for.
 */
export async function startCheckout(): Promise<CheckoutResult> {
  const started: { stay: TourStay; booking: PublicBooking }[] = [];
  for (const stay of readTour().filter((s) => !s.booked)) {
    const booking = await ensureBooking(stay);
    if (booking.state === "confirmed") patch(stayKey(stay), { booked: true });
    // Payment was opened or taken for this one: settle it before anything else.
    else if (booking.state === "payment_pending" || booking.state === "booking_pending") return { kind: "go", href: `/booking/${booking.id}/return` };
    else started.push({ stay, booking });
  }
  if (!started.length) return { kind: "stop", message: "Every hotel on this tour is already booked.", gone: [] };

  const stays = readTour();
  if (nextStop(stays, tripFor(stays))) return { kind: "stop", message: "Some nights of your trip have no hotel yet. Add one, stay longer, or shorten the trip before you pay.", gone: [] };

  if (started.length > 1) {
    const checks = await Promise.all(started.map(async ({ stay, booking }) => ({ stay, ...(await post(`/api/bookings/${booking.id}/prebook`)) })));
    const gone = checks.filter((c) => !c.ok);
    if (gone.length) {
      return {
        kind: "stop", gone: gone.map((c) => stayKey(c.stay)),
        message: `I couldn't hold your room at ${gone.map((c) => c.stay.hotelName).join(" or ")}. Choose another room or remove it. Nothing has been charged for ${gone.length > 1 ? "those stays" : "that stay"}.`,
      };
    }
    const moved = checks.filter((c) => {
      const p = (c.body.booking as PublicBooking).prebookPrice;
      return p && (p.amount !== c.stay.total.amount || p.currency !== c.stay.total.currency);
    });
    if (moved.length) {
      moved.forEach((c) => patch(stayKey(c.stay), { total: c.body.booking.prebookPrice }));
      return {
        kind: "stop", gone: [],
        message: `The price at ${moved.map((c) => c.stay.hotelName).join(" and ")} changed when I checked with the hotel. The new price is in your tour. Continue if you're happy with it.`,
      };
    }
  }
  return { kind: "go", href: `/booking/${started[0].booking.id}` };
}
