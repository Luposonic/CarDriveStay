// Raw LiteAPI shapes we depend on, kept minimal and permissive.
// Source: docs.nuitee.com (hotels/rates, rates/prebook, rates/book), checked 2026-12-16.
// Field names below must be re-verified against real sandbox responses.

export interface LiteMoney { amount: number; currency: string }

export interface LiteRate {
  rateId?: string;
  name?: string;
  boardName?: string;
  boardType?: string;
  mappedRoomId?: number;
  maxOccupancy?: number;
  retailRate?: {
    total?: LiteMoney[];
    suggestedSellingPrice?: LiteMoney[];
    taxesAndFees?: { included: boolean; description?: string; amount: number; currency: string }[] | null;
  };
  cancellationPolicies?: {
    refundableTag?: string; // "RFN" | "NRFN"
    cancelPolicyInfos?: { cancelTime: string; amount: number; currency: string; type?: string; timezone?: string }[];
    hotelRemarks?: string[];
  };
}

export interface LiteRoomType {
  roomTypeId?: string;
  offerId: string;
  supplier?: string;
  rates: LiteRate[];
  offerRetailRate?: LiteMoney;
}

export interface LiteRatesResponse {
  data?: { hotelId: string; roomTypes: LiteRoomType[] }[];
  hotels?: { id: string; name: string }[];
  error?: { code: number; message: string };
}

export interface LitePrebookData {
  prebookId: string;
  offerId?: string;
  hotelId: string;
  currency: string;
  price: number;
  priceDifferencePercent?: number;
  cancellationChanged?: boolean;
  boardChanged?: boolean;
  transactionId?: string;
  secretKey?: string;
  paymentTypes?: string[];
  checkin?: string;
  checkout?: string;
  roomTypes?: LiteRoomType[];
}

export interface LiteBookData {
  bookingId: string;
  clientReference?: string;
  status: string;
  hotelConfirmationCode?: string;
  checkin?: string;
  checkout?: string;
  hotel?: { hotelId: string; name: string };
  price?: number;
  currency?: string;
  cancellationPolicies?: LiteRate["cancellationPolicies"];
  [k: string]: unknown;
}
