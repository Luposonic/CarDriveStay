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
