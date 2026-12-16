import "server-only";
import { liteFetch, LiteApiError } from "./client";
import type { LiteBookData } from "./booking-types";
import type { Guest, Holder } from "@/domain/booking";

import { classifyBookData, type BookOutcome } from "./book-outcome";
export { classifyBookData, type BookOutcome };

/**
 * Finalise a prebook paid through the payment SDK. Maps LiteAPI's documented HTTP outcomes
 * onto our states: 200 confirmed, 409 already in progress (poll, don't retry),
 * 410 rate gone, 503 retry same prebookId, anything else failed.
 */
export async function bookPrebook(args: {
  prebookId: string;
  transactionId: string;
  clientReference: string;
  holder: Holder;
  guests: Guest[];
}): Promise<BookOutcome> {
  try {
    const res = await liteFetch<{ data: LiteBookData }>("/rates/book", {
      method: "POST",
      host: "book",
      operation: "rates.book",
      timeoutMs: 90_000,
      body: {
        prebookId: args.prebookId,
        clientReference: args.clientReference,
        holder: args.holder,
        guests: args.guests,
        payment: { method: "TRANSACTION_ID", transactionId: args.transactionId },
      },
    });
    return classifyBookData(res.data);
  } catch (e) {
    if (e instanceof LiteApiError) {
      if (e.status === 409) return { kind: "pending", reason: "Booking already in progress at supplier" };
      if (e.status === 503) return { kind: "failed", code: 503, message: e.message, retryable: true };
      const detail = e.detail as { message?: string } | undefined;
      return { kind: "failed", code: e.code ?? e.status, message: detail?.message ?? e.message, retryable: false };
    }
    // network timeout etc: the supplier may still have booked, so treat as pending and reconcile
    return { kind: "pending", reason: e instanceof Error ? e.message : "Unknown error" };
  }
}

/** Retrieve a booking by LiteAPI bookingId, used to reconcile pending outcomes. */
export async function getSupplierBooking(bookingId: string): Promise<LiteBookData> {
  const res = await liteFetch<{ data: LiteBookData }>(`/bookings/${encodeURIComponent(bookingId)}`, {
    method: "GET",
    host: "book",
    operation: "bookings.get",
  });
  return res.data;
}
