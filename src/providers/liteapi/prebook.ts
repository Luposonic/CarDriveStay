import "server-only";
import { liteFetch } from "./client";
import type { LitePrebookData } from "./booking-types";

export interface PrebookResult {
  prebookId: string;
  price: { amount: number; currency: string };
  priceDifferencePercent?: number;
  cancellationChanged?: boolean;
  transactionId: string;
  /** Payment SDK secret. Passed to the browser once for the SDK; never stored or logged. */
  secretKey: string;
}

export async function prebookOffer(offerId: string): Promise<PrebookResult> {
  const res = await liteFetch<{ data: LitePrebookData }>("/rates/prebook", {
    method: "POST",
    host: "book",
    operation: "rates.prebook",
    body: { offerId, usePaymentSdk: true },
  });
  const d = res.data;
  if (!d?.prebookId || !d.transactionId || !d.secretKey) {
    throw new Error("Prebook response missing prebookId, transactionId or secretKey");
  }
  return {
    prebookId: d.prebookId,
    price: { amount: d.price, currency: d.currency },
    priceDifferencePercent: d.priceDifferencePercent,
    cancellationChanged: d.cancellationChanged,
    transactionId: d.transactionId,
    secretKey: d.secretKey,
  };
}
