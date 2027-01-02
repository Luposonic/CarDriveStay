"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dateRange } from "@/components/Chat";
import { HotelPhoto } from "@/components/HotelPhoto";
import type { Leg } from "@/components/planner/map-hooks";
import {
  activeStays, addStay, basketTotal, findClash, fitsTrip, nextStop, searchHref, stayKey, stretchStay, totalNights, tripSpan,
  type StayDates, type TourStay, type Trip,
} from "@/domain/basket";
import { hotelPageFor } from "@/domain/hotel-pages";
import { getRegion } from "@/domain/regions";
import { addDays, crowKm, nightsBetween, primaryId, type TourHotel } from "@/domain/tour";
import { formatDay, hm, money } from "@/lib/format";
import type { TourOffer } from "@/providers/liteapi/tour-rates";
import { HotelModal } from "./HotelModal";
import { Modal } from "./Modal";
import { SplitMap, type Pin } from "./SplitMap";
import { StayLonger } from "./StayLonger";
import { archiveTour, deleteTour, saveTrip, updateTour, useTour } from "./store";
import { TourConflict } from "./TourConflict";
import { TripBar } from "./TripBar";

type Offers = Record<string, TourOffer | null>;
type Open = { hotelId: string } & StayDates;
type Drive = { from: string; to: string; leg?: Leg; failed: boolean };

const NONE: TourStay[] = [];
const idOf = (s: { hotelId: string }) => primaryId(s.hotelId) ?? s.hotelId;
const today = () => new Date().toISOString().slice(0, 10);
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

/**
 * The heart of the booking journey: hotels on the left, map on the right. Open one, add it to the tour, then
 * come back here for the next, seeing the drive before committing, or finish and book.
 */
