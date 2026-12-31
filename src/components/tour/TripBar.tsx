"use client";
import { useState } from "react";
import { dateRange } from "@/components/Chat";
import { SearchForm } from "@/components/SearchForm";
import type { Trip } from "@/domain/basket";
import { getRegion } from "@/domain/regions";

/** The trip being planned, in one line. Opens into the full search form. */
export function TripBar({ trip, startOpen = false }: { trip: Trip; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="relative z-[15] border-b border-line bg-cream px-4 py-2.5">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="mx-auto flex min-h-11 max-w-full cursor-pointer items-center gap-3 rounded border border-line bg-white px-4 py-1.5 text-left text-[15px] transition hover:border-ink">
        <span className="min-w-0">
          {getRegion(trip.region)?.name}<span className="text-ink/70"> · {dateRange(trip.checkin, trip.checkout)} · {trip.adults} adult{trip.adults > 1 ? "s" : ""}, {trip.cars} car{trip.cars > 1 ? "s" : ""}</span>
        </span>
        <span className="shrink-0 text-sm text-oxblood underline underline-offset-4">{open ? "Close" : "Edit"}</span>
      </button>
      {open && (
        <div className="absolute inset-x-4 top-full mx-auto mt-2 max-w-lg">
          <SearchForm {...trip} dense onSubmit={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
