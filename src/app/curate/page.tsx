import { Suspense } from "react";
import type { Metadata } from "next";
import { liteFetch, LiteApiError } from "@/providers/liteapi/client";
import { CURATED_HOTELS, findCurated } from "@/domain/curated-hotels";
import { getRegion } from "@/domain/regions";

export const metadata: Metadata = { title: "Curate · Car Drive Stay", robots: { index: false, follow: false } };

type LiteHotelRow = { id: string; name?: string; city?: string; country?: string; address?: string; stars?: number; rating?: number; reviewCount?: number };

const COUNTRIES = [["IT", "Italy"], ["FR", "France"], ["CH", "Switzerland"], ["AT", "Austria"], ["DE", "Germany"], ["ES", "Spain"], ["PT", "Portugal"], ["GB", "United Kingdom"], ["MC", "Monaco"]];

/** Internal tool: find a hotel's LiteAPI id by name, then add it to src/domain/curated-hotels.ts. */
export default function CuratePage({ searchParams }: PageProps<"/curate">) {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-6 py-10">
      <header>
        <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Internal</p>
        <h1 className="mt-2 font-serif text-4xl">Find a hotel in Nuitee</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600">
          Search LiteAPI&apos;s hotel list by name. Copy the id into <code>src/domain/curated-hotels.ts</code> and it
          appears in search for its region. Some hotels have two records; list both ids and search shows the cheaper.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm text-stone-500">Loading…</p>}>
        <Lookup searchParams={searchParams} />
      </Suspense>
      <section>
        <h2 className="font-serif text-2xl">On the list now ({CURATED_HOTELS.length})</h2>
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500">
            <tr><th className="py-2">Hotel</th><th>Region</th><th>LiteAPI ids</th><th>Parking evidence</th></tr>
          </thead>
          <tbody>
            {CURATED_HOTELS.map((h) => (
              <tr key={h.name} className="border-t border-stone-200">
                <td className="py-2">{h.name}<span className="block text-xs text-stone-500">{h.town}</span></td>
                <td>{getRegion(h.region)?.name ?? h.region}</td>
                <td className="font-mono text-xs">{h.liteapiIds.join(", ")}</td>
                <td className="capitalize">{h.parking.evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

async function Lookup({ searchParams }: Pick<PageProps<"/curate">, "searchParams">) {
  const sp = await searchParams;
  const first = (k: string) => ((Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined)?.trim();
  const name = first("name") ?? "";
  const country = (first("country") || "IT").toUpperCase();

  let rows: LiteHotelRow[] = [];
  let error: string | undefined;
  if (name.length >= 3) {
    try {
      const res = await liteFetch<{ data?: LiteHotelRow[] }>("/data/hotels", {
        operation: "data.hotels.lookup",
        query: { countryCode: country, hotelName: name, limit: 25 },
        revalidate: 86_400,
      });
      rows = res.data ?? [];
    } catch (e) {
      error = e instanceof LiteApiError && e.operation === "config" ? e.message : "LiteAPI didn't answer. Try again.";
    }
  }

  const input = "rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm";
  return (
    <section className="space-y-4">
      <form className="flex flex-wrap gap-2">
        <input name="name" defaultValue={name} placeholder="Hotel name, e.g. Forestis" minLength={3} required className={`${input} min-w-64 flex-1`} />
        <select name="country" defaultValue={country} className={input}>
          {COUNTRIES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
        <button className="rounded-full bg-stone-900 px-5 py-2 text-sm text-white">Search</button>
      </form>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {name.length >= 3 && !error && rows.length === 0 && (
        <p className="text-sm text-stone-600">No match. Try a shorter part of the name, drop words like &quot;Hotel&quot;, or check the country.</p>
      )}
      {rows.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-stone-500">
            <tr><th className="py-2">LiteAPI id</th><th>Name</th><th>Town</th><th>Stars</th><th>Guest score</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-stone-200 align-top">
                <td className="py-2 font-mono text-xs">
                  {r.id}
                  {findCurated(r.id) && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 font-sans text-[10px] text-emerald-800">on list</span>}
                </td>
                <td>{r.name}<span className="block text-xs text-stone-500">{r.address}</span></td>
                <td>{r.city}</td>
                <td>{r.stars || "–"}</td>
                <td>{r.rating ? `${r.rating}${r.reviewCount ? ` (${r.reviewCount})` : ""}` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
