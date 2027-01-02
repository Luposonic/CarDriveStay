/** The tour a visitor is building by choosing rooms: one stay per hotel, in date order. Pure, so it is unit-tested. */
import type { Money } from "./booking";
import { addDays, nightsBetween, primaryId } from "./tour";

export type TourStay = {
  hotelId: string;
  hotelName: string;
  region: string;
  checkin: string;
  checkout: string;
  adults: number;
  rooms: number;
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

/** Compares hotels by their primary id, since one hotel can have several supplier records. */
const sameHotel = (a: string, b: string) => (primaryId(a) ?? a) === (primaryId(b) ?? b);

/**
 * Add a chosen room. Choosing again at the same hotel for overlapping dates swaps the room.
 * A tour that is fully booked, or has unbooked stays in the past, doesn't carry over into a new one.
 */
export function addStay(stays: TourStay[], stay: TourStay, today: string): TourStay[] {
  const current = stays.every((s) => s.booked) ? [] : dropPast(stays, today);
  return [...current.filter((s) => s.booked || !sameHotel(s.hotelId, stay.hotelId) || !overlaps(s, stay)), stay]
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

/** The whole tour's dates and party, as searched for. Stays fill it one after another. */
export type Trip = { region: string; checkin: string; checkout: string; adults: number; rooms: number };
export type StayDates = { checkin: string; checkout: string };

/** How long a new stop is, until the visitor can choose. Each stay's nights are its own checkin and checkout. */
export const DEFAULT_NIGHTS = 1;

/** The part of a saved tour still being worked on: nothing once it is all booked, and no lapsed dates. */
export function activeStays(stays: TourStay[], today: string): TourStay[] {
  return stays.every((s) => s.booked) ? [] : dropPast(stays, today);
}

/** Whether a tour in progress belongs to this trip: same party, and dates that overlap or touch. */
export function fitsTrip(stays: TourStay[], trip: Trip): boolean {
  if (!stays.length) return true;
  const { checkin, checkout } = tripSpan(stays);
  return stays.every((s) => s.adults === trip.adults && s.rooms === trip.rooms) && checkin <= trip.checkout && trip.checkin <= checkout;
}

/** The trip's dates, stretched if needed to cover every stay already chosen. */
export function tripSpan(stays: TourStay[], trip?: StayDates): StayDates {
  const all = [...stays, ...(trip ? [trip] : [])];
  return { checkin: all.map((s) => s.checkin).sort()[0], checkout: all.map((s) => s.checkout).sort().at(-1)! };
}

/** The first nights of the trip without a hotel, or undefined when every night is covered. */
export function nextStop(stays: TourStay[], trip: StayDates, nights = DEFAULT_NIGHTS): StayDates | undefined {
  let checkin = trip.checkin;
  for (let s; (s = stays.find((x) => x.checkin <= checkin && checkin < x.checkout)); ) checkin = s.checkout;
  if (checkin >= trip.checkout) return undefined;
  const limit = [trip.checkout, ...stays.map((s) => s.checkin).filter((d) => d > checkin)].sort()[0];
  const checkout = addDays(checkin, nights);
  return { checkin, checkout: checkout < limit ? checkout : limit };
}

/** The same stay run on through the free nights after it, or undefined when there are none. */
export function stretchStay(stays: TourStay[], stay: TourStay, trip: StayDates): StayDates | undefined {
  const checkout = [trip.checkout, ...stays.map((s) => s.checkin).filter((d) => d >= stay.checkout)].sort()[0];
  return checkout > stay.checkout ? { checkin: stay.checkin, checkout } : undefined;
}

export const totalNights = (stays: StayDates[]) => stays.reduce((n, s) => n + nightsBetween(s.checkin, s.checkout), 0);

/** The split hotel list and map for a trip, optionally with one hotel already open on its own dates. */
export function searchHref(t: Trip, open?: { hotelId: string } & Partial<StayDates>): string {
  return `/search?${new URLSearchParams({
    region: t.region, checkin: t.checkin, checkout: t.checkout, adults: String(t.adults), rooms: String(t.rooms),
    ...(open && { hotel: open.hotelId }), ...(open?.checkin && open.checkout && { in: open.checkin, out: open.checkout }),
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

/** A tour set aside in "Your trips", to reopen later. */
export type SavedTrip = { id: string; trip: Trip; stays: TourStay[] };

/** A tour's hotels in a few words: "Castel Monastero + 2 more". */
export const shortNames = (stays: TourStay[]) => `${stays[0].hotelName}${stays.length > 1 ? ` + ${stays.length - 1} more` : ""}`;

/** What survives deleting a tour: only the hotels already booked, if any, with the trip cut to their dates. */
export function bookedPart({ trip, stays }: Omit<SavedTrip, "id">): Omit<SavedTrip, "id"> | undefined {
  const booked = stays.filter((s) => s.booked);
  return booked.length ? { trip: { ...trip, ...tripSpan(booked) }, stays: booked } : undefined;
}

export function tripStatus(stays: TourStay[], today: string): "booked" | "part-booked" | "past" | "open" {
  if (stays.every((s) => s.booked)) return "booked";
  if (stays.some((s) => s.booked)) return "part-booked";
  return stays.some((s) => s.checkin < today) ? "past" : "open";
}
