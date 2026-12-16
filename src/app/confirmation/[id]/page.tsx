import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBooking } from "@/server/booking-store";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "Confirmed · Car Drive Stay" };

export default function ConfirmationPage(props: PageProps<"/confirmation/[id]">) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Suspense fallback={<p className="text-sm text-stone-500">Loading…</p>}>
        <Confirmation {...props} />
      </Suspense>
    </div>
  );
}

async function Confirmation({ params }: PageProps<"/confirmation/[id]">) {
  const { id } = await params;
  const b = await getBooking(id);
  if (!b || b.state !== "confirmed") notFound();
  const price = b.prebookPrice ?? b.quotedPrice;
  return (
    <article className="border border-stone-200 bg-white p-8">
      <p className="text-xs uppercase tracking-[0.2em] text-green-700">Confirmed{process.env.LITEAPI_API_KEY?.startsWith("sand") ? " · sandbox" : ""}</p>
      <h1 className="mt-2 font-serif text-3xl">{b.hotelName}</h1>
      <dl className="mt-6 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-stone-500">Booking reference</dt><dd className="font-mono">{b.supplierBookingId}</dd>
        <dt className="text-stone-500">Hotel confirmation</dt><dd className="font-mono">{b.hotelConfirmationCode ?? "Not yet issued by hotel"}</dd>
        <dt className="text-stone-500">Dates</dt><dd>{b.checkin} to {b.checkout}</dd>
        <dt className="text-stone-500">Room</dt><dd>{b.roomName}{b.boardName ? ` · ${b.boardName}` : ""}</dd>
        <dt className="text-stone-500">Paid</dt><dd>{money(price)}</dd>
        <dt className="text-stone-500">Cancellation</dt><dd>{b.quotedCancellation}</dd>
        <dt className="text-stone-500">Supplier status</dt><dd>{b.supplierStatus}</dd>
      </dl>
      <details className="mt-8 text-xs text-stone-500">
        <summary>Booking state history</summary>
        <ol className="mt-2 space-y-1 font-mono">
          {b.history.map((h, i) => <li key={i}>{h.at} {h.from} → {h.to}{h.reason ? ` (${h.reason})` : ""}</li>)}
        </ol>
      </details>
    </article>
  );
}
