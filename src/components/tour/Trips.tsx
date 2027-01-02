"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dateRange } from "@/components/Chat";
import { HotelPhoto } from "@/components/HotelPhoto";
import { basketTotal, shortNames, tripSpan, tripStatus, type TourStay } from "@/domain/basket";
import { hotelPageFor } from "@/domain/hotel-pages";
import { money, partyText } from "@/lib/format";
import { deleteTour, deleteTrip, reopenTrip, useTour, useTrips } from "./store";

const link = "cursor-pointer py-1 underline decoration-line underline-offset-4 hover:text-oxblood";

/** Every tour kept in this browser: the one in progress, then those saved for later or already booked. */
export function Trips() {
  const router = useRouter();
  const tour = useTour();
  const trips = useTrips();
  const [undo, setUndo] = useState<{ run: () => void }>();
  const [failed, setFailed] = useState(false);
  // Next keeps this page mounted after leaving it, so an old undo must not linger.
  useEffect(() => () => { setUndo(undefined); setFailed(false); }, []);

  if (!tour || !trips) return <div role="status" aria-label="Opening your trips" className="h-[calc(100svh-4rem)] animate-pulse bg-sand" />;

  const remove = (run: (() => void) | undefined) => { setUndo(run && { run }); setFailed(!run); };
  const open = (id: string) => { if (reopenTrip(id)) router.push("/tour"); else setFailed(true); };

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 lg:py-14">
      <h1 className="font-serif text-4xl tracking-tight">Your trips</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink/70">Kept in this browser only. Prices and rooms are checked again before you pay.</p>
      {undo && (
        <p role="status" className="mt-5 flex gap-4 rounded border border-line bg-white p-4 text-sm">
          Trip deleted.
          <button type="button" onClick={() => { undo.run(); setUndo(undefined); }} className="cursor-pointer underline underline-offset-4 hover:text-oxblood">Undo</button>
        </p>
      )}
      {failed && <p role="alert" className="mt-5 text-sm text-oxblood">Your browser didn&apos;t let us save that change. Please try again.</p>}

      {tour.length + trips.length === 0 ? (
        <div className="mt-8 rounded border border-dashed border-line px-5 py-10 text-center">
          <p className="font-serif text-2xl">No trips yet</p>
          <Link href="/search" className="mt-4 inline-block rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Plan a tour</Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-6">
          {tour.length > 0 && (
            <TripRow stays={tour} current onDelete={() => remove(deleteTour())}>
              <Link href="/tour" className={link}>Open</Link>
            </TripRow>
          )}
          {trips.map((t) => (
            <TripRow key={t.id} stays={t.stays} onDelete={() => remove(deleteTrip(t.id))}>
              <button type="button" onClick={() => open(t.id)} aria-label={`Open ${shortNames(t.stays)}`} className={link}>Open</button>
            </TripRow>
          ))}
        </ul>
      )}
    </div>
  );
}

function TripRow({ stays, current, onDelete, children }: { stays: TourStay[]; current?: boolean; onDelete: () => void; children: React.ReactNode }) {
  const status = tripStatus(stays, new Date().toISOString().slice(0, 10));
  const booked = stays.filter((s) => s.booked).length;
  const label = { booked: "Booked", "part-booked": `${booked} of ${stays.length} booked`, past: "Dates have passed", open: current ? "In progress" : "Saved" }[status];
  const { checkin, checkout } = tripSpan(stays);
  const photo = hotelPageFor(stays[0].hotelId)?.page.photos[0];
  const total = basketTotal(stays);
  return (
    <li className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 border-t border-line pt-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-5">
      <div className="relative aspect-square self-start overflow-hidden rounded-[3px] bg-sand sm:aspect-[4/3]">
        {photo && <HotelPhoto url={photo.url} alt={photo.alt} position={photo.position} eager sizes="(min-width: 640px) 176px, 96px" />}
      </div>
      <div>
        <p className="eyebrow text-oxblood">{label}</p>
        <h2 className="mt-1 font-serif text-2xl leading-snug">{shortNames(stays)}</h2>
        <p className="mt-1 text-sm text-ink/80">{dateRange(checkin, checkout)} · {partyText(stays[0])}{total && ` · ${money(total, 0)}`}</p>
        <div className="mt-1.5 flex gap-5 text-sm">
          {(current || status !== "past") && children}
          {/* Booked hotels can't be deleted here, so a fully booked trip has nothing to delete. */}
          {status !== "booked" && (
            <button type="button" onClick={onDelete} aria-label={`Delete ${shortNames(stays)}`} className={link}>{booked ? "Delete unbooked hotels" : "Delete"}</button>
          )}
        </div>
      </div>
    </li>
  );
}
