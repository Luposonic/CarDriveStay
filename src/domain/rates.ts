import type { Money } from "./booking";

export interface RoomOffer {
  offerId: string;
  roomName: string;
  boardName?: string;
  total: Money;
  refundable: boolean;
  cancellationDeadlines: { from: string; penalty: Money }[];
  taxesAndFees: { included: boolean; description?: string; amount: Money }[];
  hotelRemarks: string[];
}

export function describeCancellation(o: RoomOffer): string {
  if (!o.refundable) return "Non-refundable";
  const d = o.cancellationDeadlines[0];
  if (!d) return "Refundable (supplier gave no deadline)";
  return `Free cancellation until ${d.from}, then ${d.penalty.amount} ${d.penalty.currency}`;
}
