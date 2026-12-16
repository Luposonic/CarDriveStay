import { NextResponse } from "next/server";
import { finalise, recordPaymentFailure } from "@/server/booking-service";
import { errorResponse, publicBooking } from "@/server/http";

export const maxDuration = 120;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { redirectStatus } = await req.json().catch(() => ({}));
    if (typeof redirectStatus === "string" && redirectStatus !== "succeeded") {
      return NextResponse.json(publicBooking(await recordPaymentFailure(id, redirectStatus.slice(0, 40))));
    }
    return NextResponse.json(publicBooking(await finalise(id)));
  } catch (e) {
    return errorResponse(e);
  }
}
