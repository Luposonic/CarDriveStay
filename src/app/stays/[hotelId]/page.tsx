import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { getHotelRates } from "@/providers/liteapi/rates";
import { LiteApiError } from "@/providers/liteapi/client";
import { parseSearch } from "@/lib/search-params";
import { describeCancellation } from "@/domain/rates";
import { money } from "@/lib/format";
import { SelectRateButton } from "@/components/SelectRateButton";

export const metadata: Metadata = { title: "Rooms and rates · Car Drive Stay" };

export default function StayPage(props: PageProps<"/stays/[hotelId]">) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Suspense fallback={<p className="text-sm text-stone-500">Checking live availability…</p>}>
        <Rates {...props} />
      </Suspense>
    </div>
  );
}

async function Rates({ params, searchParams }: PageProps<"/stays/[hotelId]">) {
  const { hotelId } = await params;
  const sp = await searchParams;
  const name = (Array.isArray(sp.name) ? sp.name[0] : sp.name) || "This stay";
  await io(); // parseSearch reads today's date: render per request
  const parsed = parseSearch(sp);
  if (!parsed.ok) return <p className="text-sm text-red-700">{parsed.error}</p>;
  const { checkin, checkout, adults, cars, nights, occupancies } = parsed.value;

  let offers;
  try {
    offers = await getHotelRates({ hotelId, checkin, checkout, occupancies });
  } catch (e) {
    if (!(e instanceof LiteApiError)) console.error(e);
    return <p className="text-sm text-red-700">We couldn&apos;t reach the hotel supplier just now. Please try again.</p>;
  }

  return (
    <>
      <h1 className="font-serif text-3xl">{name}</h1>
      <p className="mt-1 text-sm text-stone-500">
        {checkin} to {checkout} · {nights} night{nights > 1 ? "s" : ""} · {adults} adult{adults > 1 ? "s" : ""} · {cars === 1 ? "one room" : `${cars} rooms, one per car`} · live LiteAPI rates
      </p>
      {offers.length === 0 ? (
        <p className="mt-8 text-sm text-stone-600">No rooms are available for these dates.</p>
      ) : (
        <ul className="mt-8 divide-y divide-stone-200 border border-stone-200 bg-white">
          {offers.map((o) => (
            <li key={o.offerId} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="font-medium">{o.roomName}</p>
                <p className="mt-1 text-xs text-stone-500">
                  {o.boardName ?? "Board not stated"} · {describeCancellation(o)}
                </p>
                {o.taxesAndFees.some((t) => !t.included) && (
                  <p className="mt-1 text-xs text-amber-700">
                    Payable at hotel: {o.taxesAndFees.filter((t) => !t.included).map((t) => `${t.description ?? "fee"} ${money(t.amount)}`).join(", ")}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-xl">{money(o.total)}</p>
                <SelectRateButton
                  hotelId={hotelId} hotelName={name} offerId={o.offerId}
                  checkin={checkin} checkout={checkout} occupancies={occupancies}
                  shown={{ total: o.total, roomName: o.roomName, boardName: o.boardName, cancellation: describeCancellation(o) }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
