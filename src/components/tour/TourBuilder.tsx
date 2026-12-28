"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell, AssistantMessage, CardSkeleton, Thinking, UserBubble, dateRange } from "@/components/Chat";
import { HotelPlate } from "@/components/HotelPlate";
import { RouteMap, type Leg } from "@/components/planner/RouteMap";
import { basketTotal, findClash, nextCheckin, stayHref, stayKey, type TourStay } from "@/domain/basket";
import { hotelHref, hotelPageFor } from "@/domain/hotel-pages";
import { addDays, crowKm, nightsBetween, primaryId, type TourHotel } from "@/domain/tour";
import { formatDay, hm, money } from "@/lib/format";
import type { TourOffer } from "@/providers/liteapi/tour-rates";
import { CheckoutButton } from "./CheckoutButton";
import { updateTour, useTour } from "./store";
import { Timeline } from "./Timeline";

type NextRates = { key: string; offers?: Record<string, TourOffer | null>; error?: string };
const MAX_NEXT_NIGHTS = 7;
const PAYMENTS = "Each hotel takes its own payment, one after the other. I check every room is still free before the first.";

/** The tour so far on a map, then the question that makes it a tour: another hotel, or checkout? */
export function TourBuilder({ hotels }: { hotels: TourHotel[] }) {
  const stays = useTour();
  if (!stays) return <AppShell conversation={<Thinking label="Opening your tour…" />} composer={null} canvas={<div className="h-[340px] animate-pulse rounded bg-sand lg:h-[420px]" />} />;
  if (!stays.length) {
    return (
      <AppShell composer={null}
        conversation={
          <AssistantMessage>
            <p>Your tour is empty. Find a hotel, choose a room, and it will appear here on the map.</p>
            <Link href="/" className="inline-block rounded bg-ink px-4 py-2 text-sm text-white transition hover:bg-oxblood">Find a hotel</Link>
          </AssistantMessage>
        }
        canvas={<div className="flex h-60 items-center justify-center rounded border border-dashed border-line text-sm text-ink/70">No hotels on your tour yet.</div>} />
    );
  }
  return <Builder stays={stays} hotels={hotels} />;
}

