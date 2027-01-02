"use client";
import { useEffect, useRef, useState } from "react";
import { addDays } from "@/domain/tour";
import { addMonths, canPick, monthGrid, monthOf } from "@/lib/calendar";
import { formatDay } from "@/lib/format";
import { MAX_NIGHTS } from "@/lib/search-params";

export type Step = "start" | "end";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/**
 * One calendar for both ends of a trip. It keeps its month when the step moves from start to finish, so the finish
 * date is a click away. It isn't modal: the cross, Esc or a click outside `within` all close it.
 */
export function DatePicker({ id, step, start, end, today, startLabel, endLabel, within, onPick, onClose }: {
  id: string; step: Step; start: string;
  /** Left out while the visitor still has to choose it. */
  end?: string;
  today: string; startLabel: string; endLabel: string;
  /** Clicks inside this element don't close the calendar. */
  within: React.RefObject<HTMLElement | null>;
  onPick: (day: string) => void; onClose: () => void;
}) {
  const [month, setMonth] = useState(monthOf(start));
  const [focusDay, setFocusDay] = useState(step === "end" && end ? end : start);
  const grid = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  // It opens below the field, which is often near the foot of the screen.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollIntoView({ block: "nearest" }); }, []);

  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (!within.current?.contains(e.target as Node)) close.current(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close.current(); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [within]);

  // Arrow keys can cross into another month, whose days only exist after the render.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)?.focus();
  }, [focusDay, month]);

  const days = monthGrid(month);
  const earliest = monthOf(step === "end" ? start : today);
  const latest = step === "end" ? monthOf(addDays(start, MAX_NIGHTS)) : addMonths(monthOf(today), 18);
  // One day is in the tab order; the arrow keys reach the rest.
  const tabDay = days.includes(focusDay) ? focusDay : `${month}-01`;

  function pick(day: string) {
    if (!canPick(day, step, start, today)) return;
    setFocusDay(day);
    if (step === "start") setMonth(monthOf(day));
    onPick(day);
  }
  function onKeyDown(e: React.KeyboardEvent) {
    const n = ARROWS[e.key];
    if (!n) return;
    e.preventDefault();
    const day = addDays((e.target as HTMLElement).dataset.day ?? tabDay, n);
    if (monthOf(day) < earliest || monthOf(day) > latest) return;
    moveFocus.current = true;
    setFocusDay(day);
    setMonth(monthOf(day));
  }

  const nav = "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-xl transition hover:bg-sand disabled:cursor-default disabled:opacity-30";
  return (
    <div ref={box} id={id} role="dialog" aria-label={step === "start" ? startLabel : endLabel}
      className="absolute inset-x-0 top-full z-10 scroll-mb-4 mt-2 rounded border border-line bg-white p-3 shadow-[0_12px_40px_-12px_rgba(50,48,43,0.4)]">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-2 pl-1">
        <p aria-live="polite" className="text-[15px]">
          {step === "start" ? "Choose your start date" : <>From {formatDay(start, { day: "numeric", month: "short" })}. <span className="text-oxblood">Now your finish date</span></>}
        </p>
        <button type="button" onClick={onClose} className="min-h-10 shrink-0 cursor-pointer px-2 text-sm underline decoration-line underline-offset-4 hover:text-oxblood">Close</button>
      </div>
      <div className="flex items-center justify-between py-1">
        <button type="button" aria-label="Previous month" disabled={month <= earliest} onClick={() => setMonth(addMonths(month, -1))} className={nav}>‹</button>
        <p aria-live="polite" className="font-serif text-lg">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</p>
        <button type="button" aria-label="Next month" disabled={month >= latest} onClick={() => setMonth(addMonths(month, 1))} className={nav}>›</button>
      </div>
      <div aria-hidden className="grid grid-cols-7 text-center font-mono text-[11px] text-ink/70">
        {WEEKDAYS.map((d, i) => <span key={i} className="py-1">{d}</span>)}
      </div>
      <div ref={grid} role="group" aria-label={formatDay(`${month}-01`, { month: "long", year: "numeric" })} onKeyDown={onKeyDown} className="grid grid-cols-7 gap-y-0.5">
        {days.map((d) => {
          const ok = canPick(d, step, start, today);
          const isStart = d === start;
          const isEnd = d === end;
          const between = !!end && d > start && d < end;
          return (
            // aria-disabled, not disabled: the start date stays focused when the step moves on to the finish.
            <button key={d} type="button" data-day={d} aria-disabled={!ok} aria-pressed={isStart || isEnd} tabIndex={d === tabDay ? 0 : -1} onClick={() => pick(d)}
              aria-label={`${formatDay(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${isStart ? ", start date" : isEnd ? ", finish date" : ""}`}
              className={`h-11 rounded-[3px] text-[15px] sm:h-9 ${
                isStart ? "bg-oxblood text-white" : isEnd ? "bg-ink text-white" : between ? "bg-sand" : ""} ${
                ok ? `cursor-pointer ${isStart || isEnd ? "" : `hover:bg-ink hover:text-white ${monthOf(d) === month ? "" : "text-ink/60"}`}` : `cursor-default ${isStart || isEnd ? "" : "text-ink/30"}`}`}>
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
