import { Suspense } from "react";
import { io } from "next/cache";
import { SearchForm } from "@/components/SearchForm";
import { HeroGallery } from "@/components/HeroGallery";
import { PromptBox } from "@/components/planner/PromptBox";
import { defaultDates } from "@/lib/search-params";

export default function Home() {
  return (
    <section className="mx-auto grid min-h-[calc(100svh-3.5rem)] max-w-6xl items-center gap-12 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16 lg:py-10">
      <div className="max-w-xl">
        <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Stays for people who drive</p>
        <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight sm:text-6xl">
          Find somewhere worth driving to.
        </h1>
        <p className="mt-5 text-lg text-stone-600">
          Hotels picked for the setting, safe parking and the roads nearby. Bring the whole club: one room per car.
        </p>
        <div className="mt-8">
          <PromptBox />
        </div>
        <details className="group mt-4">
          <summary className="cursor-pointer list-none pl-3 text-sm text-stone-600 hover:text-stone-900">
            Or search one region by dates <span className="inline-block transition group-open:rotate-90">›</span>
          </summary>
          <div className="mt-3">
            <Suspense fallback={<div className="h-[300px] rounded-[28px] border border-stone-200 bg-white" />}>
              <DatedSearchForm />
            </Suspense>
          </div>
        </details>
        <p className="mt-4 pl-3 text-xs text-stone-500">Hand-picked stays in Tuscany, the Dolomites, Provence and Lake Annecy.</p>
      </div>
      <div className="h-full lg:max-h-[760px] lg:min-h-[560px]">
        <HeroGallery />
      </div>
    </section>
  );
}

/** Default dates depend on today, so compute them per request rather than in the static shell. */
async function DatedSearchForm() {
  await io();
  const { checkin, checkout } = defaultDates();
  return <SearchForm checkin={checkin} checkout={checkout} adults={2} cars={1} />;
}
