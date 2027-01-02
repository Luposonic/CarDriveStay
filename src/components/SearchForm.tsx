"use client";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Form from "next/form";
import { DatePicker, type Step } from "@/components/DatePicker";
import { SendButton } from "@/components/SendButton";
import { REGIONS } from "@/domain/regions";
import { addDays, nightsBetween } from "@/domain/tour";
import { formatDay, shortRange } from "@/lib/format";
import { MAX_ADULTS, roomLimits, splitOccupancies, toIsoDate } from "@/lib/search-params";

type Props = {
  checkin: string;
  checkout: string;
  adults: number;
  rooms?: number;
  region?: string;
  /** Where the form submits. Defaults to the region search. */
  action?: string;
  /** Extra hidden fields, e.g. the hotel name when re-pricing one hotel. */
  hidden?: Record<string, string>;
  showRegion?: boolean;
  /** Tighter padding for the conversation composer. */
  dense?: boolean;
  onSubmit?: () => void;
};

/** GET form styled like a chat composer. Choosing a finish date runs the search; so does the arrow button. */
export function SearchForm({
  checkin, checkout, adults: initialAdults, rooms: initialRooms = 1, region = "tuscany",
  action = "/search", hidden, showRegion = true, dense, onSubmit,
}: Props) {
  // Next keeps the previous page mounted but hidden, so fixed ids would clash between two of these forms.
  const uid = useId();
  const [adults, setAdults] = useState(initialAdults);
  const [wantedRooms, setRooms] = useState(initialRooms);
  const [ci, setCi] = useState(checkin);
  const [co, setCo] = useState(checkout);
  const [step, setStep] = useState<Step>();
  /** A start has been picked and the finish hasn't, so `co` is only a stand-in. */
  const [endDue, setEndDue] = useState(false);
  const [today] = useState(() => toIsoDate(new Date()));
  const form = useRef<HTMLFormElement>(null);
  const dates = useRef<HTMLDivElement>(null);

  // The room count follows the party when it no longer suits it, so the form can't hold an impossible one.
  const limits = roomLimits(adults);
  const rooms = Math.min(Math.max(wantedRooms, limits.min), limits.max);
  const split = splitOccupancies(adults, rooms).map((r) => r.adults);
  const hint = rooms === 1
    ? `One room for ${adults === 1 ? "one person" : `${adults} people`}`
    : split[0] === split.at(-1)
      ? `${rooms} rooms, ${split[0] === 1 ? "one person" : `${split[0]} people`} in each`
      : `${rooms} rooms, sleeping ${split.join(" + ")}`;

  /** Closing early is fine: a new start keeps the trip's length, so the dates always make sense. */
  function closePicker() {
    // Don't strand the keyboard on a button that is about to go.
    if (document.activeElement?.closest("[role=dialog]") && dates.current?.contains(document.activeElement)) {
      dates.current.querySelector<HTMLButtonElement>("[aria-expanded]")?.focus();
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
    form.current?.requestSubmit();
  }

  const tileBase = "group min-w-0 rounded-[3px] px-3 py-2.5 sm:px-4 ring-1 transition";
  const tile = `${tileBase} bg-sand ring-transparent focus-within:bg-white focus-within:ring-ink`;
  const startLabel = showRegion ? "Trip starts" : "Check-in";
  const endLabel = showRegion ? "Trip ends" : "Check-out";
  const label = "block font-mono text-[11px] uppercase tracking-[0.05em] text-ink/70";
  const input = "mt-0.5 block w-full bg-transparent text-[15px] text-ink outline-none";

  return (
    <Form ref={form} action={action} onSubmit={() => { closePicker(); onSubmit?.(); }}
      className={`rounded border border-line bg-white shadow-[0_12px_40px_-24px_rgba(50,48,43,0.4)] ${dense ? "p-2.5" : "p-3"}`}>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="grid gap-2">
        {showRegion ? (
          <div className={tile}>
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
        {/* The calendar hangs from the whole row, not just the dates field, so it has room on a phone. */}
        <div className="relative grid grid-cols-[minmax(0,1fr)_4.75rem_4.75rem] gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_6rem]">
          <input type="hidden" name="checkin" value={ci} />
          <input type="hidden" name="checkout" value={co} />
          <div ref={dates} className="min-w-0">
            <button type="button" aria-expanded={!!step} aria-controls={step ? `${uid}-dates` : undefined} onClick={() => (step ? closePicker() : setStep("start"))}
              className={`${tileBase} block h-full w-full cursor-pointer text-left ${step ? "bg-white ring-ink" : "bg-sand ring-transparent hover:ring-line"}`}>
              <span className={label}>Dates</span>
              <span className={`${input} whitespace-nowrap`}>
                {endDue ? <>{formatDay(ci, { day: "numeric", month: "short" })} – <span className="text-ink/70">finish?</span></> : (
                  <>
                    <span className="sm:hidden">{shortRange(ci, co)}</span>
                    <span className="hidden sm:inline">{shortRange(ci, co, true)}</span>
                  </>
                )}
              </span>
            </button>
            {step && (
              <DatePicker key={endDue ? "start" : step} id={`${uid}-dates`} step={step} start={ci} end={endDue ? undefined : co} today={today}
                startLabel={startLabel} endLabel={endLabel} within={form} onPick={pick} onClose={closePicker} />
            )}
          </div>
          <div className={tile}>
            <label className={label} htmlFor={`${uid}-people`}>People</label>
            <select id={`${uid}-people`} name="adults" value={adults} onChange={(e) => setAdults(Number(e.target.value))} className={`${input} -ml-0.5 cursor-pointer`}>
              {Array.from({ length: MAX_ADULTS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </div>
          <div className={tile}>
            <label className={label} htmlFor={`${uid}-rooms`}>Rooms</label>
            <select id={`${uid}-rooms`} name="rooms" value={rooms} onChange={(e) => setRooms(Number(e.target.value))} aria-describedby={`${uid}-room-hint`} className={`${input} -ml-0.5 cursor-pointer`}>
              {Array.from({ length: limits.max - limits.min + 1 }, (_, i) => limits.min + i).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-4 pl-3">
        <p id={`${uid}-room-hint`} aria-live="polite" className="text-xs text-ink/70">{hint}</p>
        <SendButton label="Search hotels" />
      </div>
    </Form>
  );
}
