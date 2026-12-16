import "server-only";
import { liteFetch, liteApiConfig } from "./client";
import type { LiteRatesResponse, LiteRoomType } from "./booking-types";
import type { Occupancy } from "@/domain/booking";
import type { RoomOffer } from "@/domain/rates";

export interface RatesQuery {
  hotelId: string;
  checkin: string;
  checkout: string;
  occupancies: Occupancy[];
  currency?: string;
  guestNationality?: string;
}

/** Live availability for one hotel. Returns our own normalised offers, one per rate. */
export async function getHotelRates(q: RatesQuery): Promise<RoomOffer[]> {
  const cfg = liteApiConfig();
  const res = await liteFetch<LiteRatesResponse>("/hotels/rates", {
    method: "POST",
    operation: "hotels.rates",
    body: {
      hotelIds: [q.hotelId],
      checkin: q.checkin,
      checkout: q.checkout,
      occupancies: q.occupancies,
      currency: q.currency ?? cfg.currency,
      guestNationality: q.guestNationality ?? cfg.guestNationality,
      roomMapping: true,
      timeout: 12,
    },
  });
  const hotel = res.data?.find((h) => h.hotelId === q.hotelId);
  if (!hotel) return [];
  const offers = hotel.roomTypes.map(toRoomOffer).filter((o): o is RoomOffer => !!o);
  return offers.sort((a, b) => a.total.amount - b.total.amount);
}

/** Map one LiteAPI room type (from rates or prebook) to our offer. */
export function toRoomOffer(rt: LiteRoomType): RoomOffer | undefined {
  const total = rt.offerRetailRate ?? rt.rates[0]?.retailRate?.total?.[0];
  if (!total) return undefined;
  const first = rt.rates[0];
  const cp = first?.cancellationPolicies;
  return {
    offerId: rt.offerId,
    roomName: rt.rates.map((r) => r.name).filter(Boolean).join(" + ") || "Room",
    boardName: first?.boardName,
    total: { amount: total.amount, currency: total.currency },
    refundable: cp?.refundableTag === "RFN",
    cancellationDeadlines: (cp?.cancelPolicyInfos ?? []).map((c) => ({
      from: c.cancelTime,
      timezone: c.timezone,
      penalty: { amount: c.amount, currency: c.currency },
    })),
    taxesAndFees: (first?.retailRate?.taxesAndFees ?? []).map((t) => ({
      included: t.included,
      description: t.description,
      amount: { amount: t.amount, currency: t.currency },
    })),
    hotelRemarks: cp?.hotelRemarks ?? [],
  };
}
