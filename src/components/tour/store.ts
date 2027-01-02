"use client";
import { useSyncExternalStore } from "react";
import { tripSpan, type TourStay, type Trip } from "@/domain/basket";

/** The visitor's tour lives in their browser: no account, and no personal details in it. */
const KEY = "cds-tour-v1";
const EMPTY: TourStay[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; stays: TourStay[] } = { raw: null, stays: EMPTY };

export function readTour(): TourStay[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return cache.stays; }
  if (raw !== cache.raw) {
    let stays = EMPTY;
    try {
      const parsed = JSON.parse(raw ?? "[]");
      if (Array.isArray(parsed)) stays = parsed.filter((s) => s?.hotelId && s.offerId && s.checkin && s.checkout && s.total)
        // Tours saved before January 2027 called the room count "cars".
        .map(({ cars, ...s }) => ({ ...s, rooms: s.rooms ?? cars ?? 1 }));
    } catch {}
    cache = { raw, stays };
  }
  return cache.stays;
}

export function updateTour(fn: (stays: TourStay[]) => TourStay[]) {
  const stays = fn(readTour());
  const raw = JSON.stringify(stays);
  cache = { raw, stays };
  try { localStorage.setItem(KEY, raw); } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => { listeners.delete(l); window.removeEventListener("storage", l); };
}

/** Undefined while server rendering and hydrating, when the tour can't be known yet. */
export function useTour(): TourStay[] | undefined {
  return useSyncExternalStore<TourStay[] | undefined>(subscribe, readTour, () => undefined);
}

/** The trip last searched for, so "Add another hotel" can reopen the map on the same dates. */
const TRIP_KEY = "cds-trip-v1";

export function saveTrip(trip: Trip) {
  try { localStorage.setItem(TRIP_KEY, JSON.stringify(trip)); } catch {}
}

/** End (or start) the trip where its hotels do, giving up the nights without one. */
export function trimTrip(stays: TourStay[]) {
  saveTrip({ ...tripFor(stays), ...tripSpan(stays) });
  updateTour((all) => [...all]); // the trip isn't part of the tour, so prompt a re-render
}

/** The trip a tour belongs to. Falls back to the tour's own dates when no search was saved. */
export function tripFor(stays: TourStay[]): Trip {
  let saved: Partial<Trip> = {};
  try { saved = JSON.parse(localStorage.getItem(TRIP_KEY) ?? "{}") ?? {}; } catch {}
  const [first] = stays;
  const own = tripSpan(stays);
  const joins = saved.checkin && saved.checkout && saved.checkin <= own.checkout && own.checkin <= saved.checkout;
  return {
    region: saved.region ?? first.region, adults: first.adults, rooms: first.rooms,
    ...(joins ? tripSpan(stays, { checkin: saved.checkin!, checkout: saved.checkout! }) : own),
  };
}
