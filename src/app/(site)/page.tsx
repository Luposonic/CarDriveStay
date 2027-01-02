import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { SearchForm } from "@/components/SearchForm";
import { SearchSwitcher } from "@/components/SearchSwitcher";
import { HotelPlate } from "@/components/HotelPlate";
import { PropRow } from "@/components/PropRow";
import { PromptBox } from "@/components/planner/PromptBox";
import { CAR_GUIDES } from "@/domain/car-guides";
import { HOMEPAGE_HOTELS, hotelHref, type FeaturedHotel } from "@/domain/hotel-pages";
import { defaultDates } from "@/lib/search-params";
import { STRAPLINE } from "@/lib/site";

/** Why this beats a general booking site: the homepage's "why better" answer. */
const WHY = [
  { label: "Parking", title: "Secure parking", body: "Every hotel has somewhere sensible to leave the car, and we tell you what it is before you book." },
  { label: "Hotels", title: "Spectacular hotels only", body: "A short list, picked by hand. If a hotel isn't worth the drive, it isn't on it." },
  { label: "Places", title: "Near great roads and significant places", body: "Close to the passes, circuits and car museums worth planning a trip around." },
];

export default function Home() {
  const [a, b, c, d] = HOMEPAGE_HOTELS;
  return (
    <>
      <div className="mx-auto grid max-w-[1440px] items-start gap-12 px-5 pt-10 pb-16 lg:grid-cols-2 lg:gap-14 lg:px-9 lg:pt-16">
        <section>
          <p className="eyebrow flex items-center gap-2.5 text-oxblood">
            <span className="hidden h-px w-7 shrink-0 bg-oxblood sm:block" aria-hidden />{STRAPLINE}
          </p>
          <h1 className="mt-5 font-serif text-5xl leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl">Worth the Drive.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">
            Plan and book driving tours through Europe&rsquo;s best car country, whether you bring a classic, a sports car or a
            whole club. Every hotel is hand-picked for the things general booking sites leave out.
          </p>
          <div className="mt-6">
            <SearchSwitcher
              chat={<PromptBox />}
              classic={
                <>
                  <Suspense fallback={<div className="h-[209px] rounded border border-line bg-white" />}>
                    <DatedSearchForm />
                  </Suspense>
                  <nav aria-label="Hotels near car museums and circuits" className="mt-4 flex flex-wrap items-center gap-2.5">
                    <span className="eyebrow text-ink/70">Stay near:</span>
                    {CAR_GUIDES.map((g) => (
                      <Link key={g.label} href={`/hotels#${g.region}`} className="eyebrow rounded border border-line bg-sand px-3 py-1 hover:border-ink">{g.label}</Link>
                    ))}
                  </nav>
                </>
              }
            />
          </div>
        </section>
        <section aria-label="Featured hotels" className="grid grid-cols-2 gap-4 sm:gap-7">
          <div className="space-y-8">
            <Featured h={a} n={1} tall eager />
            <Featured h={c} n={3} eager />
          </div>
          <div className="space-y-8 pt-12">
            <Featured h={b} n={2} eager />
            <Featured h={d} n={4} tall eager />
          </div>
        </section>
      </div>
      <PropRow items={WHY} />
    </>
  );
}

function Featured({ h, n, tall, eager }: { h: FeaturedHotel; n: number; tall?: boolean; eager?: boolean }) {
  return (
    <HotelPlate href={hotelHref(h.id)} name={h.name} photo={h.page.photos[0]} caption={`0${n} · ${h.page.area}`} tag={h.page.parkingTag}
      aspect={tall ? "aspect-[3/4]" : "aspect-[4/3]"} sizes="(min-width: 1440px) 330px, (min-width: 1024px) 24vw, 50vw" eager={eager} />
  );
}

/** Default dates depend on today, so compute them per request rather than in the static shell. */
async function DatedSearchForm() {
  await io();
  const { checkin, checkout } = defaultDates();
  return <SearchForm checkin={checkin} checkout={checkout} adults={2} rooms={1} />;
}
