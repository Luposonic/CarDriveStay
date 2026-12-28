import { Suspense } from "react";
import Link from "next/link";
import type { HotelResult } from "@/domain/hotel";
import { hotelPageFor, hotelHref } from "@/domain/hotel-pages";
import { getHotelContent } from "@/providers/liteapi/content";
import { HotelPlate } from "@/components/HotelPlate";
import { money } from "@/lib/format";

/** A search result: the site's hotel tile plus parking, drives and the live price. */
export function HotelCard({ hotel, nights, checkin, checkout, adults, cars, region, eager }: {
  hotel: HotelResult; nights: number; checkin: string; checkout: string; adults: number; cars: number; region: string; eager?: boolean;
}) {
  const query = { checkin, checkout, adults: String(adults), cars: String(cars) };
  const roomsHref = `/stays/${encodeURIComponent(hotel.supplierHotelId)}?${new URLSearchParams({ ...query, region, name: hotel.name })}`;
  const offer = hotel.cheapest;
  const page = hotelPageFor(hotel.supplierHotelId)?.page;
  const plate = {
    href: hotelHref(hotel.supplierHotelId, query) ?? (offer ? roomsHref : undefined),
    name: hotel.name,
    caption: page?.area ?? hotel.city ?? hotel.address ?? "",
    tag: page?.parkingTag,
    aspect: "aspect-[4/3]",
    sizes: "(min-width: 1536px) 22vw, (min-width: 1024px) 32vw, (min-width: 640px) 50vw, 100vw",
    eager,
  };
  const body = (
    <>
      {hotel.curated && (
        <dl className="mt-2 space-y-1 text-sm leading-relaxed text-ink/80">
          <div><dt className="inline text-ink">Parking:</dt> <dd className="inline">{hotel.curated.parking.note}</dd></div>
          <div><dt className="inline text-ink">Drives:</dt> <dd className="inline">{hotel.curated.drives.join(" · ")}</dd></div>
        </dl>
      )}
      {(hotel.stars || hotel.reviewScore) && (
        <p className="mt-2 text-[13px] text-ink/70">
          {[hotel.stars && `${hotel.stars}★`, hotel.reviewScore && `Guest score ${hotel.reviewScore}${hotel.reviewCount ? ` (${hotel.reviewCount})` : ""}`].filter(Boolean).join(" · ")}
        </p>
      )}
      <div className="mt-4 flex items-end justify-between gap-3">
        {offer ? (
          <>
            <div>
              <p className="text-2xl">{money(offer.total, 0)}</p>
              <p className="text-[13px] text-ink/70">
                {nights} night{nights > 1 ? "s" : ""}{cars > 1 ? ` · ${cars} rooms` : ""} ·{" "}
                {offer.refundable === true ? "Refundable" : offer.refundable === false ? "Non-refundable" : "Terms unknown"}
              </p>
            </div>
            <Link href={roomsHref} aria-label={`See rooms at ${hotel.name}`} className="shrink-0 rounded bg-ink px-4 py-2 text-sm text-white transition hover:bg-oxblood">See rooms</Link>
          </>
        ) : (
          <p className="text-sm text-ink/70">No rate for these dates.</p>
        )}
      </div>
    </>
  );

  const known = page?.photos[0] ?? (hotel.curated?.heroPhoto ? { url: hotel.curated.heroPhoto, alt: hotel.name } : undefined);
  if (known) return <HotelPlate {...plate} photo={known}>{body}</HotelPlate>;
  const fallback = hotel.photoUrl ? { url: hotel.photoUrl, alt: hotel.name } : undefined;
  return (
    <Suspense fallback={<HotelPlate {...plate} photo={fallback}>{body}</HotelPlate>}>
      {/* No chosen photo yet: use the outdoor-first ranking of the supplier's images (cached for a day). */}
      {getHotelContent(hotel.supplierHotelId).then((c) => (
        <HotelPlate {...plate} photo={c?.photos[0] ? { url: c.photos[0].url, alt: c.photos[0].caption ? `${hotel.name}: ${c.photos[0].caption}` : hotel.name } : fallback}>{body}</HotelPlate>
      ))}
    </Suspense>
  );
}
