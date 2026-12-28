"use client";
import { useEffect, useState } from "react";
import type { HotelRooms } from "@/app/api/hotel-rooms/route";
import type { StayDates, TourStay } from "@/domain/basket";
import { describeCancellation } from "@/domain/rates";
import { nightsBetween } from "@/domain/tour";
import { money } from "@/lib/format";

/**
 * "Stay all 3 nights here": the room just added, re-priced live for the longer stay. If that room isn't free
 * throughout, it offers the hotel's other rooms; if none is, it says so.
 */
export function StayLonger({ stay, dates, tripNights, onStay, onChooseRoom }: {
  stay: TourStay; dates: StayDates; tripNights: number; onStay: (s: TourStay) => void; onChooseRoom: () => void;
}) {
  const [result, setResult] = useState<{ rooms?: HotelRooms; failed?: boolean }>({});
  const { hotelId, adults, cars } = stay;
  const { checkin, checkout } = dates;
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/hotel-rooms?${new URLSearchParams({ hotelId, checkin, checkout, adults: String(adults), cars: String(cars) })}`, { signal: ctrl.signal })
      .then(async (r) => setResult(r.ok ? { rooms: await r.json() } : { failed: true }))
      .catch(() => { if (!ctrl.signal.aborted) setResult({ failed: true }); });
    return () => ctrl.abort();
  }, [hotelId, checkin, checkout, adults, cars]);

  const nights = nightsBetween(checkin, checkout);
  const label = nights === tripNights ? `Stay all ${nights} nights here` : `Stay ${nights} nights here instead`;
  const cls = "w-full cursor-pointer rounded border border-line bg-white px-5 py-3 transition hover:border-ink disabled:cursor-default disabled:hover:border-line";
  const { rooms, failed } = result;
  if (!rooms && !failed) return <button type="button" disabled className={cls}>{label}<span className="block text-sm text-ink/70">Checking the price…</span></button>;
  if (rooms && !rooms.offers.length) return <p className="py-1 text-center text-sm leading-relaxed text-ink/70">{stay.hotelName} has no rooms for {nights === tripNights ? `all ${nights}` : nights} nights.</p>;

  // Offers come cheapest first. Never swap a refundable room for a non-refundable one.
  const fixed = stay.cancellation === "Non-refundable";
  const same = rooms?.offers.find((o) => o.roomName === stay.roomName && o.boardName === stay.boardName && o.refundable === !fixed);
  if (!rooms || !same) {
    return <button type="button" onClick={onChooseRoom} className={cls}>{label}<span className="block text-sm text-ink/70">{failed ? "See rooms and prices" : "Your room isn't free throughout, so choose another"}</span></button>;
  }
  return (
    <button type="button" className={cls}
      onClick={() => onStay({ ...stay, ...dates, hotelId: rooms.hotelId, offerId: same.offerId, cancellation: describeCancellation(same), total: same.total, bookingId: undefined })}>
      {label}<span className="block text-sm text-ink/70">{money(same.total)} in total, same room</span>
    </button>
  );
}
