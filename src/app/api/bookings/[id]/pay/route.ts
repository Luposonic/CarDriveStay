import { NextResponse } from "next/server";
import { beginPayment } from "@/server/booking-service";
import { errorResponse, publicBooking } from "@/server/http";

const s = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 100) : "");

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const holder = { firstName: s(body.holder?.firstName), lastName: s(body.holder?.lastName), email: s(body.holder?.email) };
    const guests = (Array.isArray(body.guests) ? body.guests : []).map((g: Record<string, unknown>) => ({
      occupancyNumber: Number(g.occupancyNumber), firstName: s(g.firstName), lastName: s(g.lastName), email: s(g.email),
    }));
    return NextResponse.json(publicBooking(await beginPayment(id, holder, guests)));
  } catch (e) {
    return errorResponse(e);
  }
}
