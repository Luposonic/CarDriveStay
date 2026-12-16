/**
 * Raw LiteAPI response shapes, typed only as far as we use them.
 * Source: POST /hotels/rates and GET /data/places reference (docs.nuitee.com), Dec 2026.
 * Everything is optional because we have not yet captured a real sandbox response.
 */

export type LitePlace = {
  placeId: string;
  displayName?: string;
  formattedAddress?: string;
  types?: string[];
};

export type LitePlacesResponse = { data?: LitePlace[] };

export type LiteMoney = { amount: number; currency: string };

export type LiteRate = {
  rateId?: string;
  name?: string;
  boardType?: string;
  boardName?: string;
  maxOccupancy?: number;
  retailRate?: {
    total?: LiteMoney[];
    suggestedSellingPrice?: LiteMoney[];
    taxesAndFees?: { included?: boolean; description?: string; amount?: number; currency?: string }[] | null;
  };
  cancellationPolicies?: {
    refundableTag?: "RFN" | "NRFN" | string;
    cancelPolicyInfos?: { cancelTime?: string; amount?: number; currency?: string; type?: string; timezone?: string }[];
  };
};

export type LiteRoomType = {
  roomTypeId?: string;
  offerId?: string;
  name?: string;
  rates?: LiteRate[];
  offerRetailRate?: LiteMoney;
};

export type LiteHotelRates = { hotelId: string; roomTypes?: LiteRoomType[] };

export type LiteHotelSummary = {
  id: string;
  name: string;
  main_photo?: string;
  thumbnail?: string;
  address?: string;
  city_name?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
  stars?: number;
  review_count?: number;
};

export type LiteRatesResponse = {
  data?: LiteHotelRates[];
  hotels?: LiteHotelSummary[];
  sandbox?: boolean;
  error?: { code?: number; message?: string };
};
