import type { HotelResult, CheapestOffer } from "@/domain/hotel";
import type { LiteHotelRates, LiteHotelSummary, LiteRoomType } from "./types";

/**
 * Pick the cheapest offer across room types for a hotel.
 * A room type is one bookable offer; with several occupancies (one room per car) its rates[] holds
 * one rate per room, so the offer total is offerRetailRate, or the sum of its rates if that is missing.
 */
export function cheapestOffer(roomTypes: LiteRoomType[] | undefined, nights: number): CheapestOffer | undefined {
  let best: CheapestOffer | undefined;
  for (const rt of roomTypes ?? []) {
    const rates = rt.rates ?? [];
    const total = rt.offerRetailRate ?? sumRates(rates);
    if (!total || typeof total.amount !== "number") continue;
    if (best && best.total.amount <= total.amount) continue;
    const tags = rates.map((r) => r.cancellationPolicies?.refundableTag);
    const first = rates[0];
    best = {
      roomName: rates.map((r) => r.name).filter(Boolean).join(" + ") || rt.name || "Room",
      boardName: first?.boardName,
      total: { amount: total.amount, currency: total.currency },
      perNight: { amount: round2(total.amount / Math.max(nights, 1)), currency: total.currency },
      refundable: tags.length && tags.every((t) => t === "RFN") ? true : tags.some((t) => t === "NRFN") ? false : "unknown",
      supplierOfferId: rt.offerId,
    };
  }
  return best;
}

function sumRates(rates: NonNullable<LiteRoomType["rates"]>): { amount: number; currency: string } | undefined {
  const totals = rates.map((r) => r.retailRate?.total?.[0]);
  if (!totals.length || totals.some((t) => !t || typeof t.amount !== "number")) return undefined;
  return { amount: round2(totals.reduce((n, t) => n + t!.amount, 0)), currency: totals[0]!.currency };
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
