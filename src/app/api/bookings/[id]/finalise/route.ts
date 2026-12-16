import { NextResponse } from "next/server";
import { finalise } from "@/server/booking-service";
import { errorResponse, publicBooking } from "@/server/http";

export const maxDuration = 120;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    return NextResponse.json(publicBooking(await finalise(id)));
  } catch (e) {
    return errorResponse(e);
  }
}
