import { NextResponse } from "next/server";
import { CURATED_HOTELS } from "@/domain/curated-hotels";
import { parseSearch } from "@/lib/search-params";
import { rateCuratedHotels } from "@/providers/liteapi/tour-rates";

/** Live cheapest rate at every hand-picked hotel for one set of dates: the choices for a tour's next stop. */
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  if (!params.checkin || !params.checkout) return NextResponse.json({ error: "Dates are missing." }, { status: 400 });
  const p = parseSearch(params);
  if (!p.ok) return NextResponse.json({ error: p.error }, { status: 400 });
  try {
    const { checkin, checkout, occupancies, nights } = p.value;
    const { offers } = await rateCuratedHotels({ hotelIds: CURATED_HOTELS.map((h) => h.liteapiIds[0]), checkin, checkout, occupancies, nights });
    return NextResponse.json({ offers });
  } catch (e) {
    console.error("[next-stays]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "I couldn't reach the hotel supplier just now. Please try again in a moment." }, { status: 502 });
  }
}
