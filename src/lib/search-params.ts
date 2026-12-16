/** Parse and validate search inputs from the URL. Pure, so it is unit-tested. */

export type ParsedSearch = {
  checkin: string;
  checkout: string;
  adults: number;
  nights: number;
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Default: two nights, starting 30 days from today. Far enough out for sandbox inventory. */
export function defaultDates(today = new Date()): { checkin: string; checkout: string } {
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) + 30 * DAY);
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

  const fallback: ParsedSearch = { ...defaults, adults: 2, nights: 2 };
  if (!ISO.test(checkin) || !ISO.test(checkout)) return { ok: false, error: "Dates must be YYYY-MM-DD.", value: fallback };

  const ci = Date.parse(checkin + "T00:00:00Z");
  const co = Date.parse(checkout + "T00:00:00Z");
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (Number.isNaN(ci) || Number.isNaN(co)) return { ok: false, error: "Those dates are not valid.", value: fallback };
  if (ci < todayUtc) return { ok: false, error: "Check-in can't be in the past.", value: fallback };
  const nights = Math.round((co - ci) / DAY);
  if (nights < 1) return { ok: false, error: "Check-out must be after check-in.", value: fallback };
  if (nights > 30) return { ok: false, error: "Searches are limited to 30 nights.", value: fallback };
  if (!Number.isInteger(adults) || adults < 1 || adults > 6)
    return { ok: false, error: "Adults must be between 1 and 6.", value: fallback };

  return { ok: true, value: { checkin, checkout, adults, nights } };
}
