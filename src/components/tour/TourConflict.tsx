import Link from "next/link";
import { dateRange } from "@/components/Chat";
import { shortNames, tripSpan, type TourStay } from "@/domain/basket";

const button = "cursor-pointer rounded border border-line bg-white px-3.5 py-2.5 transition hover:border-ink";

/** The tour standing in the way of a new one, in a line, and the three things to do with it. */
export function TourConflict({ stays, failed, onSettle }: { stays: TourStay[]; failed: boolean; onSettle: (how: "save" | "delete") => void }) {
  const { checkin, checkout } = tripSpan(stays);
  return (
    <>
      <p className="eyebrow text-oxblood">Tour in progress</p>
      <p className="mt-1 leading-snug">{shortNames(stays)}</p>
      <p className="text-sm text-ink/70">{dateRange(checkin, checkout)}</p>
      {stays.some((s) => s.booked) && <p className="mt-1 text-sm text-ink/70">Booked hotels stay booked.</p>}
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <Link href="/tour" className="rounded border border-ink bg-ink px-3.5 py-2.5 text-white transition hover:border-oxblood hover:bg-oxblood">Return to it</Link>
        <button type="button" onClick={() => onSettle("save")} className={button}>Save for later</button>
        <button type="button" onClick={() => onSettle("delete")} className={button}>Delete</button>
      </div>
      {failed && <p role="alert" className="mt-2 text-sm text-oxblood">Your browser didn&apos;t let us save that, so nothing has changed.</p>}
    </>
  );
}
