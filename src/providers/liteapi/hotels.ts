import "server-only";
import type { HotelSearchResult } from "@/domain/hotel";
import type { Region } from "@/domain/regions";
import { liteApiConfig, liteFetch } from "./client";
import { toHotelResults } from "./mappers";
import type { LitePlacesResponse, LiteRatesResponse } from "./types";

/** Resolve a region to a LiteAPI placeId. Cached for a day: places are static data. */
export async function findPlaceId(query: string): Promise<string | undefined> {
  const res = await liteFetch<LitePlacesResponse>("/data/places", {
    operation: "places.search",
    query: { textQuery: query },
    revalidate: 86_400,
  });
  return res.data?.[0]?.placeId;
}

export type RegionSearchInput = {
  region: Region;
  checkin: string; // YYYY-MM-DD
  checkout: string; // YYYY-MM-DD
  /** One entry per room. */
  occupancies: { adults: number }[];
  nights: number;
  limit?: number;
};

/** Live availability + cheapest rate per hotel in a region, with hotel content. */
export async function searchRegionHotels(input: RegionSearchInput): Promise<HotelSearchResult> {
  const { guestNationality, currency, isSandbox } = liteApiConfig();
  const placeId = await findPlaceId(input.region.placeQuery).catch(() => undefined);
  const location = placeId
    ? { placeId }
    : {
        latitude: input.region.fallback.latitude,
        longitude: input.region.fallback.longitude,
        radius: input.region.fallback.radiusMeters,
      };

  const started = Date.now();
  const res = await liteFetch<LiteRatesResponse>("/hotels/rates", {
    operation: "hotels.rates.search",
    method: "POST",
    body: {
      ...location,
      checkin: input.checkin,
      checkout: input.checkout,
      occupancies: input.occupancies,
      currency,
      guestNationality,
      maxRatesPerHotel: 1,
      includeHotelData: true,
      limit: input.limit ?? 30,
      timeout: 10,
    },
    timeoutMs: 25_000,
  });

  return {
    hotels: toHotelResults(res.data, res.hotels, input.nights),
    sandbox: res.sandbox ?? isSandbox,
    meta: {
      supplierHotelsWithRates: res.data?.length ?? 0,
      supplierHotelRecords: res.hotels?.length ?? 0,
      latencyMs: Date.now() - started,
    },
  };
}
