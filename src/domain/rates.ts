import type { Money } from "./booking";
import { money } from "@/lib/format";

export interface RoomOffer {
  offerId: string;
  roomName: string;
  boardName?: string;
  total: Money;
  refundable: boolean;
  /** `from` is LiteAPI's "YYYY-MM-DD HH:mm:ss" in `timezone` (sandbox sends "GMT"). */
  cancellationDeadlines: { from: string; timezone?: string; penalty: Money }[];
  taxesAndFees: { included: boolean; description?: string; amount: Money }[];
  hotelRemarks: string[];
}

export function describeCancellation(o: RoomOffer): string {
  if (!o.refundable) return "Non-refundable";
  const d = o.cancellationDeadlines[0];
  if (!d) return "Refundable (supplier gave no deadline)";
  return `Free cancellation until ${formatDeadline(d.from, d.timezone)}, then ${money(d.penalty)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2027-05-08 04:00:00" + "GMT" -> "8 May 2027, 04:00 GMT". Unparseable input is shown as given. */
export function formatDeadline(raw: string, timezone?: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(raw);
  if (!m) return raw;
  const [, y, mo, d, h, mi] = m;
  return `${Number(d)} ${MONTHS[Number(mo) - 1]} ${y}, ${h}:${mi}${timezone ? ` ${timezone}` : ""}`;
}
