import { NextResponse } from "next/server";
import { getBooking } from "@/server/booking-store";
import { reconcile } from "@/server/booking-service";
import { errorResponse, publicBooking } from "@/server/http";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    let b = await getBooking(id);
    if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (b.state === "booking_pending" && b.supplierBookingId) b = await reconcile(id);
    return NextResponse.json(publicBooking(b));
  } catch (e) {
    return errorResponse(e);
  }
}
