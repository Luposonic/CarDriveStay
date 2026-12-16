import { NextResponse } from "next/server";
import { startBooking } from "@/server/booking-service";
import { errorResponse, publicBooking } from "@/server/http";

const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 200) : undefined);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const occupancies = Array.isArray(b.occupancies) ? b.occupancies : [];
    if (typeof b.hotelId !== "string" || typeof b.offerId !== "string" || !DATE.test(b.checkin) || !DATE.test(b.checkout)
      || b.checkin >= b.checkout || occupancies.length < 1 || occupancies.some((o: { adults: unknown }) => !Number.isInteger(o.adults) || (o.adults as number) < 1)) {
      return NextResponse.json({ error: "Invalid booking request" }, { status: 400 });
    }
    if (!(Number(b.shown?.total?.amount) > 0) || !/^[A-Z]{3}$/.test(b.shown?.total?.currency ?? "")) {
      return NextResponse.json({ error: "Invalid booking request" }, { status: 400 });
    }
    const booking = await startBooking({
      hotelId: b.hotelId, hotelName: typeof b.hotelName === "string" ? b.hotelName : undefined,
      checkin: b.checkin, checkout: b.checkout,
      occupancies: occupancies.map((o: { adults: number }) => ({ adults: o.adults })),
      offerId: b.offerId,
      shown: {
        total: { amount: Number(b.shown?.total?.amount), currency: String(b.shown?.total?.currency ?? "").slice(0, 3) },
        roomName: str(b.shown?.roomName), boardName: str(b.shown?.boardName), cancellation: str(b.shown?.cancellation),
      },
    });
    return NextResponse.json(publicBooking(booking), { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
