import { NextResponse } from "next/server";
import { findCurated } from "@/domain/curated-hotels";
import type { RoomOffer } from "@/domain/rates";
import { parseSearch } from "@/lib/search-params";
import { getHotelRates } from "@/providers/liteapi/rates";

export type HotelRooms = { hotelId: string; offers: RoomOffer[] };

/** Every live room at one hand-picked hotel. `hotelId` in the reply is the supplier record the offers belong to. */
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const hotel = findCurated(params.hotelId ?? "");
  if (!hotel) return NextResponse.json({ error: "That hotel isn't on our list." }, { status: 404 });
  if (!params.checkin || !params.checkout) return NextResponse.json({ error: "Dates are missing." }, { status: 400 });
  const p = parseSearch(params);
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
  const { checkin, checkout, occupancies } = p.value;
  // A hotel can have duplicate supplier records: use whichever has the cheapest room.
  const found = await Promise.allSettled(hotel.liteapiIds.map(async (hotelId): Promise<HotelRooms> => (
    { hotelId, offers: await getHotelRates({ hotelId, checkin, checkout, occupancies }) }
  )));
  const loaded = found.flatMap((f) => (f.status === "fulfilled" ? [f.value] : []));
  if (!loaded.length) {
    console.error("[hotel-rooms]", hotel.name, found.map((f) => (f.status === "rejected" ? String(f.reason) : "")));
    return NextResponse.json({ error: "I couldn't reach the hotel supplier just now. Please try again in a moment." }, { status: 502 });
  }
  const price = (r: HotelRooms) => r.offers[0]?.total.amount ?? Infinity;
  return NextResponse.json(loaded.reduce((a, b) => (price(b) < price(a) ? b : a)));
}
