/** A multi-stop driving tour: ordered stays at curated hotels. Pure, so it is unit-tested. */
import { CURATED_HOTELS, findCurated, type CuratedHotel } from "./curated-hotels";
import { HOTEL_COORDS } from "./hotel-coords";
import { REGIONS } from "./regions";
import { defaultDates, parseSearch } from "@/lib/search-params";

export type TourStop = { hotelId: string; checkin: string; checkout: string };
export type Tour = { adults: number; rooms: number; stops: TourStop[] };

export const MAX_STOPS = 8;
const DAY = 86_400_000;

export const emptyTour = (): Tour => ({ adults: 2, rooms: 1, stops: [] });

export function addDays(iso: string, n: number): string {
  return new Date(Date.parse(iso + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
}

export function nightsBetween(checkin: string, checkout: string): number {
  return Math.round((Date.parse(checkout + "T00:00:00Z") - Date.parse(checkin + "T00:00:00Z")) / DAY);
}

/** The canonical id for a hotel: its first LiteAPI id. */
export function primaryId(id: string): string | undefined {
  return findCurated(id)?.liteapiIds[0];
}

export type TourHotel = CuratedHotel & { id: string; regionName: string; coords?: { lat: number; lng: number } };

export function tourHotel(id: string): TourHotel | undefined {
  const c = findCurated(id);
  if (!c) return undefined;
  const pid = c.liteapiIds[0];
  return { ...c, id: pid, regionName: REGIONS.find((r) => r.slug === c.region)?.name ?? c.region, coords: HOTEL_COORDS[pid] };
}

export const allTourHotels = (): TourHotel[] => CURATED_HOTELS.map((c) => tourHotel(c.liteapiIds[0])!);

/** Add a hotel at the end: it starts the day the previous stop ends, for two nights. */
export function appendStop(tour: Tour, hotelId: string, today = new Date()): Tour {
  if (tour.stops.length >= MAX_STOPS) return tour;
  const last = tour.stops.at(-1);
  const checkin = last ? last.checkout : defaultDates(today).checkin;
  return { ...tour, stops: [...tour.stops, { hotelId, checkin, checkout: addDays(checkin, 2) }] };
}

/** Move a stop and keep the chain of dates continuous from the first check-in, preserving each stop's nights. */
export function moveStop(tour: Tour, from: number, to: number): Tour {
  if (to < 0 || to >= tour.stops.length || from === to) return tour;
  const stops = [...tour.stops];
  const [s] = stops.splice(from, 1);
  stops.splice(to, 0, s);
  return { ...tour, stops: rechain(stops, tour.stops[0].checkin) };
}

export function removeStop(tour: Tour, index: number): Tour {
  const stops = tour.stops.filter((_, i) => i !== index);
  return { ...tour, stops: stops.length ? rechain(stops, tour.stops[0].checkin) : [] };
}

/** Change a stop's nights and shift every later stop so the tour stays back to back. */
export function setNights(tour: Tour, index: number, nights: number): Tour {
  const n = Math.max(1, Math.min(14, Math.round(nights)));
  const stops = tour.stops.map((s, i) => (i === index ? { ...s, checkout: addDays(s.checkin, n) } : s));
  return { ...tour, stops: rechain(stops, stops[0].checkin) };
}

/** Change the start date of the whole tour. */
export function setStart(tour: Tour, checkin: string): Tour {
  return tour.stops.length ? { ...tour, stops: rechain(tour.stops, checkin) } : tour;
}

function rechain(stops: TourStop[], start: string): TourStop[] {
  let d = start;
  return stops.map((s) => {
    const n = Math.max(1, nightsBetween(s.checkin, s.checkout));
    const out = { ...s, checkin: d, checkout: addDays(d, n) };
    d = out.checkout;
    return out;
  });
}

/** Check a tour from an untrusted source (the browser or the model). Returns a clean tour or errors. */
export function validateTour(input: unknown, today = new Date()): { ok: true; tour: Tour } | { ok: false; errors: string[] } {
  const t = input as Partial<Tour> | null;
  const errors: string[] = [];
  if (!t || typeof t !== "object" || !Array.isArray(t.stops)) return { ok: false, errors: ["Tour must have a stops list."] };
  if (t.stops.length > MAX_STOPS) errors.push(`A tour can have at most ${MAX_STOPS} stops.`);
  const adults = Number(t.adults);
  const rooms = Number(t.rooms);
  const stops: TourStop[] = [];
  t.stops.slice(0, MAX_STOPS).forEach((raw, i) => {
    const s = raw as Partial<TourStop>;
    const id = typeof s?.hotelId === "string" ? primaryId(s.hotelId) : undefined;
    if (!id) {
      errors.push(`Stop ${i + 1}: "${String(s?.hotelId)}" is not on the curated hotel list.`);
      return;
    }
    const p = parseSearch({ checkin: s.checkin, checkout: s.checkout, adults: String(adults), rooms: String(rooms) }, today);
    if (!p.ok) errors.push(`Stop ${i + 1}: ${p.error}`);
    stops.push({ hotelId: id, checkin: String(s.checkin), checkout: String(s.checkout) });
  });
  for (let i = 1; i < stops.length; i++) {
    if (stops[i].checkin < stops[i - 1].checkout) errors.push(`Stop ${i + 1} starts before stop ${i} ends.`);
  }
  return errors.length ? { ok: false, errors } : { ok: true, tour: { adults, rooms, stops } };
}

/** Straight-line distance in km. The map shows real driving routes; this is only a rough guide for the planner. */
export function crowKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)));
}
