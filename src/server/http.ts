import "server-only";
import { NextResponse } from "next/server";
import { BookingFlowError } from "./booking-service";
import type { Booking } from "@/domain/booking";

export function errorResponse(e: unknown) {
  if (e instanceof BookingFlowError) return NextResponse.json({ error: e.userMessage }, { status: e.status });
  console.error("[booking] unexpected error", e instanceof Error ? e.message : e);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

/** What the browser may see: no transactionId, no guest PII, no raw confirmation. */
export function publicBooking(b: Booking) {
  return {
    id: b.id, state: b.state, hotelId: b.hotelId, hotelName: b.hotelName,
    checkin: b.checkin, checkout: b.checkout, occupancies: b.occupancies,
    roomName: b.roomName, boardName: b.boardName,
    quotedPrice: b.quotedPrice, prebookPrice: b.prebookPrice, quotedCancellation: b.quotedCancellation,
    supplierBookingId: b.supplierBookingId, hotelConfirmationCode: b.hotelConfirmationCode,
    supplierStatus: b.supplierStatus, error: b.lastError?.message,
    history: b.history,
  };
}
export type PublicBooking = ReturnType<typeof publicBooking>;

/** Payment SDK environment. Hard-refuses anything but a sandbox key: no real charges in this PoC. */
export function paymentEnvironment(): "sandbox" {
  const key = process.env.LITEAPI_API_KEY ?? "";
  if (!/^sand(box)?_/.test(key)) {
    console.error("[booking] payments refused: LITEAPI_API_KEY is not a sandbox key");
    throw new BookingFlowError("Payments aren't available just now. Please try again later.", 503);
  }
  return "sandbox";
}
