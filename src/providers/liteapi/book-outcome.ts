import type { LiteBookData } from "./booking-types";

export type BookOutcome =
  | { kind: "confirmed"; data: LiteBookData }
  | { kind: "pending"; data?: LiteBookData; reason: string }
  | { kind: "failed"; code?: number | string; message: string; retryable: boolean };

export function classifyBookData(data: LiteBookData | undefined): BookOutcome {
  if (!data?.bookingId) return { kind: "pending", data, reason: "No bookingId in response" };
  const s = (data.status ?? "").toUpperCase();
  if (s === "CONFIRMED") return { kind: "confirmed", data };
  if (s === "FAILED" || s === "CANCELLED" || s === "CANCELED")
    return { kind: "failed", message: `Supplier status ${s}`, retryable: false };
  return { kind: "pending", data, reason: `Supplier status ${s || "unknown"}` };
}

