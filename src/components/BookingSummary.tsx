import { dateRange } from "@/components/Chat";
import { money } from "@/lib/format";

type Props = {
  hotelName?: string;
  photo?: string;
  checkin: string;
  checkout: string;
  occupancies: { adults: number }[];
  roomName?: string;
  boardName?: string;
  cancellation?: string;
  total: { amount: number; currency: string };
  totalLabel?: string;
};

export function nightsBetween(checkin: string, checkout: string) {
  return Math.round((Date.parse(checkout + "T00:00:00Z") - Date.parse(checkin + "T00:00:00Z")) / 86_400_000);
}

export function partyLabel(occupancies: { adults: number }[]) {
  const adults = occupancies.reduce((n, o) => n + o.adults, 0);
  const rooms = occupancies.length;
  return `${adults} adult${adults > 1 ? "s" : ""} · ${rooms === 1 ? "1 room" : `${rooms} rooms, one per car`}`;
}

/** Compact stay card for checkout and confirmation. Server-safe: no hooks. */
export function BookingSummary(p: Props) {
  const nights = nightsBetween(p.checkin, p.checkout);
  return (
    <div className="overflow-hidden rounded-[28px] border border-stone-200 bg-white shadow-[0_12px_40px_-20px_rgba(28,25,23,0.3)]">
      {p.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.photo} alt={p.hotelName ?? "Hotel"} className="aspect-[5/2] w-full object-cover" />
      )}
      <div className="p-5">
        <p className="font-serif text-xl leading-snug">{p.hotelName ?? "Your stay"}</p>
        <p className="mt-1 text-sm text-stone-500">
          {dateRange(p.checkin, p.checkout)} · {nights} night{nights === 1 ? "" : "s"}
        </p>
        <dl className="mt-4 space-y-1.5 text-sm">
          <Row label="Guests">{partyLabel(p.occupancies)}</Row>
          {p.roomName && <Row label="Room">{p.roomName}</Row>}
          {p.boardName && <Row label="Board">{p.boardName}</Row>}
          {p.cancellation && <Row label="Cancellation">{p.cancellation}</Row>}
        </dl>
        <div className="mt-4 flex items-baseline justify-between border-t border-stone-100 pt-4">
          <span className="text-sm text-stone-500">{p.totalLabel ?? "Total"}</span>
          <span className="text-2xl">{money(p.total)}</span>
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3">
      <dt className="text-stone-500">{label}</dt>
      <dd className="text-stone-800">{children}</dd>
    </div>
  );
}
