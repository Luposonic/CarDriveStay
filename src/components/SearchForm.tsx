import Form from "next/form";

type Props = { checkin: string; checkout: string; adults: number };

/** Plain GET form to /search. Works without client JS. */
export function SearchForm({ checkin, checkout, adults }: Props) {
  const field = "block w-full border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-stone-900";
  const label = "block text-xs uppercase tracking-[0.15em] text-stone-500 mb-1";
  return (
    <Form action="/search" className="grid grid-cols-2 gap-4 sm:grid-cols-[1.2fr_1fr_1fr_0.6fr_auto] sm:items-end">
      <div className="col-span-2 sm:col-span-1">
        <label className={label} htmlFor="region">Region</label>
        <select id="region" name="region" defaultValue="tuscany" className={field}>
          <option value="tuscany">Tuscany, Italy</option>
        </select>
      </div>
      <div>
        <label className={label} htmlFor="checkin">Check-in</label>
        <input id="checkin" name="checkin" type="date" required defaultValue={checkin} className={field} />
      </div>
      <div>
        <label className={label} htmlFor="checkout">Check-out</label>
        <input id="checkout" name="checkout" type="date" required defaultValue={checkout} className={field} />
      </div>
      <div>
        <label className={label} htmlFor="adults">Adults</label>
        <input id="adults" name="adults" type="number" min={1} max={6} defaultValue={adults} className={field} />
      </div>
      <button type="submit" className="bg-stone-900 px-6 py-2 text-sm text-white hover:bg-stone-700">
        Search
      </button>
    </Form>
  );
}
