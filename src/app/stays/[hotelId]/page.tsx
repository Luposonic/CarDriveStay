import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { getHotelRates } from "@/providers/liteapi/rates";
import { getHotelContent } from "@/providers/liteapi/content";
import { LiteApiError } from "@/providers/liteapi/client";
import { parseSearch, type ParsedSearch } from "@/lib/search-params";
import { describeCancellation, type RoomOffer } from "@/domain/rates";
import { money } from "@/lib/format";
import { captionLabel } from "@/domain/photos";
import { findCurated } from "@/domain/curated-hotels";
import { hotelHref, hotelPageFor } from "@/domain/hotel-pages";
import { HotelPhoto } from "@/components/HotelPhoto";
import { SelectRateButton } from "@/components/SelectRateButton";
import { SearchForm } from "@/components/SearchForm";
import { TourSoFar } from "@/components/tour/TourLinks";
import { AppShell, AssistantMessage, CardSkeleton, Thinking, UserBubble, dateRange } from "@/components/Chat";

export const metadata: Metadata = { title: "Rooms and rates · Car Drive Stay" };

type Outcome = { ok: true; offers: RoomOffer[] } | { ok: false; message: string };

export default function StayPage(props: PageProps<"/stays/[hotelId]">) {
  return (
    <Suspense fallback={<AppShell conversation={<Thinking label="Opening this stay…" />} composer={null} canvas={<CardSkeleton count={2} />} />}>
      <Stay {...props} />
    </Suspense>
  );
}

async function Stay({ params, searchParams }: PageProps<"/stays/[hotelId]">) {
  const { hotelId } = await params;
  const sp = await searchParams;
  const first = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined;
  const name = first("name") || "This stay";
  const region = first("region") || "tuscany";
  await io(); // parseSearch reads today's date: render per request
  const parsed = parseSearch(sp);
  const q = parsed.value;
  const outcome: Promise<Outcome> = parsed.ok ? rates(hotelId, q) : Promise.resolve({ ok: false, message: parsed.error });
  const backHref = `/search?${new URLSearchParams({ region, checkin: q.checkin, checkout: q.checkout, adults: String(q.adults), cars: String(q.cars) })}`;

  // Once someone has searched, the dates are settled: the form only shows when there are none, or they don't work.
  const searched = parsed.ok && !!first("checkin") && !!first("checkout");
  const fromTour = first("from") === "tour";

  const pageHref = hotelHref(hotelId, { checkin: q.checkin, checkout: q.checkout, adults: String(q.adults), cars: String(q.cars) });

  return (
    <AppShell
      conversation={
        <>
          <Link href={fromTour ? "/tour" : backHref} className="inline-flex items-center gap-1 text-xs text-ink/70 hover:text-ink">← {fromTour ? "Your tour" : "All stays"}</Link>
          <UserBubble>
            Show me rooms at {name} for {dateRange(q.checkin, q.checkout)}. {q.adults} adult{q.adults > 1 ? "s" : ""} in {q.cars} car{q.cars > 1 ? "s" : ""}.
          </UserBubble>
          <Suspense fallback={<Thinking label="Checking live rooms and rates…" />}>
            <Reply outcome={outcome} q={q} hotelId={hotelId} backHref={backHref} />
          </Suspense>
        </>
      }
      composer={
        searched ? <TourSoFar /> : <SearchForm checkin={q.checkin} checkout={q.checkout} adults={q.adults} cars={q.cars} region={region}
          action={`/stays/${encodeURIComponent(hotelId)}`} hidden={{ name }} showRegion={false} dense />
      }
      canvas={
        <div className="space-y-8">
          <div>
            {hotelPageFor(hotelId) && <p className="eyebrow mb-1.5 text-oxblood">{hotelPageFor(hotelId)!.page.area}</p>}
            <h1 className="font-serif text-4xl tracking-tight">{name}</h1>
            <p className="mt-1 text-sm text-ink/70">
              {dateRange(q.checkin, q.checkout)} · {q.nights} night{q.nights > 1 ? "s" : ""} · {q.cars === 1 ? "one room" : `${q.cars} rooms, one per car`}
            </p>
            {pageHref && <Link href={pageHref} className="mt-2 inline-block underline decoration-line underline-offset-[6px] hover:text-oxblood">Why we picked it for drivers</Link>}
          </div>
          <Suspense fallback={<div className="aspect-[2/1] animate-pulse rounded bg-sand" />}>
            <Gallery hotelId={hotelId} name={name} />
          </Suspense>
          <Suspense fallback={<CardSkeleton count={2} />}>
            <Rooms outcome={outcome} q={q} hotelId={hotelId} name={name} region={region} />
          </Suspense>
        </div>
      }
    />
  );
}

