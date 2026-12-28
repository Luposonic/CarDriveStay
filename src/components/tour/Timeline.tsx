"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HotelPhoto } from "@/components/HotelPhoto";
import { dateRange } from "@/components/Chat";
import type { Leg } from "@/components/planner/map-hooks";
import { searchHref, stayKey, tourDays, type TourDay, type TourStay, type Trip } from "@/domain/basket";
import { findCurated } from "@/domain/curated-hotels";
import { hotelPageFor } from "@/domain/hotel-pages";
import { nightsBetween } from "@/domain/tour";
import { formatDay, hm, money } from "@/lib/format";

type Props = {
  stays: TourStay[];
  trip: Trip;
  /** Drive from each stay to the next. Null when routing failed; undefined when a stay isn't on the map. */
  legs: Leg[] | null | undefined;
  gone: string[];
  onRemove: (s: TourStay) => void;
};

/** The tour day by day: tabs across the top, then each day's drive, hotel and roads down a dashed line. */
export function Timeline(p: Props) {
  const days = tourDays(p.stays);
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(days[0]?.date ?? "");
  const dates = days.map((d) => d.date).join();

  // Underline the tab for whichever day is near the top of the screen.
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => { for (const e of entries) if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.day ?? ""); },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    root.current?.querySelectorAll("[data-day]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [dates]);

  const current = days.some((d) => d.date === active) ? active : days[0]?.date;
  function open(date: string) {
    setActive(date);
    root.current?.querySelector(`[data-day="${date}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div ref={root}>
      <nav aria-label="Days of the tour" className="sticky top-16 z-10 -mx-5 overflow-x-auto border-b border-line bg-cream px-5 lg:-top-8 lg:-mx-8 lg:px-8">
        <ol className="flex">
          {days.map((d) => (
            <li key={d.date} className="shrink-0">
              <button type="button" onClick={() => open(d.date)} aria-current={d.date === current ? "date" : undefined}
                className={`h-full w-40 cursor-pointer border-b-2 px-3 py-3 text-left transition ${d.date === current ? "border-oxblood bg-sand" : "border-transparent hover:bg-sand"}`}>
                <span className="eyebrow block">{formatDay(d.date, { weekday: "short", day: "numeric", month: "short" })}</span>
                <span className="mt-0.5 block text-sm leading-snug text-ink/70">{tabPlace(d)}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <ol className="pt-2">
        {days.map((d, i) => <Day key={d.date} d={d} last={i === days.length - 1} {...p} />)}
      </ol>
    </div>
  );
}

const town = (s: TourStay) => findCurated(s.hotelId)?.town.split(",")[0] ?? s.hotelName;

function tabPlace(d: TourDay) {
  const s = d.arriving[0] ?? d.staying[0];
  return s ? town(s) : d.leaving.length ? "Drive home" : "No hotel";
}

function dayTitle(d: TourDay, last: boolean) {
  const [from, at, to] = [d.leaving[0], d.staying[0], d.arriving[0]];
  if (from && to) return `${town(from)} to ${town(to)}`;
  if (to) return `Arrive ${town(to)}`;
  if (at) return `A day around ${town(at)}`;
  if (from) return last ? `Leave ${town(from)}` : `Leave ${town(from)}, no hotel tonight`;
  return "No hotel tonight";
}

function Day({ d, last, stays, trip, legs, gone, onRemove }: { d: TourDay; last: boolean } & Props) {
  const at = d.staying[0];
  // One nearby road for each full day at a hotel, in the order we list them.
  const road = at && !d.arriving.length ? hotelPageFor(at.hotelId)?.page.roads[nightsBetween(at.checkin, d.date) - 1] : undefined;
  return (
    <li data-day={d.date} className="relative scroll-mt-36 pt-6 pb-4 pl-14 lg:scroll-mt-14">
      <span aria-hidden className={`absolute top-0 left-[17px] border-l-2 border-dashed border-line ${last ? "h-14" : "bottom-0"}`} />
      <h3 className="font-serif text-2xl leading-snug">
        <span className="eyebrow mb-1 block text-oxblood">{formatDay(d.date, { weekday: "long", day: "numeric", month: "long" })}</span>
        {dayTitle(d, last)}
      </h3>
      {d.arriving.map((s) => {
        const i = stays.indexOf(s);
        const from = stays[i - 1];
        const leg = legs?.[i - 1];
        return (
          <div key={stayKey(s)}>
            {from && from.checkout <= s.checkin && (
              <Item icon="drive">
                <p className="eyebrow text-ink/70">Drive</p>
                <p className="mt-1">{from.hotelName} to {s.hotelName}</p>
                <p className="mt-0.5 text-sm text-ink/70">{leg ? `About ${hm(leg.minutes)} · ${leg.km} km` : legs?.length === 0 ? "Working out the drive…" : "Drive time unavailable"}</p>
              </Item>
            )}
            <StayCard stay={s} trip={trip} n={i + 1} gone={gone.includes(stayKey(s))} onRemove={() => onRemove(s)} />
          </div>
        );
      })}
      {road && (
        <Item icon="road">
          <p className="eyebrow text-ink/70">Road nearby</p>
          <p className="mt-1">{road.name}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-ink/70">{road.note}</p>
        </Item>
      )}
      {at && !road && !d.arriving.length && <p className="mt-1 text-sm text-ink/70">Staying at {at.hotelName}.</p>}
      {last && <p className="mt-1 text-sm text-ink/70">Check out of {d.leaving.map((s) => s.hotelName).join(" and ")}.</p>}
    </li>
  );
}

function StayCard({ stay: s, trip, n, gone, onRemove }: { stay: TourStay; trip: Trip; n: number; gone: boolean; onRemove: () => void }) {
  const photo = hotelPageFor(s.hotelId)?.page.photos[0];
  const nights = nightsBetween(s.checkin, s.checkout);
  return (
    <Item icon={n}>
      <div className="flex gap-5">
        {photo && (
          <div className="relative hidden h-28 w-36 shrink-0 overflow-hidden rounded-[3px] bg-sand sm:block">
            <HotelPhoto url={photo.url} alt={photo.alt} position={photo.position} sizes="144px" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="eyebrow text-ink/70">Hotel · {nights} night{nights > 1 ? "s" : ""}</p>
            <p className="text-xl">{money(s.total)}</p>
          </div>
          <h4 className="mt-0.5 font-serif text-xl leading-snug">{s.hotelName}</h4>
          <p className="mt-1 text-sm text-ink/80">{dateRange(s.checkin, s.checkout)}{s.cars > 1 ? ` · ${s.cars} rooms` : ""}</p>
          <p className="mt-0.5 text-sm text-ink/70">{[s.roomName, s.boardName, s.cancellation].filter(Boolean).join(" · ")}</p>
          {gone && <p className="mt-1 text-sm text-oxblood">This room is no longer available.</p>}
          <div className="mt-2.5 flex gap-5 text-sm">
            {s.booked ? (
              <Link href={`/confirmation/${s.bookingId}`} className="text-oxblood underline underline-offset-4">Booked: see confirmation</Link>
            ) : (
              <>
                <Link href={searchHref(trip, s)} className="underline decoration-line underline-offset-4 hover:text-oxblood">Change room or nights</Link>
                <button type="button" onClick={onRemove} aria-label={`Remove ${s.hotelName}`} className="cursor-pointer underline decoration-line underline-offset-4 hover:text-oxblood">Remove</button>
              </>
            )}
          </div>
        </div>
      </div>
    </Item>
  );
}

function Item({ icon, children }: { icon: "drive" | "road" | number; children: React.ReactNode }) {
  return (
    <div className="relative mt-4 rounded border border-line bg-white p-4">
      <span aria-hidden className={`absolute top-3.5 -left-[56px] flex h-9 w-9 items-center justify-center rounded-full border-2 border-cream ${typeof icon === "number" ? "bg-oxblood text-white" : "bg-sand text-ink"}`}>
        {typeof icon === "number" ? icon : (
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
            {icon === "drive"
              ? <><path d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5.3h7a2 2 0 0 1 1.9 1.3L19 11M4 11h16a1 1 0 0 1 1 1v5H3v-5a1 1 0 0 1 1-1zM5 17v2M19 17v2M7 14h.01M17 14h.01" /></>
              : <path d="M8 4L4 20M16 4l4 16M12 5v2.5M12 11v2.5M12 17v2.5" />}
          </svg>
        )}
      </span>
      {children}
    </div>
  );
}
