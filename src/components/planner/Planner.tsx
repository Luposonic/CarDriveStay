"use client";
import Link from "next/link";
import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell, AssistantMessage, Spark, Thinking, UserBubble, dateRange } from "@/components/Chat";
import { HotelPhoto } from "@/components/HotelPhoto";
import { HotelPlate } from "@/components/HotelPlate";
import { SendButton } from "@/components/SendButton";
import { searchHref } from "@/domain/basket";
import { hotelHref, hotelPageFor } from "@/domain/hotel-pages";
import { RouteMap, type Leg } from "./RouteMap";
import { hm, money } from "@/lib/format";
import { MAX_ADULTS, MAX_ROOMS, MAX_PER_ROOM } from "@/lib/search-params";
import {
  MAX_STOPS, appendStop, emptyTour, moveStop, nightsBetween, removeStop, setNights, setStart,
  type Tour, type TourHotel,
} from "@/domain/tour";
import type { TourOffer } from "@/providers/liteapi/tour-rates";

type Turn = { role: "user" | "assistant"; text: string };
type StopRate = { offer: TourOffer | null; error?: string } | "loading";

const STORE = "cds-planner-v1";
const GREETING: Turn = {
  role: "assistant",
  text: "Tell me about the drive you have in mind: where, roughly when, how many of you and how many rooms. I'll pick stays from our hand-picked list and draw the route.",
};
const SUGGESTIONS = [
  "A week from Tuscany up to the Dolomites, 4 of us in 2 rooms, mid May",
  "Long weekend in Provence near Paul Ricard for 2",
  "Lake Annecy down to Provence over 5 nights",
];

