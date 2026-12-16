import "server-only";
import { liteFetch } from "./client";
import type { LitePrebookData } from "./booking-types";
import { toRoomOffer } from "./rates";
import type { RoomOffer } from "@/domain/rates";

export interface PrebookResult {
  prebookId: string;
  price: { amount: number; currency: string };
  priceDifferencePercent?: number;
  cancellationChanged?: boolean;
  transactionId: string;
  hotelId: string;
  checkin?: string;
  checkout?: string;
  /** Room, board and cancellation terms as confirmed by prebook (authoritative). */
  offer?: RoomOffer;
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
    hotelId: d.hotelId,
    checkin: d.checkin,
    checkout: d.checkout,
    offer: d.roomTypes?.[0] ? toRoomOffer({ ...d.roomTypes[0], offerRetailRate: { amount: d.price, currency: d.currency } }) : undefined,
    price: { amount: d.price, currency: d.currency },
    priceDifferencePercent: d.priceDifferencePercent,
    cancellationChanged: d.cancellationChanged,
    transactionId: d.transactionId,
    secretKey: d.secretKey,
  };
}
