import type { Metadata } from "next";
import Link from "next/link";
import { CarPhotos } from "@/components/CarPhotos";
import { MAX_ADULTS, MAX_ROOMS } from "@/lib/search-params";
import { LITEAPI_URL, STRAPLINE } from "@/lib/site";

export const metadata: Metadata = { title: "About us · Car Drive Stay", description: `${STRAPLINE}. How we choose, and who powers the bookings.` };

const link = "underline decoration-line underline-offset-[6px] hover:text-oxblood";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-20 lg:px-9 lg:pt-16">
      <p className="eyebrow text-oxblood">About us</p>
      <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[1.05] tracking-tight sm:text-6xl">Somewhere good to stop, somewhere sensible to park.</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">
        Car Drive Stay is a booking site for people who travel for the drive. General booking sites will tell you about the
        pillows. We start with the parking and the roads.
      </p>
      <CarPhotos />
      <div className="mt-14 border-b border-line">
        <Section id="how-we-choose" title="How we choose hotels">
          <p>We keep a short list and look for three things: what the hotel publishes about parking, which roads are worth driving nearby, and whether it is somewhere you would want to spend the evening.</p>
          <p>We work from published information, and we haven&apos;t confirmed parking with the hotels ourselves. If a covered space or low-clearance access matters to you, ask the hotel before you book.</p>
          <p><Link href="/hotels" className={link}>See every hotel on the list</Link></p>
        </Section>
        <Section id="car-clubs" title="Car clubs">
          <p>Say how many of you there are and how many rooms you want, up to {MAX_ADULTS} people and {MAX_ROOMS} rooms in a single search. The tour planner joins several hotels into one route.</p>
          <p><Link href="/plan" className={link}>Plan a tour</Link></p>
        </Section>
        <Section id="liteapi" title="Powered by LiteAPI by Nuitee">
          <p>Hotel content, live rates, payment and booking all run on <a href={LITEAPI_URL} className={link}>LiteAPI</a>, the hotel booking platform from Nuitee. We bring the curation and the route planning.</p>
        </Section>
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-16 gap-4 border-t border-line py-8 md:grid-cols-[1fr_2fr] md:gap-14">
      <h2 className="font-serif text-3xl leading-tight tracking-tight">{title}</h2>
      <div className="max-w-2xl space-y-4 text-[17px] leading-relaxed text-ink/80">{children}</div>
    </section>
  );
}