export function Planner({ hotels, photos, available }: {
  hotels: TourHotel[]; photos: Promise<Record<string, string>>;
  /** False when the AI chat can't run. The map and itinerary still work by hand. */
  available: boolean;
}) {
  const [off, setOff] = useState(!available);
  const [turns, setTurns] = useState<Turn[]>([GREETING]);
  const [tour, setTour] = useState<Tour>(emptyTour);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [input, setInput] = useState("");
  const [legs, setLegs] = useState<Leg[] | null>([]);
  const [rateResult, setRateResult] = useState<{ key: string; stops: StopRate[] }>({ key: "", stops: [] });
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const byId = useMemo(() => new Map(hotels.map((h) => [h.id, h])), [hotels]);

  // Restore the last session, then pick up a prompt passed from the homepage.
  const pendingPrompt = useRef<string | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "null");
      // Restoring after hydration on purpose: the server can't see localStorage.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved?.turns?.length) setTurns(saved.turns);
      if (saved?.tour?.stops) setTour({ adults: saved.tour.adults, rooms: saved.tour.rooms ?? saved.tour.cars ?? 1, stops: saved.tour.stops.filter((s: { hotelId: string }) => byId.has(s.hotelId)) });
    } catch {}
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      pendingPrompt.current = q;
      window.history.replaceState(null, "", window.location.pathname);
    }
    setLoaded(true);
  }, [byId]);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORE, JSON.stringify({ turns: turns.slice(-40), tour }));
  }, [turns, tour, loaded]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns, busy]);

  const send = useCallback(async (text: string) => {
    const t = text.trim();
    if (!t || busy || off) return;
    const next = [...turns, { role: "user" as const, text: t }];
    setTurns(next);
    setInput("");
    setError(undefined);
    setBusy(true);
    try {
      const res = await fetch("/api/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next, tour }) });
      const j = await res.json().catch(() => ({}));
      if (j.unavailable) return setOff(true);
      if (!res.ok) throw new Error(j.error || "Something went wrong.");
      setTurns((cur) => [...cur, { role: "assistant", text: j.reply }]);
      if (j.tour) setTour(j.tour);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }, [busy, off, turns, tour]);

  useEffect(() => {
    if (loaded && pendingPrompt.current) {
      const q = pendingPrompt.current;
      pendingPrompt.current = null;
      send(q);
    }
  }, [loaded, send]);

  // Live rates for each stop, refreshed when the tour changes. Stale results show as loading.
  const tourKey = JSON.stringify(tour);
  const rates: StopRate[] = rateResult.key === tourKey ? rateResult.stops : tour.stops.map(() => "loading");
  useEffect(() => {
    const n = (JSON.parse(tourKey) as Tour).stops.length;
    if (!n) return;
    const ctrl = new AbortController();
    const fail = (error: string) => setRateResult({ key: tourKey, stops: Array.from({ length: n }, () => ({ offer: null, error })) });
    const timer = setTimeout(() => {
      fetch("/api/tour-rates", { method: "POST", headers: { "content-type": "application/json" }, body: tourKey, signal: ctrl.signal })
        .then((r) => r.json())
        .then((j) => (Array.isArray(j.stops) ? setRateResult({ key: tourKey, stops: j.stops }) : fail(j.error || "Rates unavailable")))
        .catch(() => { if (!ctrl.signal.aborted) fail("Rates unavailable"); });
    }, 400);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [tourKey]);

  const add = useCallback((id: string) => setTour((t) => appendStop(t, id)), []);
  const stopPts = tour.stops.flatMap((s) => {
    const h = byId.get(s.hotelId);
    return h?.coords ? [{ id: h.id, name: h.name, ...h.coords }] : [];
  });
  const hotelPts = hotels.flatMap((h) => (h.coords ? [{ id: h.id, name: h.name, ...h.coords }] : []));

  const reset = () => { setTurns([GREETING]); setTour(emptyTour()); setError(undefined); };

  return (
    <AppShell
      conversation={
        <>
          {!(off && turns.length === 1) && turns.map((t, i) =>
            t.role === "user" ? <UserBubble key={i}>{t.text}</UserBubble> : (
              <AssistantMessage key={i}><p className="whitespace-pre-wrap">{t.text}</p></AssistantMessage>
            ),
          )}
          {turns.length === 1 && !busy && !off && (
            <div className="flex flex-col items-start gap-2 pl-10">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}
                  className="rounded border border-line bg-white px-3.5 py-2 text-left text-sm text-ink/80 transition hover:border-ink">
                  {s}
                </button>
              ))}
            </div>
          )}
          {busy && <Thinking label="Planning your route…" />}
          {error && <AssistantMessage><p className="text-oxblood">{error}</p></AssistantMessage>}
          {off && (
            <AssistantMessage>
              <p>The AI planner is having a rest just now, sorry. You can still build your tour by hand: add stays from the map or the list, and the route and live prices will fill in.</p>
              <p>Or search every hotel by date.</p>
              <Link href="/search" className="inline-block rounded bg-ink px-4 py-2.5 text-sm text-white transition hover:bg-oxblood">Search hotels</Link>
            </AssistantMessage>
          )}
          <div ref={endRef} />
        </>
      }
      composer={off ? null : (
        <form onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="rounded border border-line bg-white p-2.5 shadow-[0_12px_40px_-24px_rgba(50,48,43,0.4)]">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={2000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder={turns.length > 1 ? "Change dates, swap a hotel, add a stop…" : "Describe your trip…"}
            className="block w-full resize-none bg-transparent px-3 py-2 text-[15px] outline-none placeholder:text-ink/60" />
          <div className="flex items-center justify-between gap-3 px-2 pb-1">
            <button type="button" onClick={reset} className="text-xs text-ink/70 hover:text-ink">New trip</button>
            <SendButton label="Send" disabled={busy || !input.trim()} />
          </div>
        </form>
      )}
      canvas={
        <div className="space-y-6">
          <div className="h-[340px] lg:h-[420px]">
            <RouteMap hotels={hotelPts} stops={stopPts} onLegs={setLegs} onAdd={add} />
          </div>
          <Itinerary tour={tour} setTour={setTour} byId={byId} legs={legs} rates={rates} photos={photos} chat={!off} />
          <section>
            <h2 className="mb-3 font-serif text-xl">Hand-picked stays</h2>
            <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 2xl:grid-cols-3">
              {hotels.map((h) => (
                <Suspense key={h.id} fallback={null}>
                  <HotelTile hotel={h} photos={photos} inTour={tour.stops.some((s) => s.hotelId === h.id)}
                    full={tour.stops.length >= MAX_STOPS} onAdd={() => add(h.id)} />
                </Suspense>
              ))}
            </div>
          </section>
        </div>
      }
    />
  );
}

