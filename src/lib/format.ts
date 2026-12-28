export function money(m: { amount: number; currency: string }, digits = 2) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: m.currency, maximumFractionDigits: digits }).format(m.amount);
}

/** Minutes as "1 h 20 min". */
export function hm(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

/** An ISO date formatted in UTC, so it never slips a day. */
export function formatDay(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(iso + "T00:00:00Z"));
}

/** One-line address. Some supplier records already hold the postcode and town in the street line, so don't repeat them. */
export function postalAddress(h: { address?: string; zip?: string; city?: string }): string | undefined {
  const street = h.address?.trim();
  if (!street) return undefined;
  if (h.zip && street.includes(h.zip)) return street;
  return [street, [h.zip, h.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/** Supplier phone numbers are international but not always marked so: "33-4-94 98 37 77" -> "+33 4 94 98 37 77". */
export function phoneNumber(raw?: string): string | undefined {
  const n = raw?.trim().replace(/-/g, " ");
  return n ? (n.startsWith("+") ? n : `+${n}`) : undefined;
}
