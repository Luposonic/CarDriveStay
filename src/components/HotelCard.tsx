import type { HotelResult } from "@/domain/hotel";

function money(m: { amount: number; currency: string }) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: m.currency, maximumFractionDigits: 0 }).format(m.amount);
}

export function HotelCard({ hotel, nights, checkin, checkout, adults, cars }: {
  hotel: HotelResult; nights: number; checkin: string; checkout: string; adults: number; cars: number;
}) {
  const roomsHref = `/stays/${encodeURIComponent(hotel.supplierHotelId)}?${new URLSearchParams({ checkin, checkout, adults: String(adults), cars: String(cars), name: hotel.name })}`;
  const offer = hotel.cheapest;
  return (
    <article className="flex flex-col border border-stone-200 bg-white">
      <div className="aspect-[4/3] bg-stone-100">
        {hotel.photoUrl ? (
          // Supplier CDN hosts vary, so we use a plain img rather than next/image for now.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hotel.photoUrl} alt={hotel.name} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-stone-400">No photo supplied</div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="font-serif text-xl leading-snug">{hotel.name}</h2>
        <p className="mt-1 text-sm text-stone-500">{[hotel.address, hotel.city].filter(Boolean).join(", ") || "Address not supplied"}</p>
        <p className="mt-2 text-xs text-stone-500">
          {hotel.stars ? `${hotel.stars}★` : null}
          {hotel.stars && hotel.reviewScore ? " · " : null}
          {hotel.reviewScore ? `Guest score ${hotel.reviewScore}${hotel.reviewCount ? ` (${hotel.reviewCount})` : ""}` : null}
        </p>
        <div className="mt-auto pt-5">
          {offer ? (
            <>
              <p className="text-2xl">
                {money(offer.total)}
                <span className="ml-2 text-sm text-stone-500">
                  {nights} night{nights > 1 ? "s" : ""} · {money(offer.perNight)}/night
                </span>
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {offer.roomName}
                {offer.boardName ? ` · ${offer.boardName}` : ""}
                {" · "}
                {offer.refundable === true ? "Refundable" : offer.refundable === false ? "Non-refundable" : "Cancellation terms unknown"}
              </p>
            </>
          ) : (
            <p className="text-sm text-stone-500">No rate returned for these dates.</p>
          )}
          {offer && (
            <a href={roomsHref} className="mt-4 inline-block bg-stone-900 px-4 py-2 text-sm text-white">See rooms</a>
          )}
          <p className="mt-3 text-[10px] uppercase tracking-[0.15em] text-stone-400">LiteAPI {hotel.supplierHotelId}</p>
        </div>
      </div>
    </article>
  );
}
