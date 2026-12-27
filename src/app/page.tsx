import { Suspense } from "react";
import { io } from "next/cache";
import { SearchForm } from "@/components/SearchForm";
import { SearchSwitcher } from "@/components/SearchSwitcher";
import { HeroGallery } from "@/components/HeroGallery";
import { PromptBox } from "@/components/planner/PromptBox";
import { defaultDates } from "@/lib/search-params";

/** Why this beats a general booking site: the homepage's "why better" answer. */
const WHY: [string, string][] = [
  ["Parking you can trust", "Secure, covered or garage parking spelled out before you book."],
  ["Built for groups", "One room per car, so a club books the same hotel together."],
  ["Roads, not just rooms", "Stays chosen for the passes and routes nearby, joined into a multi-stop tour."],
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12 lg:py-10">
      <section className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
        <div className="max-w-xl">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">For car clubs and enthusiast drivers</p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight sm:text-6xl">
            Find somewhere worth driving to.
          </h1>
          <p className="mt-5 text-lg text-stone-600">
            Plan and book driving tours through Europe&rsquo;s best car country, whether you bring a classic, a sports car or a
            whole club. Every hotel is hand-picked for the things general booking sites leave out.
          </p>
          <div className="mt-8">
            <SearchSwitcher
              chat={<PromptBox />}
              classic={
                <Suspense fallback={<div className="h-[330px] rounded-[28px] border border-stone-200 bg-white" />}>
                  <DatedSearchForm />
                </Suspense>
              }
            />
          </div>
          <p className="mt-4 pl-3 text-xs text-stone-500">Hand-picked stays in Tuscany, the Dolomites, Provence and Lake Annecy.</p>
        </div>
        {/* Fixed height, at least as tall as the text column with either search box, so switching moves nothing here or below. */}
        <div className="lg:h-[740px]">
          <HeroGallery />
        </div>
      </section>
      <ul className="mt-12 grid gap-6 sm:grid-cols-3 lg:mt-16">
        {WHY.map(([title, body]) => (
          <li key={title} className="border-l border-stone-300 pl-4">
            <p className="font-medium text-stone-900">{title}</p>
            <p className="mt-1 text-sm text-stone-600">{body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Default dates depend on today, so compute them per request rather than in the static shell. */
async function DatedSearchForm() {
  await io();
  const { checkin, checkout } = defaultDates();
  return <SearchForm heading="Where are we driving to?" checkin={checkin} checkout={checkout} adults={2} cars={1} />;
}
