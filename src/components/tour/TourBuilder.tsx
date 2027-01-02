"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dateRange } from "@/components/Chat";
import { HotelPhoto } from "@/components/HotelPhoto";
import { RouteMap, type Leg } from "@/components/planner/RouteMap";
import { basketTotal, findClash, nextStop, searchHref, stayKey, stretchStay, totalNights, tripSpan, type TourStay } from "@/domain/basket";
import { hotelPageFor } from "@/domain/hotel-pages";
import { addDays, nightsBetween, primaryId, type TourHotel } from "@/domain/tour";
import { formatDay, hm, money, partyText } from "@/lib/format";
import { CheckoutButton } from "./CheckoutButton";
import { ContactLine, type Contact } from "./ContactLine";
import { archiveTour, trimTrip, tripFor, updateTour, useTour } from "./store";
import { Timeline } from "./Timeline";

export type { Contact };
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

const choice = "rounded border border-line px-4 py-2.5 transition hover:border-ink";

/** Before checkout, a review with one row per hotel and the total always in view. Once booked, a day-by-day itinerary. */
export function TourBuilder({ hotels, contacts }: { hotels: TourHotel[]; contacts: Record<string, Contact> }) {
  const stays = useTour();
  if (!stays) return <div role="status" aria-label="Opening your tour" className="h-[calc(100svh-4rem)] animate-pulse bg-sand" />;
  if (!stays.length) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-serif text-4xl tracking-tight">Your tour is empty</h1>
        <p className="mt-3 leading-relaxed text-ink/80">Choose your first hotel from the map and it will appear here.</p>
        <Link href="/search" className="mt-6 inline-block rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Find a hotel</Link>
        <Link href="/trips" className="mt-5 block text-sm underline decoration-line underline-offset-4 hover:text-oxblood">Your trips</Link>
      </div>
    );
  }
  return <Review stays={stays} hotels={hotels} contacts={contacts} />;
}

