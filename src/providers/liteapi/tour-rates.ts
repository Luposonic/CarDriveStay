import "server-only";
import type { CheapestOffer } from "@/domain/hotel";
import { findCurated } from "@/domain/curated-hotels";
import { liteApiConfig, liteFetch } from "./client";
import { toHotelResults } from "./mappers";
import type { LiteRatesResponse } from "./types";

/** The offer plus which supplier record it came from (a hotel can have duplicates). */
export type TourOffer = CheapestOffer & { liteapiId: string };

/**
 * Cheapest live rate for each of some curated hotels on one set of dates.
 * Keys are primary curated ids; null means no rate for those dates.
 */
export async function rateCuratedHotels(input: {
  hotelIds: string[]; checkin: string; checkout: string; occupancies: { adults: number }[]; nights: number;
}): Promise<{ offers: Record<string, TourOffer | null>; sandbox: boolean }> {
  const { guestNationality, currency, isSandbox } = liteApiConfig();
  const curated = [...new Set(input.hotelIds.map((id) => findCurated(id)).filter((c) => !!c))];
  const offers: Record<string, TourOffer | null> = Object.fromEntries(curated.map((c) => [c.liteapiIds[0], null]));
  if (!curated.length) return { offers, sandbox: isSandbox };

  const res = await liteFetch<LiteRatesResponse>("/hotels/rates", {
    operation: "hotels.rates.tour",
    method: "POST",
    body: {
      hotelIds: curated.flatMap((c) => c.liteapiIds),
      checkin: input.checkin,
      checkout: input.checkout,
      occupancies: input.occupancies,
      currency,
      guestNationality,
      maxRatesPerHotel: 1,
      timeout: 10,
    },
    timeoutMs: 25_000,
  });
  // Results come cheapest first, so the first record seen for a hotel wins.
  for (const r of toHotelResults(res.data, res.hotels, input.nights)) {
    const c = findCurated(r.supplierHotelId);
    if (c && !offers[c.liteapiIds[0]] && r.cheapest) offers[c.liteapiIds[0]] = { ...r.cheapest, liteapiId: r.supplierHotelId };
  }
  return { offers, sandbox: res.sandbox ?? isSandbox };
}
