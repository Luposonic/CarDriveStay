import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBooking } from "@/server/booking-store";
import { stayPhoto } from "@/server/stay-photo";
import { AppShell, AssistantMessage, Thinking, UserBubble, dateRange } from "@/components/Chat";
import { TourNext } from "@/components/tour/TourLinks";
import { nightsBetween, partyLabel } from "@/components/BookingSummary";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "Confirmed · Car Drive Stay" };

export default function ConfirmationPage(props: PageProps<"/confirmation/[id]">) {
  return (
    <Suspense fallback={<AppShell conversation={<Thinking label="Loading your booking…" />} composer={null} canvas={null} />}>
      <Confirmation {...props} />
    </Suspense>
  );
}

const isSandbox = () => /^sand(box)?_/.test(process.env.LITEAPI_API_KEY ?? "");

async function Confirmation({ params }: PageProps<"/confirmation/[id]">) {
  const { id } = await params;
  const b = await getBooking(id);
  if (!b || b.state !== "confirmed") notFound();
  const [photo] = await Promise.all([stayPhoto(b.hotelId)]);
  const price = b.prebookPrice ?? b.quotedPrice;
  const nights = nightsBetween(b.checkin, b.checkout);
  const sandbox = isSandbox();
  // The sandbox returns placeholder hotel codes such as "test"; only show real ones.
  const hotelCode = !sandbox && b.hotelConfirmationCode ? b.hotelConfirmationCode : undefined;

  return (
    <AppShell
      conversation={
        <>
          <UserBubble>Pay and confirm my room at {b.hotelName ?? "the hotel"}.</UserBubble>
          <AssistantMessage meta={sandbox ? "Sandbox booking · no real money moved" : undefined}>
            <p>You&apos;re booked. The hotel has confirmed your stay for {dateRange(b.checkin, b.checkout)}.</p>
            <p>Keep your reference <strong className="font-mono font-medium">{b.supplierBookingId}</strong> handy for any changes.</p>
          </AssistantMessage>
        </>
      }
      composer={
        <TourNext bookingId={id}><Link href="/" className="flex items-center justify-center rounded border border-line bg-white px-5 py-3 text-sm transition hover:border-ink">
          Plan another drive
        </Link></TourNext>
      }
      canvas={
        <article className="mx-auto max-w-2xl overflow-hidden rounded border border-line bg-white lg:mt-6">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={b.hotelName ?? "Hotel"} className="aspect-[2/1] w-full object-cover" />
          )}
          <div className="p-7">
            <p className="inline-flex items-center gap-1.5 rounded bg-sand px-3 py-1 text-xs font-medium text-oxblood">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              Confirmed{sandbox ? " · sandbox" : ""}
            </p>
            <h1 className="mt-3 font-serif text-4xl tracking-tight">{b.hotelName}</h1>
            <p className="mt-1 text-ink/70">{dateRange(b.checkin, b.checkout)} · {nights} night{nights === 1 ? "" : "s"}</p>
            <dl className="mt-7 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <Item label="Booking reference"><span className="font-mono">{b.supplierBookingId}</span></Item>
              <Item label="Hotel confirmation">
                {hotelCode ? <span className="font-mono">{hotelCode}</span> : sandbox ? "Issued by the hotel on live bookings" : "Not yet issued by the hotel"}
              </Item>
              <Item label="Guests">{partyLabel(b.occupancies)}</Item>
              <Item label="Room">{b.roomName}{b.boardName ? ` · ${b.boardName}` : ""}</Item>
              <Item label="Paid">{money(price)}</Item>
              <Item label="Cancellation">{b.quotedCancellation}</Item>
            </dl>
            <details className="mt-8 text-xs text-ink/70">
              <summary className="cursor-pointer">Booking history</summary>
              <ol className="mt-2 space-y-1 font-mono">
                {b.history.map((h, i) => <li key={i}>{h.at} {h.from} → {h.to}{h.reason ? ` (${h.reason})` : ""}</li>)}
              </ol>
            </details>
          </div>
        </article>
      }
    />
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-mono text-[11px] uppercase tracking-[0.05em] text-ink/70">{label}</dt>
      <dd className="mt-1 text-ink">{children}</dd>
    </div>
  );
}
