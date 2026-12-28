"use client";
import { useId, useState } from "react";
import Form from "next/form";
import { SendButton } from "@/components/SendButton";
import { REGIONS } from "@/domain/regions";
import { MAX_ADULTS, MAX_CARS, MAX_PER_ROOM, splitOccupancies } from "@/lib/search-params";

type Props = {
  checkin: string;
  checkout: string;
  adults: number;
  cars?: number;
  region?: string;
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
  action = "/search", hidden, showRegion = true, dense,
}: Props) {
  // Next keeps the previous page mounted but hidden, so fixed ids would clash between two of these forms.
  const uid = useId();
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

  const tile = "group rounded-[3px] bg-sand px-4 py-2.5 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-ink";
  const label = "block font-mono text-[11px] uppercase tracking-[0.05em] text-ink/70";
  const input = "mt-0.5 block w-full bg-transparent text-[15px] text-ink outline-none";

  return (
    <Form action={action}
      className={`rounded border border-line bg-white shadow-[0_12px_40px_-24px_rgba(50,48,43,0.4)] ${dense ? "p-2.5" : "p-3"}`}>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="grid grid-cols-2 gap-2">
        {showRegion ? (
          <div className={`${tile} col-span-2`}>
            <label className={label} htmlFor={`${uid}-region`}>Where to start</label>
            <select id={`${uid}-region`} name="region" defaultValue={region} className={`${input} -ml-0.5 cursor-pointer`}>
              {REGIONS.map((r) => (
                <option key={r.slug} value={r.slug}>{r.name}, {r.country}</option>
              ))}
            </select>
          </div>
        ) : (
          <input type="hidden" name="region" value={region} />
        )}
        <div className={tile}>
          <label className={label} htmlFor={`${uid}-checkin`}>{showRegion ? "Trip starts" : "Check-in"}</label>
          <input id={`${uid}-checkin`} name="checkin" type="date" required value={ci} onChange={(e) => setCi(e.target.value)} className={input} />
        </div>
        <div className={tile}>
          <label className={label} htmlFor={`${uid}-checkout`}>{showRegion ? "Trip ends" : "Check-out"}</label>
          <input id={`${uid}-checkout`} name="checkout" type="date" required defaultValue={checkout} min={ci} className={input} />
        </div>
        <div className={tile}>
          <label className={label} htmlFor={`${uid}-adults`}>Adults</label>
          <input id={`${uid}-adults`} name="adults" type="number" required min={1} max={MAX_ADULTS} value={adults}
            onChange={(e) => setAdults(Number(e.target.value))} className={input} />
        </div>
        <div className={`${tile} ${invalid ? "ring-oxblood" : ""}`}>
          <label className={label} htmlFor={`${uid}-cars`}>Cars</label>
          <input id={`${uid}-cars`} name="cars" type="number" required min={1} max={Math.min(MAX_CARS, Math.max(adults, 1))} value={cars}
            onChange={(e) => setCars(Number(e.target.value))} aria-describedby={`${uid}-room-hint`} className={input} />
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-4 pl-3">
        <p id={`${uid}-room-hint`} aria-live="polite" className={`text-xs ${invalid ? "text-oxblood" : "text-ink/70"}`}>{hint}</p>
        <SendButton label="Search hotels" disabled={invalid} />
      </div>
    </Form>
  );
}
