import { NextResponse } from "next/server";
import { prebook } from "@/server/booking-service";
import { errorResponse, paymentEnvironment, publicBooking } from "@/server/http";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const env = paymentEnvironment();
    const { booking, secretKey, priceChanged } = await prebook(id);
    // secretKey goes to this browser once for the payment SDK; it is never stored or logged.
    return NextResponse.json({ booking: publicBooking(booking), secretKey, priceChanged, paymentEnvironment: env },
      { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
