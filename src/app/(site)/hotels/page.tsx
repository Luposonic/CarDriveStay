import type { Metadata } from "next";
import { HotelPlate } from "@/components/HotelPlate";
import { HOTELS_WITH_PAGES, hotelHref } from "@/domain/hotel-pages";
import { REGIONS } from "@/domain/regions";

export const metadata: Metadata = {
  title: "Hand-picked hotels · Car Drive Stay",
  description: "Every hotel on the Car Drive Stay list, with its parking and the roads nearby.",
};

export default function HotelsPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-20 lg:px-9 lg:pt-16">
      <p className="eyebrow text-oxblood">{HOTELS_WITH_PAGES.length} hotels, {REGIONS.length} regions</p>
      <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight sm:text-6xl">Hand-picked hotels</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/80">
        A short list on purpose. Each one is here for its roads and somewhere sensible to leave the car.
      </p>
      {REGIONS.map((r) => {
        const hotels = HOTELS_WITH_PAGES.filter((h) => h.region === r.slug);
        if (!hotels.length) return null;
        return (
          <section key={r.slug} id={r.slug} className="mt-14 scroll-mt-20 border-t border-line pt-6">
            <h2 className="font-serif text-3xl tracking-tight">{r.name}</h2>
            <div className="mt-6 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {hotels.map((h) => (
                <HotelPlate key={h.id} href={hotelHref(h.id)} name={h.name} photo={h.page.photos[0]} caption={h.page.area} tag={h.page.parkingTag}
                  aspect="aspect-[4/3]" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" headingLevel="h3">
                  <p className="mt-1 text-[15px] leading-relaxed text-ink/80">{h.page.lead}</p>
                </HotelPlate>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
