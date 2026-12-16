import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import type { HotelSearchResult } from "@/domain/hotel";
import { SearchForm } from "@/components/SearchForm";
import { HotelCard } from "@/components/HotelCard";
import { AppShell, AssistantMessage, CardSkeleton, Thinking, UserBubble, dateRange } from "@/components/Chat";
import { getRegion, type Region } from "@/domain/regions";
import { parseSearch, type ParsedSearch } from "@/lib/search-params";
import { searchRegionHotels } from "@/providers/liteapi/hotels";
import { LiteApiError } from "@/providers/liteapi/client";

export const metadata: Metadata = { title: "Search · Car Drive Stay" };

type Outcome = { ok: true; result: HotelSearchResult } | { ok: false; title: string; message: string };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<AppShell conversation={<Thinking label="Reading your search…" />} composer={null} canvas={<CardSkeleton />} />}>
      <Search searchParams={searchParams} />
    </Suspense>
  );
}

async function Search({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = await searchParams;
  const regionSlug = (Array.isArray(params.region) ? params.region[0] : params.region) || "tuscany";
  const region = getRegion(regionSlug);
  // parseSearch reads today's date, so it must run per request, not in the prerendered shell.
  await io();
  const parsed = parseSearch(params);
  const q = parsed.value;

  // One supplier call, shared by the reply and the grid so each can stream when ready.
  const outcome: Promise<Outcome> = !region
    ? Promise.resolve({ ok: false, title: "Unknown region", message: "Only Tuscany is available in this build." })
    : !parsed.ok
      ? Promise.resolve({ ok: false, title: "Check your search", message: parsed.error })
      : run(region, q);

  return (
    <AppShell
      conversation={
        <>
          <UserBubble>
            {region?.name ?? regionSlug}, {dateRange(q.checkin, q.checkout)}. {q.adults} adult{q.adults > 1 ? "s" : ""} in {q.cars} car{q.cars > 1 ? "s" : ""}.
          </UserBubble>
          <Suspense fallback={<Thinking label={`Checking live availability across ${region?.name ?? "the region"}…`} />}>
            <Reply outcome={outcome} q={q} region={region} />
          </Suspense>
        </>
      }
      composer={<SearchForm checkin={q.checkin} checkout={q.checkout} adults={q.adults} cars={q.cars} region={regionSlug} dense />}
      canvas={
        <Suspense fallback={<CardSkeleton />}>
          <Grid outcome={outcome} q={q} region={regionSlug} />
        </Suspense>
      }
    />
  );
}

async function run(region: Region, q: ParsedSearch): Promise<Outcome> {
  try {
    return { ok: true, result: await searchRegionHotels({ region, checkin: q.checkin, checkout: q.checkout, occupancies: q.occupancies, nights: q.nights }) };
  } catch (err) {
    if (!(err instanceof LiteApiError)) console.error(err);
    return {
      ok: false,
      title: "Search unavailable",
      message:
        err instanceof LiteApiError && err.operation === "config"
          ? err.message
          : "I couldn't reach the hotel supplier just now. Please try again in a moment.",
    };
  }
}

async function Reply({ outcome, q, region }: { outcome: Promise<Outcome>; q: ParsedSearch; region?: Region }) {
  const o = await outcome;
  if (!o.ok) return <AssistantMessage><p className="font-medium">{o.title}</p><p>{o.message}</p></AssistantMessage>;
  const { hotels, sandbox, meta } = o.result;
  const priced = hotels.filter((h) => h.cheapest).length;
  if (priced === 0) return <AssistantMessage><p>I couldn&apos;t find any available stays in {region?.name} for those dates. Try moving the dates a little.</p></AssistantMessage>;
  return (
    <AssistantMessage meta={`${sandbox ? "Sandbox data · " : ""}${meta.latencyMs} ms`}>
      <p>
        I found <strong className="font-medium">{priced} stays</strong> in {region?.name} with live rates for {q.nights} night{q.nights > 1 ? "s" : ""}.
      </p>
      <p>
        {q.cars === 1
          ? `Prices are for one room for ${q.adults}.`
          : `You'll need ${q.cars} rooms, one per car (${q.occupancies.map((r) => r.adults).join(" + ")} adults). Prices cover all ${q.cars} rooms.`}{" "}
        Cheapest first. Where a hotel supplied one, I&apos;ve led with a terrace, garden or outside shot.
      </p>
    </AssistantMessage>
  );
}

async function Grid({ outcome, q, region }: { outcome: Promise<Outcome>; q: ParsedSearch; region: string }) {
  const o = await outcome;
  if (!o.ok || o.result.hotels.length === 0) {
    return (
      <div className="flex h-full min-h-60 items-center justify-center rounded-3xl border border-dashed border-stone-300 text-sm text-stone-500">
        {o.ok ? "No availability for these dates." : o.title}
      </div>
    );
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
      {o.result.hotels.map((h, i) => (
        <HotelCard key={h.supplierHotelId} hotel={h} nights={q.nights} checkin={q.checkin} checkout={q.checkout}
          adults={q.adults} cars={q.cars} region={region} eager={i < 4} />
      ))}
    </div>
  );
}
