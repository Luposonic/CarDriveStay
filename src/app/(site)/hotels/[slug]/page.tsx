import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { HotelPhoto } from "@/components/HotelPhoto";
import { HotelPlate } from "@/components/HotelPlate";
import { PropRow } from "@/components/PropRow";
import { SearchForm } from "@/components/SearchForm";
import { HOTELS_WITH_PAGES, hotelBySlug, hotelHref, type FeaturedHotel, type PagePhoto } from "@/domain/hotel-pages";
import { HOTEL_COORDS } from "@/domain/hotel-coords";
import { getRegion } from "@/domain/regions";
import { parseSearch } from "@/lib/search-params";

export function generateStaticParams() {
  return HOTELS_WITH_PAGES.map((h) => ({ slug: h.page.slug }));
}

export async function generateMetadata({ params }: PageProps<"/hotels/[slug]">): Promise<Metadata> {
  const h = hotelBySlug((await params).slug);
  return h ? { title: `${h.name}, ${h.page.area} · Car Drive Stay`, description: h.page.lead } : {};
}

export default async function HotelLandingPage({ params, searchParams }: PageProps<"/hotels/[slug]">) {
  const h = hotelBySlug((await params).slug);
  if (!h) notFound();
  const { page } = h;
  const [a, b, c, d] = page.photos;
  const region = getRegion(h.region);
  const others = [...HOTELS_WITH_PAGES.filter((o) => o.region === h.region), ...HOTELS_WITH_PAGES.filter((o) => o.region !== h.region)]
    .filter((o) => o.id !== h.id).slice(0, 3);
  const coords = HOTEL_COORDS[h.id];

  return (
    <>
      <div className="mx-auto grid max-w-[1440px] items-start gap-12 px-5 pt-8 pb-16 lg:grid-cols-2 lg:gap-14 lg:px-9 lg:pt-12">
        <section className="lg:sticky lg:top-28">
          <Link href={`/hotels#${h.region}`} className="eyebrow text-ink/70 hover:text-oxblood"><span aria-hidden>‹</span> {region?.name ?? "All hotels"}</Link>
          <p className="eyebrow mt-8 text-oxblood">{page.area} · {h.town}</p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight xl:text-6xl">{h.name}</h1>
          <p className="mt-5 max-w-xl text-xl leading-relaxed text-ink/80">{page.lead}</p>
          <div className="mt-8 max-w-xl">
            <h2 className="eyebrow mb-2.5 text-ink/70">Check rooms and live rates</h2>
            <Suspense fallback={<div className="h-[204px] rounded border border-line bg-white" />}>
              <RatesForm h={h} searchParams={searchParams} />
            </Suspense>
          </div>
        </section>
        <section aria-label={`Photos of ${h.name}`} className="grid grid-cols-2 gap-4 sm:gap-7">
          <div className="space-y-4 sm:space-y-7">
            <Shot p={a} tall eager />
            {c && <Shot p={c} eager />}
          </div>
          <div className="space-y-4 pt-12 sm:space-y-7">
            {b && <Shot p={b} eager />}
            {d && <Shot p={d} tall eager />}
          </div>
        </section>
      </div>

      <section aria-labelledby="why">
        <div className="mx-auto max-w-[1440px] px-5 pb-8 lg:px-9">
          <p className="eyebrow text-oxblood">Why it&apos;s on the list</p>
          <h2 id="why" className="mt-2 font-serif text-4xl tracking-tight">Hand-picked for drivers</h2>
        </div>
        <PropRow headingLevel="h3" items={[
          { label: "Parking", title: page.parkingTitle, body: `${h.parking.note}.` },
          { label: "Roads", title: page.roadsTitle, body: page.roadsSummary },
          { label: "The stay", title: page.stay.title, body: page.stay.body },
        ]} />
      </section>

      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 lg:grid-cols-[2fr_1fr] lg:gap-14 lg:px-9">
        <section aria-labelledby="roads">
          <h2 id="roads" className="font-serif text-3xl tracking-tight">Roads to drive from here</h2>
          <dl className="mt-6 border-b border-line">
            {page.roads.map((r) => (
              <div key={r.name} className="grid gap-1 border-t border-line py-5 sm:grid-cols-[2fr_3fr] sm:gap-8">
                <dt className="font-serif text-xl leading-snug">{r.name}</dt>
                <dd className="leading-relaxed text-ink/80">{r.note}</dd>
              </div>
            ))}
          </dl>
        </section>
        <aside className="self-start rounded border border-line bg-white p-6">
          <h2 className="eyebrow text-oxblood">Before you go</h2>
          <p className="mt-3 leading-relaxed text-ink/80">
            Parking details come from published listings, and we haven&apos;t confirmed them with the hotel. If you need a covered
            space, low-clearance access or room for several cars, ask the hotel before you book.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            {coords && (
              <a href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`} target="_blank" rel="noopener"
                className="underline decoration-line underline-offset-[6px] hover:text-oxblood">Open in Google Maps</a>
            )}
            <Link href="/plan" className="underline decoration-line underline-offset-[6px] hover:text-oxblood">Plan a tour</Link>
          </div>
        </aside>
      </div>

      <section aria-labelledby="more" className="mx-auto max-w-[1440px] px-5 pb-20 lg:px-9">
        <h2 id="more" className="border-t border-line pt-6 font-serif text-3xl tracking-tight">More hand-picked hotels</h2>
        <div className="mt-6 grid gap-x-7 gap-y-10 sm:grid-cols-3">
          {others.map((o) => (
            <HotelPlate key={o.id} href={hotelHref(o.id)} name={o.name} photo={o.page.photos[0]} caption={o.page.area} tag={o.page.parkingTag}
              aspect="aspect-[4/3]" sizes="(min-width: 640px) 33vw, 100vw" headingLevel="h3" />
          ))}
        </div>
      </section>
    </>
  );
}

function Shot({ p, tall, eager }: { p: PagePhoto; tall?: boolean; eager?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-[3px] bg-sand ${tall ? "aspect-[3/4]" : "aspect-[4/3]"}`}>
      <HotelPhoto url={p.url} alt={p.alt} position={p.position} eager={eager} sizes="(min-width: 1440px) 330px, (min-width: 1024px) 24vw, 50vw" />
    </div>
  );
}

/** Pre-fills dates and party from the visitor's search, if they came from one. */
async function RatesForm({ h, searchParams }: { h: FeaturedHotel; searchParams: PageProps<"/hotels/[slug]">["searchParams"] }) {
  const sp = await searchParams;
  await io(); // parseSearch reads today's date: render per request
  const { value: q } = parseSearch(sp);
  return (
    <SearchForm checkin={q.checkin} checkout={q.checkout} adults={q.adults} cars={q.cars} region={h.region} showRegion={false}
      action={`/stays/${encodeURIComponent(h.id)}`} hidden={{ name: h.name }} />
  );
}
