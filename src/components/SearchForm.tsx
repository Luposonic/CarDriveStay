"use client";
import { useState } from "react";
import Form from "next/form";
import { Spark } from "@/components/Chat";
import { REGIONS } from "@/domain/regions";
import { MAX_ADULTS, MAX_CARS, MAX_PER_ROOM, splitOccupancies } from "@/lib/search-params";

type Props = {
  checkin: string;
  checkout: string;
  adults: number;
  cars?: number;
  region?: string;
  /** Prompt line above the fields (homepage). */
  heading?: string;
  /** Where the form submits. Defaults to the region search. */
  action?: string;
  /** Extra hidden fields, e.g. the hotel name when re-pricing one hotel. */
  hidden?: Record<string, string>;
  showRegion?: boolean;
  /** Tighter padding for the conversation composer. */
  dense?: boolean;
};

/** GET form styled like a chat composer. Submits without JS; JS adds live room hints. */
export function SearchForm({
  checkin, checkout, adults: initialAdults, cars: initialCars = 1, region = "tuscany",
  heading, action = "/search", hidden, showRegion = true, dense,
}: Props) {
  const [adults, setAdults] = useState(initialAdults);
  const [cars, setCars] = useState(Math.min(initialCars, initialAdults));
  const [ci, setCi] = useState(checkin);

  const tooManyCars = cars > adults;
  const tooFull = !tooManyCars && Math.ceil(adults / Math.max(cars, 1)) > MAX_PER_ROOM;
  const invalid = tooManyCars || tooFull || adults < 1 || cars < 1;
  const rooms = invalid ? [] : splitOccupancies(adults, cars);
  const hint = tooManyCars
    ? "Each car needs at least one adult."
    : tooFull
      ? `Up to ${MAX_PER_ROOM} people per car and room. Add a car.`
      : cars === 1
        ? `One room for ${adults} adult${adults > 1 ? "s" : ""}`
        : `${cars} rooms, one per car: ${rooms.map((r) => r.adults).join(" + ")} adults`;

  const tile = "group rounded-2xl bg-stone-100/70 px-4 py-2.5 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-stone-900";
  const label = "block text-[10px] font-medium uppercase tracking-[0.18em] text-stone-500";
  const input = "mt-0.5 block w-full bg-transparent text-[15px] text-stone-900 outline-none";

  return (
    <Form action={action}
      className={`rounded-[28px] border border-stone-200 bg-white ${dense ? "p-2.5 shadow-[0_12px_40px_-20px_rgba(28,25,23,0.3)]" : "p-3 shadow-[0_24px_60px_-24px_rgba(28,25,23,0.35)]"}`}>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {heading && (
        <div className="flex items-center gap-3 px-3 pt-2 pb-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white" aria-hidden>
            <Spark className="h-4 w-4" />
          </span>
          <p className="text-[17px] text-stone-800">{heading}</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {showRegion ? (
          <div className={`${tile} col-span-2`}>
            <label className={label} htmlFor="region">Region</label>
            <select id="region" name="region" defaultValue={region} className={`${input} -ml-0.5 cursor-pointer`}>
              {REGIONS.map((r) => (
                <option key={r.slug} value={r.slug}>{r.name}, {r.country}</option>
              ))}
            </select>
          </div>
        ) : (
          <input type="hidden" name="region" value={region} />
        )}
        <div className={tile}>
          <label className={label} htmlFor="checkin">Check-in</label>
          <input id="checkin" name="checkin" type="date" required value={ci} onChange={(e) => setCi(e.target.value)} className={input} />
        </div>
        <div className={tile}>
          <label className={label} htmlFor="checkout">Check-out</label>
          <input id="checkout" name="checkout" type="date" required defaultValue={checkout} min={ci} className={input} />
        </div>
        <div className={tile}>
          <label className={label} htmlFor="adults">Adults</label>
          <input id="adults" name="adults" type="number" required min={1} max={MAX_ADULTS} value={adults}
            onChange={(e) => setAdults(Number(e.target.value))} className={input} />
        </div>
        <div className={`${tile} ${invalid ? "ring-red-400" : ""}`}>
          <label className={label} htmlFor="cars">Cars</label>
          <input id="cars" name="cars" type="number" required min={1} max={Math.min(MAX_CARS, Math.max(adults, 1))} value={cars}
            onChange={(e) => setCars(Number(e.target.value))} aria-describedby="room-hint" className={input} />
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-4 pl-3">
        <p id="room-hint" aria-live="polite" className={`text-xs ${invalid ? "text-red-700" : "text-stone-500"}`}>{hint}</p>
        <button type="submit" disabled={invalid} aria-label="Search stays"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-stone-900 text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-30">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
        </button>
      </div>
    </Form>
  );
}
