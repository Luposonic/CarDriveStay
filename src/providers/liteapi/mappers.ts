import type { HotelResult, CheapestOffer } from "@/domain/hotel";
import type { LiteHotelRates, LiteHotelSummary, LiteRoomType } from "./types";

/** Pick the cheapest rate across all room types for a hotel. */
export function cheapestOffer(roomTypes: LiteRoomType[] | undefined, nights: number): CheapestOffer | undefined {
  let best: CheapestOffer | undefined;
  for (const rt of roomTypes ?? []) {
    for (const rate of rt.rates ?? []) {
      const total = rate.retailRate?.total?.[0] ?? rt.offerRetailRate;
      if (!total || typeof total.amount !== "number") continue;
      if (best && best.total.amount <= total.amount) continue;
      const tag = rate.cancellationPolicies?.refundableTag;
      best = {
        roomName: rate.name ?? rt.name ?? "Room",
        boardName: rate.boardName,
        total: { amount: total.amount, currency: total.currency },
        perNight: { amount: round2(total.amount / Math.max(nights, 1)), currency: total.currency },
        refundable: tag === "RFN" ? true : tag === "NRFN" ? false : "unknown",
        supplierOfferId: rt.offerId,
      };
    }
  }
  return best;
}

/**
 * Join hotel content (hotels[]) with rates (data[]) by hotel id.
 * Hotels with rates come first, cheapest first. Hotels without content still appear, by id.
 */
export function toHotelResults(
  rates: LiteHotelRates[] | undefined,
  hotels: LiteHotelSummary[] | undefined,
  nights: number,
): HotelResult[] {
  const content = new Map((hotels ?? []).map((h) => [h.id, h]));
  const results: HotelResult[] = (rates ?? []).map((r) => {
    const h = content.get(r.hotelId);
    return {
      supplier: "liteapi",
      supplierHotelId: r.hotelId,
      name: h?.name ?? `Hotel ${r.hotelId}`,
      photoUrl: h?.main_photo || h?.thumbnail || undefined,
      address: h?.address,
      city: h?.city_name,
      reviewScore: h?.rating,
      reviewCount: h?.review_count,
      stars: h?.stars,
      location:
        typeof h?.latitude === "number" && typeof h?.longitude === "number"
          ? { lat: h.latitude, lng: h.longitude }
          : undefined,
      cheapest: cheapestOffer(r.roomTypes, nights),
    };
  });
  return results.sort(
    (a, b) => (a.cheapest?.total.amount ?? Infinity) - (b.cheapest?.total.amount ?? Infinity),
  );
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