function Review({ stays, hotels, contacts }: { stays: TourStay[]; hotels: TourHotel[]; contacts: Record<string, Contact> }) {
  const router = useRouter();
  const [legs, setLegs] = useState<Leg[] | null>([]);
  const [stop, setStop] = useState<{ message: string; gone: string[] }>();

  const trip = tripFor(stays);
  const span = tripSpan(stays);
  const free = nextStop(stays, trip);
  // With every night taken, another hotel means a longer trip.
  const longer = free ? trip : { ...trip, checkout: addDays(trip.checkout, 1) };
  const next = nextStop(stays, longer)!;
  const addHref = searchHref(longer);

  const pin = (id: string) => hotels.find((h) => h.id === (primaryId(id) ?? id));
  const placed = stays.flatMap((s) => { const h = pin(s.hotelId); return h?.coords ? [{ id: h.id, name: h.name, ...h.coords }] : []; });
  const hotelPts = hotels.flatMap((h) => (h.coords ? [{ id: h.id, name: h.name, ...h.coords }] : []));

  const total = basketTotal(stays);
  const clash = findClash(stays);
  const allBooked = stays.every((s) => s.booked);
  const nights = totalNights(stays);
  const drive = legs?.length ? legs.reduce((a, l) => ({ km: a.km + l.km, minutes: a.minutes + l.minutes })) : undefined;

  const tripNights = nightsBetween(trip.checkin, trip.checkout);
  const day = (iso: string) => formatDay(iso, { weekday: "long", day: "numeric", month: "long" });
  // Ways to settle nights without a hotel: the stay just before them runs on, or the trip ends where the hotels do.
  const before = free && stays.filter((s) => !s.booked && s.checkout === free.checkin).at(-1);
  const longerStay = before && stretchStay(stays, before, trip);
  const canTrim = !!free && !nextStop(stays, span);
  const known = placed.length === stays.length ? legs : undefined;
  const contactFor = (s: TourStay) => contacts[primaryId(s.hotelId) ?? s.hotelId];

  return (
    <div className="flex flex-col lg:grid lg:h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
      <div className="h-64 border-b border-line lg:order-last lg:h-auto lg:border-b-0 lg:border-l">
        <RouteMap hotels={hotelPts} stops={placed} onLegs={setLegs} named addLabel="See rooms"
          onAdd={(id) => router.push(searchHref(longer, { hotelId: id, ...next }))} />
      </div>
      <div className="flex min-w-0 flex-col lg:min-h-0">
        <div className={`flex-1 px-5 pt-6 lg:overflow-y-auto lg:px-8 lg:pt-8 lg:pb-10 ${allBooked ? "pb-10" : "pb-44"}`}>
          <div className="flex justify-between gap-4 text-sm text-ink/70">
            {!allBooked && <Link href={searchHref(trip)} className="hover:text-oxblood"><span aria-hidden>‹</span> Back to the map</Link>}
            <Link href="/trips" className="ml-auto hover:text-oxblood">Your trips</Link>
          </div>
          <h1 className="mt-3 font-serif text-4xl tracking-tight">{allBooked ? "Your tour is booked" : "Review your tour"}</h1>
          <p className="mt-1.5 text-ink/70">{dateRange(span.checkin, span.checkout)} · {partyText(stays[0])}</p>

          {allBooked ? (
            <>
              <div className="mt-6"><Timeline stays={stays} legs={known} contactFor={contactFor} /></div>
              <p className="mt-6 flex items-baseline justify-between gap-4 border-t border-line pt-4">
                <span>{plural(stays.length, "hotel")}, {plural(nights, "night")}</span>
                <span className="text-2xl">{total ? money(total) : "Mixed currencies"}</span>
              </p>
              <button type="button" onClick={() => { archiveTour(); router.push("/"); }}
                className="mt-5 w-full cursor-pointer rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Plan another tour</button>
            </>
          ) : (
            <>
              <ol className="mt-7 space-y-8">
                {stays.map((s, i) => (
                  <HotelRow key={stayKey(s)} stay={s} n={i + 1} contact={contactFor(s)} changeHref={searchHref(trip, s)}
                    next={stays[i + 1]} leg={known?.[i]} routing={known?.length === 0} gone={!!stop?.gone.includes(stayKey(s))}
                    onRemove={() => { setStop(undefined); updateTour((all) => all.filter((x) => stayKey(x) !== stayKey(s))); }} />
                ))}
              </ol>
              {free ? (
                <section aria-labelledby="gap" className="mt-8 rounded border border-line bg-white p-5">
                  <h2 id="gap" className="font-serif text-2xl leading-snug">{plural(tripNights - nights, "night")} still {tripNights - nights > 1 ? "need" : "needs"} a hotel</h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink/70">Your trip is {plural(tripNights, "night")}, {dateRange(trip.checkin, trip.checkout)}. Next without a hotel: {day(free.checkin)}.</p>
                  <div className="mt-4 flex flex-wrap gap-2.5 text-sm">
                    <Link href={addHref} className={choice}>Add another hotel</Link>
                    {before && longerStay && <Link href={searchHref(trip, { ...before, ...longerStay })} className={choice}>Stay {nightsBetween(longerStay.checkin, longerStay.checkout)} nights at {before.hotelName}</Link>}
                    {canTrim && <button type="button" onClick={() => trimTrip(stays)} className={`cursor-pointer ${choice}`}>Shorten the trip to {plural(nights, "night")}</button>}
                  </div>
                </section>
              ) : (
                <Link href={addHref} className="mt-8 block rounded border border-dashed border-line px-5 py-5 text-center transition hover:border-ink">
                  <span className="block font-serif text-xl">Add another hotel</span>
                  <span className="mt-0.5 block text-sm text-ink/70">Makes your trip a night longer</span>
                </Link>
              )}
              {stays.length > 1 && <p className="mt-5 text-sm leading-relaxed text-ink/70">Each hotel takes its own payment, one after the other. We check every room is still free before the first.</p>}
            </>
          )}
        </div>

        {!allBooked && (
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-5 py-3 lg:static lg:z-auto lg:px-8 lg:py-4">
            {clash && <p className="mb-2 text-sm text-oxblood">{clash[0].hotelName} and {clash[1].hotelName} overlap. Remove one, or change its nights, before checkout.</p>}
            {stop && <p role="alert" className="mb-2 text-sm text-oxblood">{stop.message}</p>}
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-ink/70">
                {free ? `${nights} of ${plural(tripNights, "night")} so far` : `Total for ${plural(nights, "night")}`}{drive && <span className="hidden sm:inline"> · about {hm(drive.minutes)} driving, {drive.km} km</span>}
                <span className="block text-2xl text-ink">{total ? money(total) : "Mixed currencies"}</span>
              </p>
              {free ? <Link href={addHref} className="shrink-0 rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Add another hotel</Link> : (
                <CheckoutButton onStop={setStop} disabled={!!clash} className="shrink-0"><span className="hidden sm:inline">Continue to checkout</span><span className="sm:hidden">Checkout</span></CheckoutButton>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** One hotel on the review, with the drive on to the next one. */
function HotelRow({ stay: s, n, contact, changeHref, next, leg, routing, gone, onRemove }: {
  stay: TourStay; n: number; contact?: Contact; changeHref: string; next?: TourStay; leg?: Leg; routing: boolean; gone: boolean; onRemove: () => void;
}) {
  const photo = hotelPageFor(s.hotelId)?.page.photos[0];
  const gap = next ? nightsBetween(s.checkout, next.checkin) : 0;
  return (
    <li>
      <h2 className="eyebrow border-t border-line pt-3 text-oxblood">Hotel {n} · {plural(nightsBetween(s.checkin, s.checkout), "night")}</h2>
      <div className="mt-3 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-5">
        <div className="relative aspect-square self-start overflow-hidden rounded-[3px] bg-sand sm:row-span-2 sm:aspect-[4/3]">
          {photo && <HotelPhoto url={photo.url} alt={photo.alt} position={photo.position} eager={n < 3} sizes="(min-width: 640px) 176px, 96px" />}
        </div>
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 className="font-serif text-2xl leading-snug">{s.hotelName}</h3>
            <p className="text-xl">{money(s.total)}</p>
          </div>
          <ContactLine contact={contact} />
          <p className="mt-1.5 text-sm text-ink/80">{dateRange(s.checkin, s.checkout)}{s.rooms > 1 ? ` · ${s.rooms} rooms` : ""}</p>
          <p className="mt-0.5 text-sm text-ink/70">{[s.roomName, s.boardName, s.cancellation].filter(Boolean).join(" · ")}</p>
          {gone && <p className="mt-1 text-sm text-oxblood">This room is no longer available.</p>}
          <div className="mt-1.5 flex flex-wrap gap-x-5 text-sm">
            {s.booked ? (
              <Link href={`/confirmation/${s.bookingId}`} className="py-1 text-oxblood underline underline-offset-4">Booked: see confirmation</Link>
            ) : (
              <>
                <Link href={changeHref} className="py-1 underline decoration-line underline-offset-4 hover:text-oxblood">Change room or nights</Link>
                <button type="button" onClick={onRemove} aria-label={`Remove ${s.hotelName}`} className="cursor-pointer py-1 underline decoration-line underline-offset-4 hover:text-oxblood">Remove</button>
              </>
            )}
          </div>
        </div>
        {next && gap >= 0 && (
          <div className="col-span-2 mt-3 rounded bg-sand px-4 py-3 sm:col-span-1 sm:col-start-2">
            <p className="text-sm text-ink/80">Drive to {next.hotelName}</p>
            <p className="text-lg leading-snug">{leg ? `About ${hm(leg.minutes)} · ${leg.km} km` : routing ? "Working out the drive…" : "Drive time unavailable"}</p>
            {gap > 0 && <p className="mt-0.5 text-sm text-oxblood">No hotel for {plural(gap, "night")} in between.</p>}
          </div>
        )}
      </div>
    </li>
  );
}