export function TourSearch({ trip: searched, hotels, openHotel }: { trip: Trip; hotels: TourHotel[]; openHotel?: Open }) {
  const router = useRouter();
  const saved = useTour();
  const [selected, setSelected] = useState<string>();
  const [hovered, setHovered] = useState<string>();
  const [open, setOpen] = useState<Open | undefined>(openHotel);
  const [added, setAdded] = useState<TourStay>();
  /** A room chosen while another tour is in progress: held until they say what happens to that one. */
  const [pending, setPending] = useState<TourStay>();
  /** What was just done with the other tour, and how to take a delete back. */
  const [cleared, setCleared] = useState<{ undo?: () => void }>();
  const [failed, setFailed] = useState(false);
  const [legs, setLegs] = useState<Leg[] | null>([]);
  const list = useRef<HTMLDivElement>(null);

  const current = saved ? activeStays(saved, today()) : NONE;
  const joins = fitsTrip(current, searched);
  const stays = joins ? current : NONE;
  const trip: Trip = { ...searched, ...tripSpan(stays, searched) };
  const next = nextStop(stays, trip);
  const { offers, error, loading: fetching, retry } = useOffers(saved && next, trip);
  const loading = !saved || fetching; // until the saved tour is read we don't know which night to price

  // Forget the "what next?" question when leaving for the review page, and drop ?hotel= so a refresh doesn't reopen it.
  useEffect(() => {
    if (window.location.search.includes("hotel=")) window.history.replaceState(null, "", searchHref(searched));
    return () => { setAdded(undefined); setPending(undefined); setCleared(undefined); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the saved trip in step when its dates are edited, so the review knows how many nights to expect.
  const tripKey = stays.length ? JSON.stringify(trip) : "";
  useEffect(() => { if (tripKey) saveTrip(JSON.parse(tripKey)); }, [tripKey]);

  const byId = new Map(hotels.map((h) => [h.id, h]));
  const onTour = new Map(stays.map((s) => [idOf(s), s]));
  const candidate = selected && next && !onTour.has(selected) ? byId.get(selected) : undefined;

  // The tour in date order, with the hotel being considered slotted in where it would go.
  const order = [...stays.map((s) => ({ id: idOf(s), checkin: s.checkin })), ...(candidate && next ? [{ id: candidate.id, checkin: next.checkin }] : [])]
    .sort((a, b) => a.checkin.localeCompare(b.checkin));
  const route = order.flatMap(({ id }) => { const h = byId.get(id); return h?.coords ? [{ id, name: h.name, ...h.coords }] : []; });
  const drives: Drive[] = route.slice(1).map((to, i) => ({ from: route[i].id, to: to.id, leg: legs?.[i], failed: legs === null }));
  const drivesOf = (id: string) => drives.filter((d) => d.from === id || d.to === id);

  // The hotel the next drive starts from: the one they leave that morning, else the closest in time.
  const before = next && (stays.filter((s) => s.checkout <= next.checkin).at(-1) ?? stays[0]);
  const from = before && byId.get(idOf(before));
  const away = (h: TourHotel) => (from?.coords && h.coords ? crowKm(from.coords, h.coords) : Infinity);
  const price = (h: TourHotel) => offers?.[h.id]?.total.amount ?? Infinity;
  const choices = hotels.filter((h) => !onTour.has(h.id))
    .sort((a, b) => Number(price(a) === Infinity) - Number(price(b) === Infinity) || (from ? away(a) - away(b) : price(a) - price(b)) || 0);
  const local = choices.filter((h) => h.region === trip.region);
  const further = choices.filter((h) => h.region !== trip.region);

  const pins: Pin[] = hotels.flatMap((h): Pin[] => {
    if (!h.coords) return [];
    const p = { id: h.id, name: h.name, ...h.coords };
    if (onTour.has(h.id)) return [{ ...p, kind: "added", label: `${stays.indexOf(onTour.get(h.id)!) + 1} · Added` }];
    if (!next) return []; // nothing left to choose, so just the tour
    const offer = offers?.[h.id];
    return [offer ? { ...p, kind: "priced", label: `from ${money(offer.total, 0)}` } : { ...p, kind: "unpriced", label: loading ? "…" : "Check dates" }];
  });
  const nearby = from ? [...choices].sort((a, b) => away(a) - away(b)).slice(0, 2).map((h) => h.id) : [];
  const frame = candidate && stays.length ? route.map((p) => p.id)
    : stays.length ? [...onTour.keys(), ...(next ? nearby : [])]
      : hotels.filter((h) => h.region === trip.region).map((h) => h.id);

  const total = basketTotal(stays);
  const clash = findClash(stays);
  const tripNights = nightsBetween(trip.checkin, trip.checkout);

  const openFor = (h: TourHotel) => {
    const s = onTour.get(h.id);
    if (s) { if (!s.booked) setOpen({ hotelId: h.id, checkin: s.checkin, checkout: s.checkout }); }
    else if (next) setOpen({ hotelId: h.id, ...next });
  };
  /** First hotel: straight to its rooms. Later ones show the drive first; choosing again opens the rooms. */
  function choose(id: string, scroll?: boolean) {
    const h = byId.get(id);
    if (!h) return;
    if (scroll) document.getElementById(`hotel-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setSelected(id);
    if (!stays.length || onTour.has(id) || selected === id) openFor(h);
  }
  /** Save or delete the tour in the way. A room waiting on that choice then goes into the new tour. */
  function settle(how: "save" | "delete") {
    const undo = how === "delete" ? deleteTour() : undefined;
    const ok = how === "delete" ? !!undo : archiveTour();
    setFailed(!ok);
    if (!ok) return;
    setCleared({ undo });
    if (pending) place(pending);
  }
  function add(stay: TourStay) {
    setOpen(undefined);
    if (joins) place(stay);
    else setPending(stay);
  }
  function place(stay: TourStay) {
    // A finished tour makes way for this one, but stays in their trips.
    if (saved?.length && saved.every((s) => s.booked)) archiveTour();
    updateTour((all) => addStay(all, stay, today()));
    saveTrip(trip);
    setPending(undefined);
    setSelected(undefined);
    setAdded(stay);
  }
  function another() {
    setAdded(undefined);
    list.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }
  function addNight() {
    setAdded(undefined);
    router.push(searchHref({ ...trip, checkout: addDays(trip.checkout, 1) }));
  }

  /** A stay can run until the next hotel starts or the trip ends. */
  const maxNights = (o: Open) => {
    const limit = [trip.checkout, ...stays.filter((s) => idOf(s) !== o.hotelId && s.checkin > o.checkin).map((s) => s.checkin)].sort()[0];
    return Math.max(nightsBetween(o.checkin, o.checkout), nightsBetween(o.checkin, limit));
  };
  const longer = added && stretchStay(stays, added, trip);
  const opened = open && byId.get(open.hotelId);
  const driveText = (d: Drive) => <DriveLine key={d.to} from={byId.get(d.from)!.name} to={byId.get(d.to)!.name} d={d} />;
  const card = (h: TourHotel, i: number) => (
    <HotelChoice key={h.id} hotel={h} offer={offers?.[h.id]} loading={loading} rooms={trip.rooms} nights={next ? nightsBetween(next.checkin, next.checkout) : 1}
      km={from ? { n: away(h), from: from.name } : undefined} active={selected === h.id} previewing={candidate?.id === h.id && stays.length > 0} eager={i < 4}
      onChoose={() => choose(h.id)} onHover={(on) => setHovered(on ? h.id : undefined)} />
  );

  return (
    <div className="flex flex-col lg:h-[calc(100svh-4rem)]">
      <TripBar trip={trip} />
      <div className="flex flex-col lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
        <div className="sticky top-16 z-10 h-[40svh] min-h-64 border-b border-line lg:relative lg:top-0 lg:order-last lg:h-auto lg:min-h-0 lg:border-b-0 lg:border-l">
          <SplitMap pins={pins} route={route} frame={frame} active={hovered ?? selected} onSelect={(id) => choose(id, true)} onLegs={setLegs} />
          {candidate && stays.length > 0 && (
            <div role="status" className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded border border-line bg-white p-3 shadow-lg sm:inset-x-auto sm:block sm:left-3 sm:w-96 lg:bottom-9 lg:p-4">
              <p className="eyebrow hidden text-oxblood sm:block">The drive</p>
              <div className="space-y-1.5 sm:mt-1.5">{drivesOf(candidate.id).map(driveText)}</div>
              <p className="mt-1.5 hidden text-sm leading-relaxed text-ink/70 sm:block">Roads near {candidate.name}: {candidate.drives.join(", ")}.</p>
              <button type="button" onClick={() => openFor(candidate)}
                aria-label={`See rooms at ${candidate.name}`} className="shrink-0 cursor-pointer rounded bg-ink px-4 py-2.5 text-sm text-white transition hover:bg-oxblood sm:mt-2.5 sm:w-full">See rooms<span className="hidden sm:inline"> at {candidate.name}</span></button>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col lg:min-h-0">
          <div ref={list} className="flex-1 space-y-7 px-5 pt-6 pb-28 lg:overflow-y-auto lg:px-8 lg:pb-8">
            {!joins && (
              <section aria-label="Tour in progress" className="rounded border border-line bg-white p-4">
                <TourConflict stays={current} failed={failed && !pending} onSettle={settle} />
              </section>
            )}
            {cleared && saved?.length === 0 && (
              <p role="status" className="flex flex-wrap gap-x-4 gap-y-1 rounded border border-line bg-white p-4 text-sm">
                {cleared.undo ? "Tour deleted." : "Tour saved."}
                {cleared.undo
                  ? <button type="button" onClick={() => { cleared.undo?.(); setCleared(undefined); }} className="cursor-pointer underline underline-offset-4 hover:text-oxblood">Undo</button>
                  : <Link href="/trips" className="underline underline-offset-4 hover:text-oxblood">See your trips</Link>}
              </p>
            )}

            {stays.length > 0 && (
              <section aria-labelledby="tour-heading" className="rounded border border-line bg-white p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id="tour-heading" className="eyebrow text-oxblood">Your tour so far</h2>
                  <p className="text-sm text-ink/70">{totalNights(stays)} of {plural(tripNights, "night")}</p>
                </div>
                <ol className="mt-3">
                  {stays.map((s, i) => {
                    const d = i > 0 ? drives.find((x) => x.from === idOf(stays[i - 1]) && x.to === idOf(s)) : undefined;
                    return (
                      <li key={stayKey(s)}>
                        {d && <p className="ml-[13px] border-l-2 border-dashed border-line py-1.5 pl-6 text-[13px] text-ink/70">{driveSummary(d)}</p>}
                        <div className={`flex items-start gap-3 ${i > 0 && !d ? "mt-3" : ""}`}>
                          <span aria-hidden className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-oxblood text-xs text-white">{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <p className="leading-snug">{s.hotelName}</p>
                            <p className="text-[13px] text-ink/70">{dateRange(s.checkin, s.checkout)} · {plural(nightsBetween(s.checkin, s.checkout), "night")} · {money(s.total, 0)}</p>
                          </div>
                          {s.booked ? <span className="text-[13px] text-ink/70">Booked</span> : (
                            <div className="flex gap-3 text-[13px]">
                              <button type="button" onClick={() => openFor(byId.get(idOf(s))!)} aria-label={`Change room at ${s.hotelName}`} className="cursor-pointer py-1 underline decoration-line underline-offset-4 hover:text-oxblood">Change</button>
                              <button type="button" onClick={() => updateTour((all) => all.filter((x) => stayKey(x) !== stayKey(s)))}
                                aria-label={`Remove ${s.hotelName}`} className="cursor-pointer py-1 underline decoration-line underline-offset-4 hover:text-oxblood">Remove</button>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {clash && <p className="mt-3 text-sm text-oxblood">{clash[0].hotelName} and {clash[1].hotelName} overlap. Remove one before you book.</p>}
              </section>
            )}

            {next ? (
              <div>
                <h1 className="font-serif text-3xl leading-tight tracking-tight">{stays.length ? "Where next?" : "Where does the drive begin?"}</h1>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink/80">
                  Choose a hotel for {formatDay(next.checkin, { weekday: "long", day: "numeric", month: "long" })}
                  {tripNights > 1 && `, night ${nightsBetween(trip.checkin, next.checkin) + 1} of ${tripNights}`}.{" "}
                  {from ? "Tap one to see the drive." : tripNights > 1 ? "You can add another for the nights after." : ""}
                </p>
                {error && <p role="alert" className="mt-3 text-oxblood">{error} <button type="button" onClick={retry} className="cursor-pointer underline underline-offset-4">Try again</button></p>}
                {offers && !choices.some((h) => offers[h.id]) && <p className="mt-3 text-oxblood">None of our hotels has a room that night. Try different dates.</p>}
              </div>
            ) : saved && (
              <div className="rounded border border-dashed border-line px-5 py-8 text-center">
                <h1 className="font-serif text-2xl">Every night has a hotel</h1>
                <p className="mt-1 text-sm text-ink/70">Finish and book, or make the trip a night longer.</p>
                <button type="button" onClick={addNight} className="mt-4 cursor-pointer rounded border border-line bg-white px-4 py-2.5 text-sm transition hover:border-ink">Add a night</button>
              </div>
            )}

            {next && (from ? <Grid>{choices.map(card)}</Grid> : (
              <>
                <Grid>{local.map(card)}</Grid>
                {further.length > 0 && (
                  <section>
                    <h2 className="border-t border-line pt-5 font-serif text-2xl tracking-tight">Beyond {getRegion(trip.region)?.name}</h2>
                    <div className="mt-5"><Grid>{further.map((h, i) => card(h, i + local.length))}</Grid></div>
                  </section>
                )}
              </>
            ))}
          </div>

          {stays.length > 0 && (
            <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-5 py-3 lg:static lg:z-auto lg:px-8">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-ink/70">{plural(stays.length, "hotel")} · {plural(totalNights(stays), "night")}{total && <span className="block text-xl text-ink">{money(total)}</span>}</p>
                <Link href="/tour" className="shrink-0 rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">{next ? "Review tour" : "Review and book"}</Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {open && opened && (
        <HotelModal key={open.hotelId} hotel={opened} dates={open} adults={trip.adults} rooms={trip.rooms} onTour={onTour.has(opened.id)}
          maxNights={maxNights(open)} onNights={(n) => setOpen({ ...open, checkout: addDays(open.checkin, n) })}
          drive={drivesOf(opened.id).length ? <div className="space-y-1.5">{drivesOf(opened.id).map(driveText)}</div> : undefined}
          onAdd={add} onClose={() => setOpen(undefined)} />
      )}
      {pending && !joins && (
        <Modal small label="Tour in progress" onClose={() => setPending(undefined)}>
          <div className="p-6 pt-7 sm:p-8">
            <h2 className="pr-10 font-serif text-2xl leading-snug">Start a new tour with {pending.hotelName}?</h2>
            <p className="mt-2 mb-5 text-ink/80">First, choose what happens to your current one.</p>
            <TourConflict stays={current} failed={failed} onSettle={settle} />
          </div>
        </Modal>
      )}
      {added && stays.length > 0 && (
        <Modal small label="What next?" onClose={() => setAdded(undefined)}>
          <div className="p-6 pt-7 sm:p-8">
            <p className="eyebrow text-oxblood">Added to your tour</p>
            <h2 className="mt-1.5 pr-10 font-serif text-2xl leading-snug">{added.hotelName}</h2>
            <p className="mt-1 text-sm text-ink/70">{dateRange(added.checkin, added.checkout)} · {money(added.total)}</p>
            <p className="mt-4 leading-relaxed text-ink/80">
              {next
                ? `${plural(totalNights(stays), "night")} of ${tripNights} sorted. Would you like another hotel from ${formatDay(next.checkin, { weekday: "long", day: "numeric", month: "long" })}?`
                : "Every night of your trip now has a hotel."}
            </p>
            {clash && <p className="mt-3 text-sm text-oxblood">{clash[0].hotelName} and {clash[1].hotelName} overlap. Remove one before you book.</p>}
            <div className="mt-5 flex flex-col gap-2.5">
              {next ? (
                <>
                  <button type="button" onClick={another} className="cursor-pointer rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Add another hotel</button>
                  {longer && (
                    <StayLonger key={longer.checkout} stay={added} dates={longer} tripNights={tripNights} onStay={add}
                      onChooseRoom={() => { setAdded(undefined); setOpen({ hotelId: idOf(added), ...longer }); }} />
                  )}
                </>
              ) : (
                <>
                  <Link href="/tour" className="rounded bg-ink px-5 py-3 text-center text-white transition hover:bg-oxblood">Finish selection and book</Link>
                  <button type="button" onClick={addNight} className="cursor-pointer rounded border border-line bg-white px-5 py-3 transition hover:border-ink">Add a night and another hotel</button>
                </>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Cheapest live rate at every hotel for the next stop's dates. */
function useOffers(dates: StayDates | undefined, party: { adults: number; rooms: number }) {
  const key = dates ? new URLSearchParams({ checkin: dates.checkin, checkout: dates.checkout, adults: String(party.adults), rooms: String(party.rooms) }).toString() : "";
  const [result, setResult] = useState<{ key: string; offers?: Offers; error?: string }>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    fetch(`/api/next-stays?${key}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j) => setResult({ key, offers: j.offers, error: j.error }))
      .catch(() => { if (!ctrl.signal.aborted) setResult({ key, error: "Live prices didn't load." }); });
    return () => ctrl.abort();
  }, [key, attempt]);
  const fresh = !!key && result.key === key;
  return {
    offers: fresh ? result.offers : undefined, error: fresh ? result.error : undefined, loading: !!key && !fresh,
    retry: () => { setResult({ key: "" }); setAttempt(attempt + 1); },
  };
}

function driveSummary(d: Drive) {
  return d.leg ? `About ${hm(d.leg.minutes)} · ${d.leg.km} km` : d.failed ? "Drive time unavailable" : "Working out the drive…";
}

function DriveLine({ from, to, d }: { from: string; to: string; d: Drive }) {
  return (
    <div>
      <p className="text-sm leading-snug text-ink/80">{from} to {to}</p>
      <p className="text-lg leading-snug">{driveSummary(d)}</p>
    </div>
  );
}

const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2">{children}</div>;

function HotelChoice({ hotel: h, offer, loading, nights, rooms, km, active, previewing, eager, onChoose, onHover }: {
  hotel: TourHotel; offer?: TourOffer | null; loading: boolean; nights: number; rooms: number; km?: { n: number; from: string };
  active: boolean; previewing: boolean; eager: boolean; onChoose: () => void; onHover: (on: boolean) => void;
}) {
  const page = hotelPageFor(h.id)?.page;
  const photo = page?.photos[0];
  return (
    <article id={`hotel-${h.id}`} onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)}
      className={`group relative flex scroll-mt-[calc(4rem+42svh)] scroll-mb-28 flex-col rounded-[3px] outline-offset-8 lg:scroll-m-6 ${active ? "outline-2 outline-ink" : ""}`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] bg-sand">
        {photo && <HotelPhoto url={photo.url} alt={photo.alt} position={photo.position} eager={eager} sizes="(min-width: 1024px) 27vw, (min-width: 640px) 50vw, 100vw"
          className="transition duration-700 motion-safe:group-hover:scale-[1.02]" />}
      </div>
      <div className="mt-2.5 flex flex-wrap justify-between gap-x-3 border-t border-line pt-2">
        <p className="eyebrow text-oxblood">{page?.area ?? h.town}</p>
        {page && <p className="eyebrow text-ink/70">{page.parkingTag}</p>}
      </div>
      <h3 className="mt-1 font-serif text-xl leading-snug tracking-tight">
        {/* The button covers the whole card. */}
        <button type="button" onClick={onChoose} className="cursor-pointer text-left after:absolute after:inset-0 group-hover:text-oxblood">{h.name}</button>
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-ink/80">{h.drives.join(" · ")}</p>
      {km && Number.isFinite(km.n) && <p className="text-[13px] text-ink/70">{km.n} km from {km.from} in a straight line</p>}
      <div className="mt-2 flex min-h-8 items-baseline justify-between gap-3">
        {loading ? <span role="status" aria-label="Checking live price" className="h-6 w-24 animate-pulse rounded-[3px] bg-sand" />
          : offer ? <p><span className="text-[13px] text-ink/70">from</span> <span className="text-xl">{money(offer.total, 0)}</span> <span className="text-[13px] text-ink/70">{plural(nights, "night")}{rooms > 1 ? ` · ${rooms} rooms` : ""}</span></p>
            : <p className="text-sm underline decoration-line underline-offset-4 group-hover:text-oxblood">Check availability</p>}
        {previewing && <span aria-hidden className="text-sm text-oxblood underline underline-offset-4">See rooms</span>}
      </div>
    </article>
  );
}
