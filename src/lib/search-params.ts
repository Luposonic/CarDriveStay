/** Parse and validate search inputs from the URL. Pure, so it is unit-tested. */

export type ParsedSearch = {
  checkin: string;
  checkout: string;
  adults: number;
  /** Number of cars in the party. Each car's occupants get their own room. */
  cars: number;
  nights: number;
  /** One LiteAPI occupancy (room) per car. */
  occupancies: { adults: number }[];
};

export const MAX_ADULTS = 16;
export const MAX_CARS = 8;
export const MAX_PER_ROOM = 4;
export const MAX_NIGHTS = 30;

/**
 * Split adults across one room per car as evenly as possible, larger rooms first.
 * 5 adults in 2 cars -> [3, 2]. Assumes 1 <= cars <= adults.
 */
export function splitOccupancies(adults: number, cars: number): { adults: number }[] {
  const base = Math.floor(adults / cars);
  const extra = adults % cars;
  return Array.from({ length: cars }, (_, i) => ({ adults: base + (i < extra ? 1 : 0) }));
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
  const cars = Number(first("cars") || 1);

  const fallback: ParsedSearch = { ...defaults, adults: 2, cars: 1, nights: 2, occupancies: [{ adults: 2 }] };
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
    return { ok: false, error: `Adults must be between 1 and ${MAX_ADULTS}.`, value: fallback };
  if (!Number.isInteger(cars) || cars < 1 || cars > MAX_CARS)
    return { ok: false, error: `Cars must be between 1 and ${MAX_CARS}.`, value: fallback };
  if (cars > adults) return { ok: false, error: "Each car needs at least one adult, so cars can't exceed adults.", value: fallback };
  if (Math.ceil(adults / cars) > MAX_PER_ROOM)
    return { ok: false, error: `That's more than ${MAX_PER_ROOM} people per car and room. Add another car.`, value: fallback };

  return { ok: true, value: { checkin, checkout, adults, cars, nights, occupancies: splitOccupancies(adults, cars) } };
}
