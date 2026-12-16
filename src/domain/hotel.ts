import type { CuratedHotel } from "./curated-hotels";

/** The app's own normalised types. UI code uses these, never raw supplier payloads. */

export type Money = { amount: number; currency: string };

export type CheapestOffer = {
  roomName: string;
  boardName?: string;
  total: Money;
  /** Price per night, derived by us from total / nights. */
  perNight: Money;
  refundable: boolean | "unknown";
  /** Supplier offer id, needed later for prebook. */
  supplierOfferId?: string;
};

export type HotelResult = {
  supplier: "liteapi";
  supplierHotelId: string;
  name: string;
  photoUrl?: string;
  address?: string;
  city?: string;
  /** Guest review score as returned by the supplier (scale per supplier, usually 0-10). */
  reviewScore?: number;
  reviewCount?: number;
  stars?: number;
  location?: { lat: number; lng: number };
  cheapest?: CheapestOffer;
  /** Our own notes when the hotel is on the curated list. */
  curated?: CuratedHotel;
};

export type HotelSearchResult = {
  hotels: HotelResult[];
  sandbox: boolean;
  /** Raw counts for the build log and diagnostics. */
  meta: { supplierHotelsWithRates: number; supplierHotelRecords: number; latencyMs: number };
};
