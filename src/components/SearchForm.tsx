"use client";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Form from "next/form";
import { DatePicker, type Step } from "@/components/DatePicker";
import { SendButton } from "@/components/SendButton";
import { REGIONS } from "@/domain/regions";
import { addDays, nightsBetween } from "@/domain/tour";
import { formatDay } from "@/lib/format";
import { MAX_ADULTS, MAX_CARS, MAX_PER_ROOM, splitOccupancies, toIsoDate } from "@/lib/search-params";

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
  /** Start with the calendar open. */
  pickDates?: boolean;
  onSubmit?: () => void;
};

/** GET form styled like a chat composer. Choosing a finish date runs the search; so does the arrow button. */
export function SearchForm({
  checkin, checkout, adults: initialAdults, cars: initialCars = 1, region = "tuscany",
  action = "/search", hidden, showRegion = true, dense, pickDates = true, onSubmit,
}: Props) {
  // Next keeps the previous page mounted but hidden, so fixed ids would clash between two of these forms.
  const uid = useId();
  const [adults, setAdults] = useState(initialAdults);
  const [cars, setCars] = useState(Math.min(initialCars, initialAdults));
  const [ci, setCi] = useState(checkin);
  const [co, setCo] = useState(checkout);
  const [step, setStep] = useState<Step | undefined>(pickDates ? "start" : undefined);
  /** A start has been picked and the finish hasn't, so `co` is only a stand-in. */
  const [endDue, setEndDue] = useState(false);
  const [today] = useState(() => toIsoDate(new Date()));
  const form = useRef<HTMLFormElement>(null);
  const dates = useRef<HTMLDivElement>(null);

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

  function openAt(s: Step) {
    if (endDue && s === "end") return; // already asking for it
    setEndDue(false);
    setStep(step === s ? undefined : s);
  }
  /** Closing early is fine: a new start keeps the trip's length, so the dates always make sense. */
  function closePicker() {
    // Don't strand the keyboard on a button that is about to go.
    if (document.activeElement?.closest("[role=dialog]") && dates.current?.contains(document.activeElement)) {
      dates.current.querySelector<HTMLButtonElement>(`[data-step=${step}]`)?.focus();
    }
    setStep(undefined);
    setEndDue(false);
  }
  function pick(day: string) {
    if (step === "start") {
      setCo(addDays(day, nightsBetween(ci, co)));
      setCi(day);
      setEndDue(true);
      setStep("end");
      return;
    }
    // The hidden date fields must hold the new range before the form is read.
    flushSync(() => { setCo(day); setEndDue(false); setStep(undefined); });
    if (!invalid) form.current?.requestSubmit();
  }

  const tileBase = "group rounded-[3px] px-4 py-2.5 ring-1 transition";
  const tile = `${tileBase} bg-sand ring-transparent focus-within:bg-white focus-within:ring-ink`;
  const startLabel = showRegion ? "Trip starts" : "Check-in";
  const endLabel = showRegion ? "Trip ends" : "Check-out";
  const label = "block font-mono text-[11px] uppercase tracking-[0.05em] text-ink/70";
  const input = "mt-0.5 block w-full bg-transparent text-[15px] text-ink outline-none";

  return (
    <Form ref={form} action={action} onSubmit={() => { closePicker(); onSubmit?.(); }}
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
        <div ref={dates} className="relative col-span-2 grid grid-cols-2 gap-2">
          <input type="hidden" name="checkin" value={ci} />
          <input type="hidden" name="checkout" value={co} />
          {([["start", startLabel, ci], ["end", endLabel, co]] as const).map(([s, text, day]) => (
            <button key={s} type="button" data-step={s} aria-expanded={step === s} aria-controls={step === s ? `${uid}-dates` : undefined} onClick={() => openAt(s)}
              className={`${tileBase} cursor-pointer text-left ${step === s ? "bg-white ring-ink" : "bg-sand ring-transparent hover:ring-line"}`}>
              <span className={label}>{text}</span>
              <span className={`${input} ${s === "end" && endDue ? "text-ink/70" : ""}`}>
                {s === "end" && endDue ? "Choose a date" : formatDay(day, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
              </span>
            </button>
          ))}
          {step && (
            <DatePicker key={endDue ? "start" : step} id={`${uid}-dates`} step={step} start={ci} end={endDue ? undefined : co} today={today}
              startLabel={startLabel} endLabel={endLabel} within={form} onPick={pick} onClose={closePicker} />
          )}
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