function Itinerary({ tour, setTour, byId, legs, rates, photos, chat }: {
  tour: Tour; setTour: React.Dispatch<React.SetStateAction<Tour>>; byId: Map<string, TourHotel>;
  legs: Leg[] | null; rates: StopRate[]; photos: Promise<Record<string, string>>; chat: boolean;
}) {
  const nights = tour.stops.reduce((n, s) => n + nightsBetween(s.checkin, s.checkout), 0);
  const driveMin = legs?.reduce((n, l) => n + l.minutes, 0) ?? 0;
  const driveKm = legs?.reduce((n, l) => n + l.km, 0) ?? 0;
  const offers = rates.map((r) => (r !== "loading" ? r.offer : null));
  const priced = offers.filter((o): o is TourOffer => !!o);
  const currency = priced[0]?.total.currency;
  const total = priced.length && priced.every((o) => o.total.currency === currency) ? priced.reduce((n, o) => n + o.total.amount, 0) : undefined;
  const loading = rates.some((r) => r === "loading");
  const partyBad = tour.rooms > tour.adults || Math.ceil(tour.adults / Math.max(1, tour.rooms)) > MAX_PER_ROOM;

  return (
    <section className="rounded border border-line bg-white p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl">Your tour</h2>
          <p className="mt-0.5 text-sm text-ink/70">
            {tour.stops.length
              ? `${tour.stops.length} stop${tour.stops.length > 1 ? "s" : ""} · ${nights} night${nights > 1 ? "s" : ""}${driveMin ? ` · ${hm(driveMin)} driving, ${driveKm} km` : ""}`
              : chat ? "Ask in the chat, or add stays from the map or the list below." : "Add stays from the map or the list below."}
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          <NumberField label="People" value={tour.adults} min={1} max={MAX_ADULTS} onChange={(adults) => setTour((t) => ({ ...t, adults }))} />
          <NumberField label="Rooms" value={tour.rooms} min={1} max={MAX_ROOMS} onChange={(rooms) => setTour((t) => ({ ...t, rooms }))} />
          {tour.stops.length > 0 && (
            <label className="rounded bg-sand px-3 py-1.5">
              <span className="block font-mono text-[11px] uppercase tracking-[0.05em] text-ink/70">Start</span>
              <input type="date" value={tour.stops[0].checkin} onChange={(e) => e.target.value && setTour((t) => setStart(t, e.target.value))}
                className="bg-transparent text-[15px] outline-none" />
            </label>
          )}
        </div>
      </div>
      {partyBad && <p className="mt-3 text-sm text-oxblood">Each room needs at least one person, and sleeps up to {MAX_PER_ROOM}.</p>}

      {tour.stops.length > 0 && (
        <ol className="mt-5">
          {tour.stops.map((s, i) => {
            const h = byId.get(s.hotelId);
            const r = rates[i];
            const n = nightsBetween(s.checkin, s.checkout);
            const leg = legs?.[i - 1];
            const book = r && r !== "loading" && r.offer
              ? searchHref({ region: h?.region ?? "tuscany", checkin: tour.stops[0].checkin, checkout: tour.stops.at(-1)!.checkout, adults: tour.adults, rooms: tour.rooms }, s)
              : undefined;
            return (
              <li key={`${s.hotelId}-${i}`}>
                {i > 0 && (
                  <div className="ml-[13px] flex items-center gap-3 border-l-2 border-dashed border-line py-2 pl-6 text-xs text-ink/70">
                    {leg ? `Drive about ${hm(leg.minutes)} · ${leg.km} km` : legs === null ? "Drive time unavailable" : "Working out the drive…"}
                  </div>
                )}
                <div className="flex gap-3">
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">{i + 1}</span>
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded bg-sand">
                    <Suspense fallback={null}><Thumb id={s.hotelId} photos={photos} alt={h?.name ?? ""} /></Suspense>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{h?.name ?? s.hotelId}</p>
                    <p className="text-xs text-ink/70">{h?.town} · {dateRange(s.checkin, s.checkout)}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="flex items-center rounded bg-sand">
                        <IconBtn label="One night fewer" disabled={n <= 1} onClick={() => setTour((t) => setNights(t, i, n - 1))}>−</IconBtn>
                        <span className="px-1">{n} night{n > 1 ? "s" : ""}</span>
                        <IconBtn label="One night more" disabled={n >= 14} onClick={() => setTour((t) => setNights(t, i, n + 1))}>+</IconBtn>
                      </span>
                      <IconBtn label="Move earlier" disabled={i === 0} onClick={() => setTour((t) => moveStop(t, i, i - 1))}>↑</IconBtn>
                      <IconBtn label="Move later" disabled={i === tour.stops.length - 1} onClick={() => setTour((t) => moveStop(t, i, i + 1))}>↓</IconBtn>
                      <IconBtn label="Remove stop" onClick={() => setTour((t) => removeStop(t, i))}>✕</IconBtn>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {r === "loading" || r === undefined ? <p className="text-xs text-ink/60">Checking rates…</p>
                      : r.offer ? (
                        <>
                          <p className="text-lg leading-tight"><span className="text-xs text-ink/70">from</span> {money(r.offer.total, 0)}</p>
                          <p className="text-[11px] text-ink/70">{tour.rooms > 1 ? `${tour.rooms} rooms · ` : ""}{r.offer.refundable === true ? "Refundable" : r.offer.refundable === false ? "Non-refundable" : "Terms unknown"}</p>
                        </>
                      ) : <p className="max-w-28 text-xs text-ink/70">{r.error ?? "No price yet for these dates. Try others."}</p>}
                    {book && <a href={book} className="mt-1.5 inline-block rounded bg-ink px-3 py-1 text-xs text-white hover:bg-oxblood">Choose room</a>}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {tour.stops.length > 0 && (
        <div className="mt-5 flex items-end justify-between border-t border-line pt-4 text-sm">
          <p className="max-w-md text-xs text-ink/70">
            Choose a room at each hotel to add it to your booking. Drive times come from OpenStreetMap routing and are a guide only.
          </p>
          <div className="text-right">
            {loading ? <p className="text-xs text-ink/60">Totting up…</p> : total !== undefined ? (
              <>
                <p className="text-xl"><span className="text-[13px] text-ink/70">from</span> {money({ amount: total, currency: currency! }, 0)}</p>
                <p className="text-[11px] text-ink/70">{priced.length === tour.stops.length ? "All stays" : `${priced.length} of ${tour.stops.length} stays priced`}</p>
              </>
            ) : <p className="text-xs text-ink/70">No live prices yet</p>}
          </div>
        </div>
      )}
    </section>
  );
}

function HotelTile({ hotel, photos, inTour, full, onAdd }: {
  hotel: TourHotel; photos: Promise<Record<string, string>>; inTour: boolean; full: boolean; onAdd: () => void;
}) {
  const page = hotelPageFor(hotel.id)?.page;
  const url = page ? undefined : use(photos)[hotel.id];
  return (
    <HotelPlate href={hotelHref(hotel.id)} name={hotel.name} photo={page?.photos[0] ?? (url ? { url, alt: hotel.name } : undefined)}
      caption={page?.area ?? hotel.regionName} tag={page?.parkingTag} aspect="aspect-[4/3]" sizes="(min-width: 1536px) 22vw, (min-width: 640px) 33vw, 100vw" headingLevel="h3">
      <p className="mt-2 text-sm leading-relaxed text-ink/80"><span className="text-ink">Parking:</span> {hotel.parking.note}</p>
      <p className="text-sm leading-relaxed text-ink/80"><span className="text-ink">Drives:</span> {hotel.drives.join(" · ")}</p>
      <div className="pt-3">
        <button type="button" onClick={onAdd} disabled={full}
          className={`cursor-pointer rounded px-3.5 py-1.5 text-sm transition disabled:opacity-40 ${inTour ? "border border-line text-ink/80 hover:border-ink" : "bg-ink text-white hover:bg-oxblood"}`}>
          {inTour ? "Add again" : "Add to tour"}
        </button>
      </div>
    </HotelPlate>
  );
}

function Thumb({ id, photos, alt }: { id: string; photos: Promise<Record<string, string>>; alt: string }) {
  const url = use(photos)[id];
  if (!url) return <div className="flex h-full items-center justify-center text-ink/30"><Spark className="h-4 w-4" /></div>;
  return <HotelPhoto url={url} alt={alt} sizes="80px" />;
}

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="w-20 rounded bg-sand px-3 py-1.5">
      <span className="block font-mono text-[11px] uppercase tracking-[0.05em] text-ink/70">{label}</span>
      <input type="number" value={value} min={min} max={max}
        onChange={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= min && n <= max) onChange(n); }}
        className="w-full bg-transparent text-[15px] outline-none" />
    </label>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className="flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-ink/80 transition hover:bg-sand hover:text-ink disabled:opacity-30">
      {children}
    </button>
  );
}
