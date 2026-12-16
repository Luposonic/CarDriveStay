import { Suspense } from "react";
import type { HotelResult } from "@/domain/hotel";
import { getHotelContent } from "@/providers/liteapi/content";
import { captionLabel } from "@/domain/photos";

function money(m: { amount: number; currency: string }) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: m.currency, maximumFractionDigits: 0 }).format(m.amount);
}

export function HotelCard({ hotel, nights, checkin, checkout, adults, cars, region, eager }: {
  hotel: HotelResult; nights: number; checkin: string; checkout: string; adults: number; cars: number; region: string; eager?: boolean;
}) {
  const roomsHref = `/stays/${encodeURIComponent(hotel.supplierHotelId)}?${new URLSearchParams({ checkin, checkout, adults: String(adults), cars: String(cars), region, name: hotel.name })}`;
  const offer = hotel.cheapest;
  const Wrapper = offer ? "a" : "div";
  return (
    <Wrapper {...(offer ? { href: roomsHref } : {})}
      className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-20px_rgba(28,25,23,0.35)]">
      <div className="relative aspect-[3/2] overflow-hidden bg-stone-100">
        <Suspense fallback={<Photo url={hotel.photoUrl} alt={hotel.name} eager={eager} />}>
          <BestPhoto hotel={hotel} eager={eager} />
        </Suspense>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-serif text-xl leading-snug">{hotel.name}</h2>
          {hotel.stars ? <span className="shrink-0 pt-1 text-xs text-stone-500">{hotel.stars}★</span> : null}
        </div>
        <p className="mt-1 text-sm text-stone-500">{[hotel.address, hotel.city].filter(Boolean).join(", ") || "Address not supplied"}</p>
        {hotel.curated && (
          <div className="mt-3 space-y-1 text-xs text-stone-600">
            <p><span className="font-medium text-stone-800">Parking:</span> {hotel.curated.parking.note}</p>
            <p><span className="font-medium text-stone-800">Drives:</span> {hotel.curated.drives.join(" · ")}</p>
          </div>
        )}
        {hotel.reviewScore ? (
          <p className="mt-1 text-xs text-stone-500">Guest score {hotel.reviewScore}{hotel.reviewCount ? ` (${hotel.reviewCount})` : ""}</p>
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          {offer ? (
            <div>
              <p className="text-2xl">{money(offer.total)}</p>
              <p className="text-xs text-stone-500">
                {nights} night{nights > 1 ? "s" : ""}{cars > 1 ? ` · ${cars} rooms` : ""} ·{" "}
                {offer.refundable === true ? "Refundable" : offer.refundable === false ? "Non-refundable" : "Terms unknown"}
              </p>
            </div>
          ) : (
            <p className="text-sm text-stone-500">No rate for these dates.</p>
          )}
          {offer && (
            <span className="rounded-full bg-stone-900 px-4 py-2 text-sm text-white transition group-hover:bg-stone-700">See rooms</span>
          )}
        </div>
      </div>
    </Wrapper>
  );
}

/** Swap in the best outdoor or exterior photo once the hotel's image list arrives (cached for a day). */
async function BestPhoto({ hotel, eager }: { hotel: HotelResult; eager?: boolean }) {
  const content = await getHotelContent(hotel.supplierHotelId);
  const hero = hotel.curated?.heroPhoto;
  // A hand-picked hero photo wins; otherwise the outdoor-first ranking.
  const best = hero ? { url: hero, caption: undefined, kind: "outdoor" as const } : content?.photos[0];
  const free = content?.parking?.toUpperCase() === "FREE";
  return (
    <>
      <Photo url={best?.url ?? hotel.photoUrl} alt={best?.caption ? `${hotel.name}: ${best.caption}` : hotel.name} eager={eager} />
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        {best && (best.kind === "outdoor" || best.kind === "view") && best.caption && <Chip>{captionLabel(best.caption)}</Chip>}
        {free && <Chip>Free parking</Chip>}
      </div>
    </>
  );
}

function Photo({ url, alt, eager }: { url?: string; alt: string; eager?: boolean }) {
  if (!url) return <div className="flex h-full items-center justify-center text-xs text-stone-400">No photo supplied</div>;
  // Supplier CDN hosts vary, so a plain img rather than next/image.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />;
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-stone-800 backdrop-blur">{children}</span>;
}
