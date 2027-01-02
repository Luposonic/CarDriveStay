import { NextResponse } from "next/server";
import { nightsBetween, validateTour } from "@/domain/tour";
import { splitOccupancies } from "@/lib/search-params";
import { rateCuratedHotels, type TourOffer } from "@/providers/liteapi/tour-rates";

/** Live cheapest rate for every stop of a tour, each on its own dates. */
export async function POST(req: Request) {
  const v = validateTour(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ error: v.errors[0] }, { status: 400 });
  const { adults, rooms, stops } = v.tour;
  const occupancies = splitOccupancies(adults, rooms);
  const results = await Promise.all(stops.map(async (s): Promise<{ offer: TourOffer | null; error?: string }> => {
    try {
      const { offers } = await rateCuratedHotels({ hotelIds: [s.hotelId], checkin: s.checkin, checkout: s.checkout, occupancies, nights: nightsBetween(s.checkin, s.checkout) });
      return { offer: offers[s.hotelId] ?? null };
    } catch (e) {
      console.error("[tour-rates]", s.hotelId, e instanceof Error ? e.message : e);
      return { offer: null, error: "Rates unavailable" };
    }
  }));
  return NextResponse.json({ stops: results });
}
