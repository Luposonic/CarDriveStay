import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { TourSearch } from "@/components/tour/TourSearch";
import { TripBar } from "@/components/tour/TripBar";
import { searchHref, type Trip } from "@/domain/basket";
import { getRegion } from "@/domain/regions";
import { allTourHotels, primaryId } from "@/domain/tour";
import { parseSearch } from "@/lib/search-params";

export const metadata: Metadata = { title: "Choose your hotels · Car Drive Stay" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<div role="status" aria-label="Opening the map" className="h-[calc(100svh-4rem)] animate-pulse bg-sand" />}>
      <Search searchParams={searchParams} />
    </Suspense>
  );
}

async function Search({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = await searchParams;
  const first = (k: string) => (Array.isArray(params[k]) ? params[k]?.[0] : params[k]) as string | undefined;
  await io(); // parseSearch reads today's date: render per request
  const parsed = parseSearch(params);
  const { checkin, checkout, adults, cars } = parsed.value;
  const hotelId = primaryId(first("hotel") ?? "");
  const region = getRegion(first("region") ?? "")?.slug ?? allTourHotels().find((h) => h.id === hotelId)?.region ?? "tuscany";
  const trip: Trip = { region, checkin, checkout, adults, cars };

  if (!parsed.ok) {
    return (
      <>
        <TripBar trip={trip} startOpen />
        <p role="alert" className="mx-auto max-w-lg px-5 pt-[26rem] text-center text-oxblood">{parsed.error}</p>
      </>
    );
  }

  // ?hotel= opens that hotel straight away, on its own dates (in, out) or for the whole trip.
  const own = parseSearch({ checkin: first("in") ?? checkin, checkout: first("out") ?? checkout, adults: String(adults), cars: String(cars) });
  const openHotel = hotelId && own.ok ? { hotelId, checkin: own.value.checkin, checkout: own.value.checkout } : undefined;
  return <TourSearch key={searchHref(trip, openHotel)} trip={trip} hotels={allTourHotels()} openHotel={openHotel} />;
}
