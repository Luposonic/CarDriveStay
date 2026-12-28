"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { basketTotal, stayKey, type TourStay } from "@/domain/basket";
import { money } from "@/lib/format";
import { updateTour, useTour } from "./store";
import { CheckoutButton } from "./CheckoutButton";

/** Header link back to the tour, once there is one. */
export function TourNavLink() {
  const n = useTour()?.length;
  return n ? <Link href="/tour" className="whitespace-nowrap hover:text-oxblood"><span className="hidden sm:inline">Your tour</span><span className="sm:hidden">Tour</span> ({n})</Link> : null;
}

/** Sits where the date picker was on a hotel's rooms page. */
export function TourSoFar() {
  const stays = useTour();
  if (!stays?.length || stays.every((s) => s.booked)) return null;
  const total = basketTotal(stays);
  return (
    <Link href="/tour" className="block rounded border border-line bg-white p-4 transition hover:border-ink">
      <span className="eyebrow block text-oxblood">Your tour so far</span>
      <span className="mt-1.5 flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate">{stays.map((s) => s.hotelName).join(", ")}</span>
        {total && <span className="shrink-0">{money(total, 0)}</span>}
      </span>
    </Link>
  );
}

const place = (stays: TourStay[] | undefined, bookingId: string) => stays?.findIndex((s) => s.bookingId === bookingId) ?? -1;

/** "Hotel 2 of 3" on the checkout, when the booking is part of a longer tour. */
export function TourStep({ bookingId }: { bookingId: string }) {
  const stays = useTour();
  const i = place(stays, bookingId);
  if (!stays || i < 0 || stays.length < 2) return null;
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p className="eyebrow text-oxblood">Hotel {i + 1} of {stays.length} on your tour</p>
      <Link href="/tour" className="shrink-0 text-xs text-ink/70 hover:text-ink">Your tour</Link>
    </div>
  );
}

/** On the confirmation page: tick this hotel off, then lead on to the next one that still needs booking. */
export function TourNext({ bookingId, children }: { bookingId: string; children: React.ReactNode }) {
  const stays = useTour();
  const [stop, setStop] = useState<string>();
  const mine = stays?.[place(stays, bookingId)];
  const mark = mine && !mine.booked ? stayKey(mine) : undefined;
  useEffect(() => {
    if (mark) updateTour((all) => all.map((s) => (stayKey(s) === mark ? { ...s, booked: true } : s)));
  }, [mark]);

  if (!stays || !mine || stays.length < 2) return children;
  const left = stays.filter((s) => !s.booked && s !== mine);
  if (!left.length) {
    return (
      <div className="space-y-3 rounded border border-line bg-white p-5">
        <p>All {stays.length} hotels on your tour are booked.</p>
        <Link href="/tour" className="block rounded bg-ink px-5 py-3 text-center text-white transition hover:bg-oxblood">See the whole tour</Link>
      </div>
    );
  }
  return (
    <div className="space-y-3 rounded border border-line bg-white p-5">
      <p className="eyebrow text-oxblood">{stays.length - left.length} of {stays.length} booked</p>
      <p>Next: {left[0].hotelName}. It isn&apos;t booked until you&apos;ve paid for it.</p>
      <CheckoutButton onStop={(r) => setStop(r?.message)} className="w-full">Book the next hotel</CheckoutButton>
      {stop && <p role="alert" className="text-sm text-oxblood">{stop} <Link href="/tour" className="underline underline-offset-2">Go to your tour</Link></p>}
    </div>
  );
}