function Builder({ stays, hotels }: { stays: TourStay[]; hotels: TourHotel[] }) {
  const router = useRouter();
  // Tied to the hotels on the tour, so the question comes back once one is added.
  const sig = stays.map(stayKey).join();
  const [addingTo, setAddingTo] = useState<string>();
  const adding = addingTo === sig;
  const [nights, setNights] = useState(1);
  const [legs, setLegs] = useState<Leg[] | null>([]);
  const [stop, setStop] = useState<{ message: string; gone: string[] }>();
  const choices = useRef<HTMLElement>(null);
  const alert = useRef<HTMLDivElement>(null);

  const last = stays.reduce((a, b) => (b.checkout > a.checkout ? b : a));
  const checkin = nextCheckin(stays)!;
  const next = { checkin, checkout: addDays(checkin, nights), adults: last.adults, cars: last.cars };
  const hrefFor = (h: TourHotel, liteapiId = h.id) => stayHref({ ...next, hotelId: liteapiId, hotelName: h.name, region: h.region });

  const pin = (id: string) => hotels.find((h) => h.id === (primaryId(id) ?? id));
  const placed = stays.flatMap((s) => { const h = pin(s.hotelId); return h?.coords ? [{ id: h.id, name: h.name, ...h.coords }] : []; });
  const hotelPts = hotels.flatMap((h) => (h.coords ? [{ id: h.id, name: h.name, ...h.coords }] : []));

  const total = basketTotal(stays);
  const clash = findClash(stays);
  const allBooked = stays.every((s) => s.booked);
  const names = stays.map((s) => s.hotelName);
  const driveMin = legs?.reduce((n, l) => n + l.minutes, 0) ?? 0;
  const totalNights = stays.reduce((n, s) => n + nightsBetween(s.checkin, s.checkout), 0);

  const summary = `${stays.length} hotel${stays.length > 1 ? "s" : ""} · ${totalNights} night${totalNights > 1 ? "s" : ""}`;

  // On a phone the message sits above the map, out of sight of the checkout bar.
  useEffect(() => { if (stop) alert.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [stop]);

  function showChoices() {
    setAddingTo(sig);
    setStop(undefined);
    requestAnimationFrame(() => choices.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <AppShell
      conversation={
        <>
          <UserBubble>
            {stays.length === 1
              ? `Add ${stays[0].hotelName} to my tour, ${dateRange(stays[0].checkin, stays[0].checkout)}.`
              : `My tour: ${names.slice(0, -1).join(", ")} and ${names.at(-1)}.`}
          </UserBubble>
          {allBooked ? (
            <AssistantMessage><p>{stays.length === 1 ? "This hotel is booked." : `All ${stays.length} hotels are booked.`} Enjoy the drive.</p></AssistantMessage>
          ) : (
            <AssistantMessage>
              <p>{stays.length === 1 ? `${stays[0].hotelName} is on your tour.` : `That's ${stays.length} hotels on your tour.`}</p>
              <p>
                {stays.length === 1
                  ? `Would you like another hotel from ${day(checkin)}? A three-day tour usually takes in two or three.`
                  : `Would you like another from ${day(checkin)}, or is that the tour?`}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={showChoices} aria-expanded={adding}
                  className="cursor-pointer rounded bg-ink px-4 py-2 text-sm text-white transition hover:bg-oxblood">Add another hotel</button>
                <CheckoutButton quiet onStop={setStop} disabled={!!clash}>{stays.length === 1 ? "Just this one, go to checkout" : "That's the tour, go to checkout"}</CheckoutButton>
              </div>
              {stays.length > 1 && <p className="text-xs text-ink/70 lg:hidden">{PAYMENTS}</p>}
            </AssistantMessage>
          )}
          {adding && !allBooked && (
            <>
              <UserBubble>Add another hotel.</UserBubble>
              <AssistantMessage><p>These are live prices from {day(checkin)}, nearest to {last.hotelName} first. You can also pick one from the map.</p></AssistantMessage>
            </>
          )}
          {clash && !allBooked && (
            <AssistantMessage>
              <p className="text-oxblood">{clash[0].hotelName} and {clash[1].hotelName} overlap. Remove one, or choose different dates, before checkout.</p>
            </AssistantMessage>
          )}
          {stop && <div role="alert" ref={alert} className="scroll-mt-20"><AssistantMessage><p className="text-oxblood">{stop.message}</p></AssistantMessage></div>}
        </>
      }
      composer={
        <div className={`rounded border border-line bg-white p-4 ${allBooked ? "" : "hidden lg:block"}`}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm text-ink/70">{summary}</span>
            {total && <span className="text-2xl">{money(total)}</span>}
          </div>
          {allBooked ? (
            <button type="button" onClick={() => { updateTour(() => []); router.push("/"); }}
              className="mt-3 w-full cursor-pointer rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Plan another tour</button>
          ) : (
            <>
              <CheckoutButton onStop={setStop} disabled={!!clash} className="mt-3 w-full">Continue to checkout</CheckoutButton>
              {stays.length > 1 && <p className="mt-2.5 text-xs text-ink/70">{PAYMENTS}</p>}
            </>
          )}
        </div>
      }
      canvas={
        <div className="space-y-8 pb-24 lg:pb-0">
          {!allBooked && (
            <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t border-line bg-white px-5 py-3 lg:hidden">
              <p className="text-sm text-ink/70">{summary}{total && <span className="block text-xl text-ink">{money(total)}</span>}</p>
              <CheckoutButton onStop={setStop} disabled={!!clash} className="shrink-0">Checkout</CheckoutButton>
            </div>
          )}
          <div className="h-[340px] lg:h-[420px]">
            <RouteMap hotels={hotelPts} stops={placed} onLegs={setLegs} named addLabel="See rooms"
              onAdd={(id) => { const h = pin(id); if (h) router.push(hrefFor(h)); }} />
          </div>

          <section aria-labelledby="tour-heading">
            <h1 id="tour-heading" className="font-serif text-4xl tracking-tight">Your tour</h1>
            <p className="mt-1 text-sm text-ink/70">
              {dateRange(stays[0].checkin, checkin)} · {summary}{driveMin > 0 && ` · about ${hm(driveMin)} driving between hotels`}
            </p>
            <div className="mt-5">
              <Timeline key={sig} stays={stays} legs={placed.length === stays.length ? legs : undefined} gone={stop?.gone ?? []}
                onRemove={(s) => { setStop(undefined); updateTour((all) => all.filter((x) => stayKey(x) !== stayKey(s))); }} />
            </div>
          </section>

          {!allBooked && (adding ? (
            <section ref={choices} aria-labelledby="next-heading" className="scroll-mt-20 lg:scroll-mt-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 id="next-heading" className="font-serif text-3xl tracking-tight">Where next?</h2>
                  <p className="mt-1 text-sm text-ink/70">{dateRange(next.checkin, next.checkout)} · {next.adults} adult{next.adults > 1 ? "s" : ""} in {next.cars} car{next.cars > 1 ? "s" : ""}</p>
                </div>
                <div className="flex items-center rounded border border-line bg-white">
                  <Step label="One night fewer" disabled={nights <= 1} onClick={() => setNights(nights - 1)}>−</Step>
                  <span className="min-w-16 text-center text-sm" aria-live="polite">{nights} night{nights > 1 ? "s" : ""}</span>
                  <Step label="One night more" disabled={nights >= MAX_NEXT_NIGHTS} onClick={() => setNights(nights + 1)}>+</Step>
                </div>
              </div>
              <Choices hotels={hotels} from={pin(last.hotelId)} exclude={new Set(stays.map((s) => primaryId(s.hotelId)))} next={next} hrefFor={hrefFor} />
            </section>
          ) : (
            <button type="button" onClick={showChoices}
              className="w-full cursor-pointer rounded border border-dashed border-line px-5 py-8 text-center transition hover:border-ink">
              <span className="block font-serif text-2xl">Add another hotel</span>
              <span className="mt-1 block text-sm text-ink/70">From {day(checkin)}, when you leave {last.hotelName}</span>
            </button>
          ))}
        </div>
      }
    />
  );
}

function Choices({ hotels, from, exclude, next, hrefFor }: {
  hotels: TourHotel[]; from?: TourHotel; exclude: Set<string | undefined>;
  next: { checkin: string; checkout: string; adults: number; cars: number }; hrefFor: (h: TourHotel, liteapiId?: string) => string;
}) {
  const key = new URLSearchParams({ checkin: next.checkin, checkout: next.checkout, adults: String(next.adults), cars: String(next.cars) }).toString();
  const [result, setResult] = useState<NextRates>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    // The short wait lets someone tap through the nights without a supplier call for each.
    const timer = setTimeout(() => {
      fetch(`/api/next-stays?${key}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((j) => setResult({ key, offers: j.offers, error: j.error }))
        .catch(() => { if (!ctrl.signal.aborted) setResult({ key, error: "Live rates didn't load." }); });
    }, 300);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [key, attempt]);

  if (result.key !== key) return <div className="mt-6" role="status" aria-label="Checking live rates"><CardSkeleton count={3} /></div>;
  if (!result.offers) {
    return (
      <p className="mt-6 text-oxblood">{result.error}{" "}
        <button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => { setResult({ key: "" }); setAttempt(attempt + 1); }}>Try again</button>
      </p>
    );
  }
  const km = (h: TourHotel) => (from?.coords && h.coords ? crowKm(from.coords, h.coords) : undefined);
  const options = hotels.filter((h) => !exclude.has(h.id))
    .map((h) => ({ h, km: km(h), offer: result.offers![h.id] ?? null }))
    .sort((a, b) => Number(!a.offer) - Number(!b.offer) || (a.km ?? Infinity) - (b.km ?? Infinity));
  if (!options.length) return <p className="mt-6 text-ink/70">Every hand-picked hotel is already on your tour.</p>;
  return (
    <>
      {options.every((o) => !o.offer) && <p className="mt-6 text-ink/80">None of the other hotels has a room for these dates. Try a different number of nights.</p>}
      <div className="mt-6 grid gap-x-7 gap-y-10 sm:grid-cols-2 2xl:grid-cols-3">
        {options.map(({ h, km, offer }) => {
          const page = hotelPageFor(h.id)?.page;
          return (
            <HotelPlate key={h.id} name={h.name} headingLevel="h3" photo={page?.photos[0]} caption={page?.area ?? h.town} tag={page?.parkingTag}
              href={hotelHref(h.id, { checkin: next.checkin, checkout: next.checkout, adults: String(next.adults), cars: String(next.cars) })}
              aspect="aspect-[4/3]" sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw">
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                {km !== undefined && <>{km} km away in a straight line. </>}Drives: {h.drives.join(" · ")}
              </p>
              <div className="mt-4 flex items-end justify-between gap-3">
                {offer ? (
                  <>
                    <div>
                      <p className="text-2xl">{money(offer.total, 0)}</p>
                      <p className="text-[13px] text-ink/70">{offer.refundable === true ? "Refundable" : offer.refundable === false ? "Non-refundable" : "Terms unknown"}</p>
                    </div>
                    <Link href={hrefFor(h, offer.liteapiId)} aria-label={`See rooms at ${h.name}`} className="shrink-0 rounded bg-ink px-4 py-2 text-sm text-white transition hover:bg-oxblood">See rooms</Link>
                  </>
                ) : <p className="text-sm text-ink/70">No rate for these dates.</p>}
              </div>
            </HotelPlate>
          );
        })}
      </div>
    </>
  );
}

function Step({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="h-11 w-11 cursor-pointer text-lg transition hover:text-oxblood disabled:cursor-default disabled:opacity-30">{children}</button>;
}

const day = (iso: string) => formatDay(iso, { day: "numeric", month: "long" });
