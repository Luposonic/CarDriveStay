"use client";
import { useSyncExternalStore } from "react";
import { bookedPart, tripSpan, type SavedTrip, type TourStay, type Trip } from "@/domain/basket";

/** The visitor's tour lives in their browser: no account, and no personal details in it. */
const KEY = "cds-tour-v1";
const EMPTY: TourStay[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; stays: TourStay[] } = { raw: null, stays: EMPTY };

function cleanStays(parsed: unknown): TourStay[] {
  if (!Array.isArray(parsed)) return EMPTY;
  return parsed.filter((s) => s?.hotelId && s.offerId && s.checkin && s.checkout && s.total)
    // Tours saved before January 2027 called the room count "cars".
    .map(({ cars, ...s }) => ({ ...s, rooms: s.rooms ?? cars ?? 1 }));
}

export function readTour(): TourStay[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return cache.stays; }
  if (raw !== cache.raw) {
    let stays = EMPTY;
    try { stays = cleanStays(JSON.parse(raw ?? "[]")); } catch {}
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

/** Tours set aside for later, newest first. Like the tour itself, they live only in this browser. */
const TRIPS_KEY = "cds-trips-v1";
const NO_TRIPS: SavedTrip[] = [];
let tripsCache: { raw: string | null; trips: SavedTrip[] } = { raw: null, trips: NO_TRIPS };

function readTrips(): SavedTrip[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(TRIPS_KEY); } catch { return tripsCache.trips; }
  if (raw !== tripsCache.raw) {
    let trips = NO_TRIPS;
    try {
      const parsed = JSON.parse(raw ?? "[]");
      if (Array.isArray(parsed)) trips = parsed.filter((t) => t?.id && t.trip).map((t) => ({ ...t, stays: cleanStays(t.stays) })).filter((t) => t.stays.length);
    } catch {}
    tripsCache = { raw, trips };
  }
  return tripsCache.trips;
}

/** False when the browser refused to store them, so nothing else gets cleared on the strength of it. */
function writeTrips(trips: SavedTrip[]): boolean {
  try { localStorage.setItem(TRIPS_KEY, JSON.stringify(trips)); } catch { return false; }
  listeners.forEach((l) => l());
  return true;
}

export function useTrips(): SavedTrip[] | undefined {
  return useSyncExternalStore<SavedTrip[] | undefined>(subscribe, readTrips, () => undefined);
}

const currentTour = () => { const stays = readTour(); return stays.length ? { trip: tripFor(stays), stays } : undefined; };

/** Move the current tour to "Your trips", leaving room for a new one. */
export function archiveTour(): boolean {
  const now = currentTour();
  if (!now) return true;
  if (!writeTrips([{ id: crypto.randomUUID(), ...now }, ...readTrips()])) return false;
  updateTour(() => []);
  return true;
}

/** Delete the current tour. Hotels already booked move to "Your trips". Returns an undo, or undefined if nothing was deleted. */
export function deleteTour(): (() => void) | undefined {
  const now = currentTour();
  if (!now) return undefined;
  const kept = bookedPart(now);
  const id = crypto.randomUUID();
  if (kept && !writeTrips([{ id, ...kept }, ...readTrips()])) return undefined;
  updateTour(() => []);
  return () => {
    saveTrip(now.trip);
    updateTour(() => now.stays);
    if (kept) writeTrips(readTrips().filter((t) => t.id !== id));
  };
}

/** Make a saved trip the current tour again. Whatever was current takes its place in the list. */
export function reopenTrip(id: string): boolean {
  const found = readTrips().find((t) => t.id === id);
  if (!found || !archiveTour()) return false;
  saveTrip(found.trip);
  updateTour(() => found.stays);
  return writeTrips(readTrips().filter((t) => t.id !== id));
}

/** Delete a saved trip, keeping any booked hotels. Returns an undo. */
export function deleteTrip(id: string): (() => void) | undefined {
  const before = readTrips();
  const ok = writeTrips(before.flatMap((t) => {
    if (t.id !== id) return [t];
    const kept = bookedPart(t);
    return kept ? [{ id, ...kept }] : [];
  }));
  return ok ? () => {
    const was = before.find((t) => t.id === id)!;
    const now = readTrips();
    writeTrips(now.some((t) => t.id === id) ? now.map((t) => (t.id === id ? was : t)) : [was, ...now]);
  } : undefined;
}

/** A booking can finish after its tour was set aside, so tick it off there too. */
export function markTripBooked(bookingId: string) {
  const waiting = (s: TourStay) => s.bookingId === bookingId && !s.booked;
  const trips = readTrips();
  if (trips.some((t) => t.stays.some(waiting))) writeTrips(trips.map((t) => ({ ...t, stays: t.stays.map((s) => (waiting(s) ? { ...s, booked: true } : s)) })));
}
