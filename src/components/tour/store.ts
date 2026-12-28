"use client";
import { useSyncExternalStore } from "react";
import type { TourStay } from "@/domain/basket";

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
      if (Array.isArray(parsed)) stays = parsed.filter((s) => s?.hotelId && s.offerId && s.checkin && s.checkout && s.total);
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
