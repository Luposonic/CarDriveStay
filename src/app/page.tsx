import { Suspense } from "react";
import { io } from "next/cache";
import { SearchForm } from "@/components/SearchForm";
import { defaultDates } from "@/lib/search-params";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Tuscany first</p>
      <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-tight tracking-tight">
        Find somewhere worth driving to.
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-stone-600">
        Places to stay chosen for the setting, the parking and the roads nearby. This early build searches live
        availability and rates across Tuscany.
      </p>
      <div className="mt-12 border border-stone-200 bg-white p-6">
        <Suspense fallback={<div className="h-16" />}>
          <DatedSearchForm />
        </Suspense>
      </div>
    </div>
  );
}

/** Default dates depend on today, so compute them per request rather than in the static shell. */
async function DatedSearchForm() {
  await io();
  const { checkin, checkout } = defaultDates();
  return <SearchForm checkin={checkin} checkout={checkout} adults={2} />;
}