async function rates(hotelId: string, q: ParsedSearch): Promise<Outcome> {
  try {
    return { ok: true, offers: await getHotelRates({ hotelId, checkin: q.checkin, checkout: q.checkout, occupancies: q.occupancies }) };
  } catch (e) {
    if (!(e instanceof LiteApiError)) console.error(e);
    return { ok: false, message: "I couldn't reach the hotel supplier just now. Please try again." };
  }
}

async function Reply({ outcome, q, hotelId, backHref }: { outcome: Promise<Outcome>; q: ParsedSearch; hotelId: string; backHref: string }) {
  const [o, content] = await Promise.all([outcome, getHotelContent(hotelId)]);
  if (!o.ok) return <AssistantMessage><p>{o.message}</p></AssistantMessage>;
  if (o.offers.length === 0) return <AssistantMessage><p>No rooms are available for those dates.</p><p><Link href={backHref} className="underline underline-offset-4 hover:text-oxblood">Search other dates</Link></p></AssistantMessage>;
  const cheapest = o.offers[0];
  const parking = content?.parking?.toUpperCase();
  const curated = findCurated(hotelId);
  return (
    <AssistantMessage meta="Live LiteAPI rates">
      <p>
        {o.offers.length} option{o.offers.length > 1 ? "s" : ""} available, from <strong className="font-medium">{money(cheapest.total)}</strong>
        {q.cars > 1 ? ` for all ${q.cars} rooms` : ""} for {q.nights} night{q.nights > 1 ? "s" : ""}.
      </p>
      {curated ? (
        <p>Parking: {curated.parking.note}. Roads nearby: {curated.drives.join(", ")}.</p>
      ) : parking === "FREE" ? <p>The hotel lists free parking.</p> : null}
      {!curated && parking === "PAID" && <p>The hotel lists paid parking, so budget for it and check whether it&apos;s secure before you go.</p>}
      <p>Choose a room and I&apos;ll add it to your tour. You can add more hotels or go straight to checkout.</p>
    </AssistantMessage>
  );
}

async function Gallery({ hotelId, name }: { hotelId: string; name: string }) {
  const chosen = hotelPageFor(hotelId)?.page.photos;
  const photos = (chosen ?? (await getHotelContent(hotelId))?.photos.map((p) => ({
    url: p.url, alt: p.caption ? `${name}: ${captionLabel(p.caption)}` : name, position: undefined,
  })) ?? []).slice(0, 3);
  if (!photos.length) return null;
  return (
    <div className="grid gap-3 sm:aspect-[2/1] sm:grid-cols-3 sm:grid-rows-2">
      {photos.map((p, i) => (
        <div key={p.url} className={`relative aspect-[4/3] overflow-hidden rounded-[3px] bg-sand sm:aspect-auto ${i === 0 ? "sm:col-span-2 sm:row-span-2" : ""}`}>
          <HotelPhoto url={p.url} alt={p.alt} position={p.position} eager={i === 0} sizes={i === 0 ? "(min-width: 1024px) 44vw, 100vw" : "(min-width: 1024px) 22vw, 100vw"} />
        </div>
      ))}
    </div>
  );
}

async function Rooms({ outcome, q, hotelId, name, region }: { outcome: Promise<Outcome>; q: ParsedSearch; hotelId: string; name: string; region: string }) {
  const o = await outcome;
  if (!o.ok || o.offers.length === 0) return null;
  return (
    <div>
      <h2 className="mb-4 eyebrow text-oxblood">Rooms and rates</h2>
      <div className="grid gap-4 xl:grid-cols-2">
        {o.offers.map((o) => (
          <div key={o.offerId} className="flex flex-col rounded border border-line bg-white p-5">
            <p className="font-serif text-xl leading-snug">{o.roomName}</p>
            <p className="mt-1 text-xs text-ink/70">{o.boardName ?? "Board not stated"} · {describeCancellation(o)}</p>
            {o.taxesAndFees.some((t) => !t.included) && (
              <p className="mt-1 text-xs text-oxblood">
                Payable at hotel: {o.taxesAndFees.filter((t) => !t.included).map((t) => `${t.description ?? "fee"} ${money(t.amount)}`).join(", ")}
              </p>
            )}
            <div className="mt-auto flex items-end justify-between gap-3 pt-4">
              <p className="text-2xl">{money(o.total)}</p>
              <SelectRateButton stay={{
                hotelId, hotelName: name, region, checkin: q.checkin, checkout: q.checkout, adults: q.adults, cars: q.cars,
                offerId: o.offerId, roomName: o.roomName, boardName: o.boardName, cancellation: describeCancellation(o), total: o.total,
              }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
