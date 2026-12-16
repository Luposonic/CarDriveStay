export function money(m: { amount: number; currency: string }, digits = 2) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: m.currency, maximumFractionDigits: digits }).format(m.amount);
}
