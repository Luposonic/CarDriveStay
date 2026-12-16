import "server-only";
import type { HotelResult, HotelSearchResult } from "@/domain/hotel";
import type { Region } from "@/domain/regions";
import { curatedForRegion, findCurated } from "@/domain/curated-hotels";
import { liteApiConfig, liteFetch } from "./client";
import { toHotelResults } from "./mappers";
import type { LiteRatesResponse } from "./types";

export type RegionSearchInput = {
  region: Region;
  checkin: string; // YYYY-MM-DD
  checkout: string; // YYYY-MM-DD
  /** One entry per room. */
  occupancies: { adults: number }[];
  nights: number;
};

/**
 * Live availability + cheapest rate for the curated hotels in a region.
 * Every curated hotel is returned: those without a rate for the dates come last, unpriced.
 */
export async function searchRegionHotels(input: RegionSearchInput): Promise<HotelSearchResult> {
  const { guestNationality, currency, isSandbox } = liteApiConfig();
  const curated = curatedForRegion(input.region.slug);
  const hotelIds = curated.flatMap((h) => h.liteapiIds);
  const started = Date.now();
  if (!hotelIds.length) {
    return { hotels: [], sandbox: isSandbox, meta: { supplierHotelsWithRates: 0, supplierHotelRecords: 0, latencyMs: 0 } };
  }

  const res = await liteFetch<LiteRatesResponse>("/hotels/rates", {
    operation: "hotels.rates.search",
    method: "POST",
    body: {
      hotelIds,
      checkin: input.checkin,
      checkout: input.checkout,
      occupancies: input.occupancies,
      currency,
      guestNationality,
      maxRatesPerHotel: 1,
      includeHotelData: true,
      timeout: 10,
    },
    timeoutMs: 25_000,
  });

  // One card per curated hotel: keep the cheapest of any duplicate supplier records.
  const byHotel = new Map<string, HotelResult>();
  for (const r of toHotelResults(res.data, res.hotels, input.nights)) {
    const c = findCurated(r.supplierHotelId);
    if (!c || byHotel.has(c.name)) continue; // results are cheapest first
    byHotel.set(c.name, { ...r, name: c.name, city: r.city ?? c.town, curated: c });
  }
  const hotels = [...byHotel.values()];
  for (const c of curated) {
    if (!byHotel.has(c.name)) {
      hotels.push({ supplier: "liteapi", supplierHotelId: c.liteapiIds[0], name: c.name, city: c.town, curated: c });
    }
  }

  return {
    hotels,
    sandbox: res.sandbox ?? isSandbox,
    meta: {
      supplierHotelsWithRates: res.data?.length ?? 0,
      supplierHotelRecords: res.hotels?.length ?? 0,
      latencyMs: Date.now() - started,
    },
  };
}
