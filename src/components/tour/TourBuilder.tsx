"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dateRange } from "@/components/Chat";
import { RouteMap, type Leg } from "@/components/planner/RouteMap";
import { basketTotal, findClash, nextStop, searchHref, stayKey, totalNights, tripSpan, type TourStay } from "@/domain/basket";
import { addDays, nightsBetween, primaryId, type TourHotel } from "@/domain/tour";
import { formatDay, hm, money } from "@/lib/format";
import { CheckoutButton } from "./CheckoutButton";
import { tripFor, updateTour, useTour } from "./store";
import { Timeline } from "./Timeline";

/** The review before checkout: the tour as a timeline beside its route, then nights and cost added up. */
export function TourBuilder({ hotels }: { hotels: TourHotel[] }) {
  const stays = useTour();
  if (!stays) return <div role="status" aria-label="Opening your tour" className="h-[calc(100svh-4rem)] animate-pulse bg-sand" />;
  if (!stays.length) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <h1 className="font-serif text-4xl tracking-tight">Your tour is empty</h1>
        <p className="mt-3 leading-relaxed text-ink/80">Choose your first hotel from the map and it will appear here.</p>
        <Link href="/search" className="mt-6 inline-block rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Find a hotel</Link>
      </div>
    );
  }
  return <Review stays={stays} hotels={hotels} />;
}

function Review({ stays, hotels }: { stays: TourStay[]; hotels: TourHotel[] }) {
  const router = useRouter();
  const [legs, setLegs] = useState<Leg[] | null>([]);
  const [stop, setStop] = useState<{ message: string; gone: string[] }>();
  const alert = useRef<HTMLParagraphElement>(null);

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
  const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

  useEffect(() => { if (stop) alert.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [stop]);

  return (
    <div className="flex flex-col lg:grid lg:h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
      <div className="h-64 border-b border-line lg:order-last lg:h-auto lg:border-b-0 lg:border-l">
        <RouteMap hotels={hotelPts} stops={placed} onLegs={setLegs} named addLabel="See rooms"
          onAdd={(id) => router.push(searchHref(longer, { hotelId: id, ...next }))} />
      </div>
      <div className="min-w-0 px-5 pt-6 pb-10 lg:overflow-y-auto lg:px-8 lg:pt-8">
        {!allBooked && <Link href={searchHref(trip)} className="text-sm text-ink/70 hover:text-oxblood"><span aria-hidden>‹</span> Back to the map</Link>}
        <h1 className="mt-3 font-serif text-4xl tracking-tight">{allBooked ? "Your tour is booked" : "Review your tour"}</h1>
        <p className="mt-1.5 text-ink/70">{dateRange(span.checkin, span.checkout)} · {plural(stays[0].adults, "adult")} in {plural(stays[0].cars, "car")}</p>

        <div className="mt-6">
          <Timeline key={stays.map(stayKey).join()} stays={stays} trip={trip} legs={placed.length === stays.length ? legs : undefined} gone={stop?.gone ?? []}
            onRemove={(s) => { setStop(undefined); updateTour((all) => all.filter((x) => stayKey(x) !== stayKey(s))); }} />
        </div>

        {!allBooked && (
          <Link href={addHref} className="mt-4 block rounded border border-dashed border-line px-5 py-5 text-center transition hover:border-ink">
            <span className="block font-serif text-xl">Add another hotel</span>
            <span className="mt-0.5 block text-sm text-ink/70">
              {free ? `For ${formatDay(next.checkin, { weekday: "long", day: "numeric", month: "long" })}, which has no hotel yet` : "Makes your trip a night longer"}
            </span>
          </Link>
        )}

        <section aria-labelledby="totals" className="mt-8 rounded border border-line bg-white p-5 sm:p-6">
          <h2 id="totals" className="eyebrow text-oxblood">Nights and cost</h2>
          <table className="mt-3 w-full text-left">
            <thead className="sr-only"><tr><th>Hotel</th><th>Nights</th><th>Price</th></tr></thead>
            <tbody>
              {stays.map((s) => (
                <tr key={stayKey(s)} className="border-b border-line align-baseline">
                  <td className="py-2.5 pr-3">{s.hotelName}{s.booked && <span className="text-sm text-ink/70"> (booked)</span>}</td>
                  <td className="py-2.5 pr-3 text-sm whitespace-nowrap text-ink/70">{plural(nightsBetween(s.checkin, s.checkout), "night")}</td>
                  <td className="py-2.5 text-right whitespace-nowrap">{money(s.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="align-baseline">
                <th scope="row" className="pt-4 font-serif text-2xl font-normal">Total</th>
                <td className="pt-4 pr-3 whitespace-nowrap">{plural(nights, "night")}</td>
                <td className="pt-4 text-right text-2xl whitespace-nowrap">{total ? money(total) : "Mixed currencies"}</td>
              </tr>
            </tfoot>
          </table>
          {drive && <p className="mt-2 text-sm text-ink/70">About {hm(drive.minutes)} and {drive.km} km of driving between hotels.</p>}

          {allBooked ? (
            <button type="button" onClick={() => { updateTour(() => []); router.push("/"); }}
              className="mt-5 w-full cursor-pointer rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Plan another tour</button>
          ) : (
            <>
              {clash && <p className="mt-4 text-oxblood">{clash[0].hotelName} and {clash[1].hotelName} overlap. Remove one, or change its nights, before checkout.</p>}
              {stop && <p role="alert" ref={alert} className="mt-4 text-oxblood">{stop.message}</p>}
              <CheckoutButton onStop={setStop} disabled={!!clash} className="mt-5 w-full">Continue to checkout</CheckoutButton>
              {stays.length > 1 && <p className="mt-3 text-sm leading-relaxed text-ink/70">Each hotel takes its own payment, one after the other. We check every room is still free before the first.</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
