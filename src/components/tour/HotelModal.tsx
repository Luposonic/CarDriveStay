"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { dateRange } from "@/components/Chat";
import { HotelPhoto } from "@/components/HotelPhoto";
import type { HotelRooms } from "@/app/api/hotel-rooms/route";
import type { StayDates, TourStay } from "@/domain/basket";
import { hotelHref, hotelPageFor } from "@/domain/hotel-pages";
import { describeCancellation } from "@/domain/rates";
import { nightsBetween, type TourHotel } from "@/domain/tour";
import { formatDay, money } from "@/lib/format";
import { Modal } from "./Modal";

type Result = { key: string; rooms?: HotelRooms; error?: string };

/** One hotel: photos, why it suits drivers, and live rooms to add to the tour. */
export function HotelModal({ hotel: h, dates, adults, cars, onTour, maxNights, onNights, drive, onAdd, onClose }: {
  hotel: TourHotel; dates: StayDates; adults: number; cars: number;
  /** Already on the tour, so choosing swaps the room. */
  onTour: boolean;
  maxNights: number; onNights: (n: number) => void;
  drive?: React.ReactNode;
  onAdd: (s: TourStay) => void; onClose: () => void;
}) {
  const [result, setResult] = useState<Result>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  const query = { checkin: dates.checkin, checkout: dates.checkout, adults: String(adults), cars: String(cars) };
  const key = new URLSearchParams({ hotelId: h.id, ...query }).toString();
  useEffect(() => {
    const ctrl = new AbortController();
    // The short wait lets someone tap through the nights without a supplier call for each.
    const timer = setTimeout(() => {
      fetch(`/api/hotel-rooms?${key}`, { signal: ctrl.signal })
        .then(async (r) => { const j = await r.json(); setResult(r.ok ? { key, rooms: j } : { key, error: j.error }); })
        .catch(() => { if (!ctrl.signal.aborted) setResult({ key, error: "Live rooms didn't load." }); });
    }, 250);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [key, attempt]);

  const page = hotelPageFor(h.id)?.page;
  const nights = nightsBetween(dates.checkin, dates.checkout);
  const { rooms, error } = result.key === key ? result : {};
  const href = hotelHref(h.id, query);

  return (
    <Modal label={h.name} onClose={onClose}>
      {page && (
        <div className="grid gap-1.5 sm:aspect-[5/2] sm:grid-cols-3 sm:grid-rows-2">
          {page.photos.slice(0, 3).map((p, i) => (
            <div key={p.url} className={`relative overflow-hidden bg-sand ${i === 0 ? "aspect-[2/1] sm:col-span-2 sm:row-span-2 sm:aspect-auto" : "hidden sm:block"}`}>
              <HotelPhoto url={p.url} alt={p.alt} position={p.position} eager sizes={i === 0 ? "(min-width: 640px) 600px, 100vw" : "300px"} />
            </div>
          ))}
        </div>
      )}
      <div className="p-5 sm:p-7">
        <p className="eyebrow text-oxblood">{page?.area ?? h.town}</p>
        <h2 className="mt-1 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">{h.name}</h2>
        <p className="mt-1.5 text-sm text-ink/70">
          Arrive {formatDay(dates.checkin, { weekday: "long", day: "numeric", month: "long" })} · {cars === 1 ? "one room" : `${cars} rooms, one per car`}
        </p>
        {page && <p className="mt-4 leading-relaxed text-ink/80">{page.lead}</p>}
        <dl className="mt-3 space-y-1 text-sm leading-relaxed text-ink/80">
          <div><dt className="inline text-ink">Parking:</dt> <dd className="inline">{h.parking.note}</dd></div>
          <div><dt className="inline text-ink">Drives:</dt> <dd className="inline">{h.drives.join(" · ")}</dd></div>
        </dl>
        {drive && <div className="mt-4 rounded border border-line bg-white p-4">{drive}</div>}
        {href && <Link href={href} className="mt-4 inline-block text-sm underline decoration-line underline-offset-[6px] hover:text-oxblood">Why we picked it for drivers</Link>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded border border-line bg-white p-4">
          <div>
            <h3>How many nights here?</h3>
            <p className="mt-0.5 text-sm text-ink/70">
              {dateRange(dates.checkin, dates.checkout)}{maxNights > 1 && nights >= maxNights && " · as long as your trip dates allow"}
            </p>
          </div>
          <div className="flex items-center rounded border border-line">
            <Step label="One night fewer" disabled={nights <= 1} onClick={() => onNights(nights - 1)}>−</Step>
            <span className="min-w-20 text-center" aria-live="polite">{nights} night{nights > 1 ? "s" : ""}</span>
            <Step label="One night more" disabled={nights >= maxNights} onClick={() => onNights(nights + 1)}>+</Step>
          </div>
        </div>

        <h3 className="eyebrow mt-7 mb-3 text-oxblood">Rooms and rates{nights > 1 && ` for ${nights} nights`}</h3>
        {error ? (
          <p role="alert" className="text-oxblood">{error}{" "}
            <button type="button" className="cursor-pointer underline underline-offset-4" onClick={() => { setResult({ key: "" }); setAttempt(attempt + 1); }}>Try again</button>
          </p>
        ) : !rooms ? (
          <div role="status" aria-label="Checking live rooms" className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((i) => <div key={i} className="h-36 animate-pulse rounded bg-sand" />)}
          </div>
        ) : !rooms.offers.length ? (
          <p className="text-ink/80">No rooms came back for these dates. Try a different number of nights here, or edit your trip dates at the top of the page.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {rooms.offers.map((o) => {
              const extra = o.taxesAndFees.filter((t) => !t.included);
              return (
                <div key={o.offerId} className="flex flex-col rounded border border-line bg-white p-4">
                  <p className="font-serif text-lg leading-snug">{o.roomName}</p>
                  <p className="mt-1 text-xs text-ink/70">{o.boardName ?? "Board not stated"} · {describeCancellation(o)}</p>
                  {extra.length > 0 && <p className="mt-1 text-xs text-oxblood">Payable at hotel: {extra.map((t) => `${t.description ?? "fee"} ${money(t.amount)}`).join(", ")}</p>}
                  <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                    <p className="text-xl">{money(o.total)}</p>
                    <button type="button" aria-label={`${onTour ? "Change to" : "Add"} ${o.roomName}${onTour ? "" : " to tour"}`}
                      onClick={() => onAdd({
                        hotelId: rooms.hotelId, hotelName: h.name, region: h.region, ...dates, adults, cars,
                        offerId: o.offerId, roomName: o.roomName, boardName: o.boardName, cancellation: describeCancellation(o), total: o.total,
                      })}
                      className="shrink-0 cursor-pointer rounded bg-ink px-4 py-2.5 text-sm text-white transition hover:bg-oxblood">
                      {onTour ? "Change to this" : "Add to tour"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}

function Step({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="h-11 w-11 cursor-pointer text-lg transition hover:text-oxblood disabled:cursor-default disabled:opacity-30">{children}</button>;
}
