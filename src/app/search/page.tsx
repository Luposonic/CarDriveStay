import type { Metadata } from "next";
import { io } from "next/cache";
import type { HotelSearchResult } from "@/domain/hotel";
import { SearchForm } from "@/components/SearchForm";
import { HotelCard } from "@/components/HotelCard";
import { getRegion } from "@/domain/regions";
import { parseSearch } from "@/lib/search-params";
import { searchRegionHotels } from "@/providers/liteapi/hotels";
import { LiteApiError } from "@/providers/liteapi/client";

export const metadata: Metadata = { title: "Search · Car Drive Stay" };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  const regionSlug = (Array.isArray(params.region) ? params.region[0] : params.region) || "tuscany";
  const region = getRegion(regionSlug);
  // parseSearch reads today's date, so it must run per request, not in the prerendered shell.
  await io();
  const parsed = parseSearch(params);
  const { checkin, checkout, adults, cars, nights, occupancies } = parsed.value;

  let error: { title: string; message: string } | undefined;
  let result: HotelSearchResult | undefined;
  if (!region) {
    error = { title: "Unknown region", message: "Only Tuscany is available in this build." };
  } else if (!parsed.ok) {
    error = { title: "Check your search", message: parsed.error };
  } else {
    try {
      result = await searchRegionHotels({ region, checkin, checkout, occupancies, nights });
    } catch (err) {
      if (!(err instanceof LiteApiError)) console.error(err);
      error = {
        title: "Search unavailable",
        message:
          err instanceof LiteApiError && err.operation === "config"
            ? err.message
            : "We couldn't reach the hotel supplier just now. Please try again in a moment.",
      };
    }
  }

  let body: React.ReactNode;
  if (error || !result || !region) {
    body = <Notice title={error?.title ?? "Search unavailable"}>{error?.message}</Notice>;
  } else {
    body = (
      <>
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-serif text-3xl">
            {result.hotels.length} stays in {region.name}
          </h1>
          <p className="text-xs text-stone-500">
            {result.sandbox ? "Sandbox data · " : ""}Live rates · {nights} night{nights > 1 ? "s" : ""} · {adults} adult
            {adults > 1 ? "s" : ""} · {cars} car{cars > 1 ? "s" : ""}, {cars} room{cars > 1 ? "s" : ""} · {result.meta.latencyMs} ms
          </p>
        </div>
        {result.hotels.length === 0 ? (
          <Notice title="No availability">LiteAPI returned no available hotels for these dates. Try other dates.</Notice>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.hotels.map((h) => (
              <HotelCard key={h.supplierHotelId} hotel={h} nights={nights} checkin={checkin} checkout={checkout} adults={adults} cars={cars} />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-10">
        <SearchForm checkin={checkin} checkout={checkout} adults={adults} cars={cars} region={regionSlug} compact />
      </div>
      {body}
    </div>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-stone-200 bg-white p-6">
      <h2 className="font-serif text-xl">{title}</h2>
      <p className="mt-2 text-sm text-stone-600">{children}</p>
    </div>
  );
}
