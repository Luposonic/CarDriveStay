/** The tour a visitor is building by choosing rooms: one stay per hotel, in date order. Pure, so it is unit-tested. */
import type { Money } from "./booking";
import { addDays } from "./tour";

export type TourStay = {
  hotelId: string;
  hotelName: string;
  region: string;
  checkin: string;
  checkout: string;
  adults: number;
  cars: number;
  offerId: string;
  roomName: string;
  boardName?: string;
  cancellation: string;
  total: Money;
  /** Set once checkout has started for this stay. */
  bookingId?: string;
  booked?: boolean;
};

export const stayKey = (s: Pick<TourStay, "hotelId" | "checkin">) => `${s.hotelId}:${s.checkin}`;

const overlaps = (a: TourStay, b: TourStay) => a.checkin < b.checkout && b.checkin < a.checkout;

/**
 * Add a chosen room. Choosing again at the same hotel for overlapping dates swaps the room.
 * A tour that is fully booked, or has unbooked stays in the past, doesn't carry over into a new one.
 */
export function addStay(stays: TourStay[], stay: TourStay, today: string): TourStay[] {
  const current = stays.every((s) => s.booked) ? [] : dropPast(stays, today);
  return [...current.filter((s) => s.booked || s.hotelId !== stay.hotelId || !overlaps(s, stay)), stay]
    .sort((a, b) => a.checkin.localeCompare(b.checkin));
}

export function dropPast(stays: TourStay[], today: string): TourStay[] {
  return stays.filter((s) => s.booked || s.checkin >= today);
}

/** The first two neighbouring stays whose dates clash, if any. */
export function findClash(stays: TourStay[]): [TourStay, TourStay] | undefined {
  for (let i = 0; i < stays.length; i++) {
    for (let j = i + 1; j < stays.length; j++) if (overlaps(stays[i], stays[j])) return [stays[i], stays[j]];
  }
}

/** The day the next hotel should start: when the last one ends. */
export function nextCheckin(stays: TourStay[]): string | undefined {
  return stays.map((s) => s.checkout).sort().at(-1);
}

/** Sum of the stays, or undefined when they are priced in different currencies. */
export function basketTotal(stays: TourStay[]): Money | undefined {
  const currency = stays[0]?.total.currency;
  if (!currency || stays.some((s) => s.total.currency !== currency)) return undefined;
  return { amount: stays.reduce((n, s) => n + s.total.amount, 0), currency };
}

export function stayHref(s: { hotelId: string; hotelName: string; region: string; checkin: string; checkout: string; adults: number; cars: number }): string {
  return `/stays/${encodeURIComponent(s.hotelId)}?${new URLSearchParams({
    checkin: s.checkin, checkout: s.checkout, adults: String(s.adults), cars: String(s.cars), region: s.region, name: s.hotelName, from: "tour",
  })}`;
}

export type TourDay = {
  date: string;
  /** Hotels checked out of, slept in on both sides of, and checked in to on this day. */
  leaving: TourStay[];
  staying: TourStay[];
  arriving: TourStay[];
};

/** Every day of the tour from first check-in to last check-out. A day with all three lists empty is a gap. */
export function tourDays(stays: TourStay[]): TourDay[] {
  const end = nextCheckin(stays);
  if (!end) return [];
  const days: TourDay[] = [];
  for (let date = stays.map((s) => s.checkin).sort()[0]; date <= end; date = addDays(date, 1)) {
    days.push({
      date,
      leaving: stays.filter((s) => s.checkout === date),
      staying: stays.filter((s) => s.checkin < date && date < s.checkout),
      arriving: stays.filter((s) => s.checkin === date),
    });
  }
  return days;
}
