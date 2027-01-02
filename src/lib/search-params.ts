/** Parse and validate search inputs from the URL. Pure, so it is unit-tested. */

export type ParsedSearch = {
  checkin: string;
  checkout: string;
  adults: number;
  rooms: number;
  nights: number;
  /** One LiteAPI occupancy (room) per entry. */
  occupancies: { adults: number }[];
};

export const MAX_ADULTS = 16;
export const MAX_ROOMS = 8;
export const MAX_PER_ROOM = 4;
export const MAX_NIGHTS = 30;

/**
 * Split adults across rooms as evenly as possible, larger rooms first.
 * 5 adults in 2 rooms -> [3, 2]. Assumes 1 <= rooms <= adults.
 */
export function splitOccupancies(adults: number, rooms: number): { adults: number }[] {
  const base = Math.floor(adults / rooms);
  const extra = adults % rooms;
  return Array.from({ length: rooms }, (_, i) => ({ adults: base + (i < extra ? 1 : 0) }));
}

/** How many rooms a party can book: at least one person in each, and no room over-full. */
export function roomLimits(adults: number): { min: number; max: number } {
  return { min: Math.ceil(adults / MAX_PER_ROOM), max: Math.min(adults, MAX_ROOMS) };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** The second Tuesday of a month (0-based), as UTC milliseconds. */
function secondTuesday(year: number, month: number): number {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  return Date.UTC(year, month, 1 + ((2 - first + 7) % 7) + 7);
}

/**
 * Default: two midweek nights in the next driving season, mid May or mid September, at least 45 days away.
 * Most of our hotels have rates then; in winter and close to today few do. Checked against live rates on
 * 2026-12-31: 18 of 21 hotels priced for 11 May 2027 and 14 for 14 September, against 9 for 30 January.
 */
export function defaultDates(today = new Date()): { checkin: string; checkout: string } {
  const y = today.getUTCFullYear();
  const start = new Date([secondTuesday(y, 4), secondTuesday(y, 8), secondTuesday(y + 1, 4)].find((d) => d >= today.getTime() + 45 * DAY)!);
  return { checkin: toIsoDate(start), checkout: toIsoDate(new Date(start.getTime() + 2 * DAY)) };
}

export function parseSearch(
  params: Record<string, string | string[] | undefined>,
  today = new Date(),
): { ok: true; value: ParsedSearch } | { ok: false; error: string; value: ParsedSearch } {
  const first = (k: string) => (Array.isArray(params[k]) ? params[k]?.[0] : params[k]) as string | undefined;
  const defaults = defaultDates(today);
  const checkin = first("checkin") || defaults.checkin;
  const checkout = first("checkout") || defaults.checkout;
  const adults = Number(first("adults") || 2);
  // Links shared before January 2027 say "cars" for the room count.
  const rooms = Number(first("rooms") || first("cars") || 1);

  const fallback: ParsedSearch = { ...defaults, adults: 2, rooms: 1, nights: 2, occupancies: [{ adults: 2 }] };
  if (!ISO.test(checkin) || !ISO.test(checkout)) return { ok: false, error: "Dates must be YYYY-MM-DD.", value: fallback };

  const ci = Date.parse(checkin + "T00:00:00Z");
  const co = Date.parse(checkout + "T00:00:00Z");
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (Number.isNaN(ci) || Number.isNaN(co)) return { ok: false, error: "Those dates are not valid.", value: fallback };
  if (ci < todayUtc) return { ok: false, error: "Check-in can't be in the past.", value: fallback };
  const nights = Math.round((co - ci) / DAY);
  if (nights < 1) return { ok: false, error: "Check-out must be after check-in.", value: fallback };
  if (nights > MAX_NIGHTS) return { ok: false, error: `Searches are limited to ${MAX_NIGHTS} nights.`, value: fallback };
  if (!Number.isInteger(adults) || adults < 1 || adults > MAX_ADULTS)
    return { ok: false, error: `People must be between 1 and ${MAX_ADULTS}.`, value: fallback };
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > MAX_ROOMS)
    return { ok: false, error: `Rooms must be between 1 and ${MAX_ROOMS}.`, value: fallback };
  if (rooms > adults) return { ok: false, error: "Each room needs at least one person, so there can't be more rooms than people.", value: fallback };
  if (Math.ceil(adults / rooms) > MAX_PER_ROOM)
    return { ok: false, error: `That's more than ${MAX_PER_ROOM} people per room. Add another room.`, value: fallback };

  return { ok: true, value: { checkin, checkout, adults, rooms, nights, occupancies: splitOccupancies(adults, rooms) } };
}
