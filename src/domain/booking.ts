/**
 * Internal booking lifecycle. These are Car Drive Stay states, not LiteAPI status values.
 * Every change goes through `transition`, which rejects illegal moves and records history.
 */
export const BOOKING_STATES = [
  "draft",
  "availability_checked",
  "prebooking",
  "prebooked",
  "payment_pending",
  "payment_failed",
  "booking_pending",
  "confirmed",
  "failed",
  "cancelled",
] as const;

export type BookingState = (typeof BOOKING_STATES)[number];

const ALLOWED: Record<BookingState, readonly BookingState[]> = {
  draft: ["availability_checked", "failed"],
  availability_checked: ["prebooking", "failed"],
  // prebook can fail (offer gone / price moved) and the user can pick another rate
  prebooking: ["prebooked", "availability_checked", "failed"],
  prebooked: ["payment_pending", "prebooking", "failed"],
  payment_pending: ["booking_pending", "payment_failed", "failed"],
  // a failed payment can be retried with a fresh prebook (new transactionId/secretKey)
  payment_failed: ["prebooking", "payment_pending", "failed"],
  // payment success is NOT confirmation: we wait for LiteAPI's book result
  booking_pending: ["confirmed", "failed", "booking_pending"],
  confirmed: ["cancelled"],
  failed: [],
  cancelled: [],
};

export const TERMINAL_STATES: readonly BookingState[] = ["confirmed", "failed", "cancelled"];

export interface StateTransition {
  from: BookingState;
  to: BookingState;
  at: string; // ISO timestamp
  reason?: string;
}

export interface Money {
  amount: number;
  currency: string;
}

export interface Occupancy {
  adults: number;
  children?: number[]; // ages
}

export interface Guest {
  occupancyNumber: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface Holder {
  firstName: string;
  lastName: string;
  email: string;
}

export interface Booking {
  id: string; // internal, never a supplier id
  state: BookingState;
  supplier: "liteapi";
  hotelId: string;
  hotelName?: string;
  checkin: string;
  checkout: string;
  occupancies: Occupancy[];
  offerId: string;
  roomName?: string;
  boardName?: string;
  /** Price and terms exactly as shown to the user before prebook */
  quotedPrice: Money;
  quotedCancellation?: string;
  /** Price returned by prebook; the one actually charged */
  prebookPrice?: Money;
  prebookId?: string;
  transactionId?: string;
  holder?: Holder;
  guests?: Guest[];
  clientReference: string; // idempotency key sent to /rates/book
  supplierBookingId?: string;
  hotelConfirmationCode?: string;
  supplierStatus?: string;
  confirmation?: unknown; // redacted copy of the book response
  lastError?: { code?: string | number; message: string };
  history: StateTransition[];
  createdAt: string;
  updatedAt: string;
}

export class IllegalTransitionError extends Error {
  constructor(public from: BookingState, public to: BookingState) {
    super(`Illegal booking transition ${from} -> ${to}`);
  }
}

export function canTransition(from: BookingState, to: BookingState): boolean {
  return ALLOWED[from].includes(to);
}

export function transition(
  booking: Booking,
  to: BookingState,
  reason?: string,
  now: Date = new Date(),
): Booking {
  if (!canTransition(booking.state, to)) throw new IllegalTransitionError(booking.state, to);
  const at = now.toISOString();
  return {
    ...booking,
    state: to,
    updatedAt: at,
    history: [...booking.history, { from: booking.state, to, at, reason }],
  };
}

export function isTerminal(state: BookingState): boolean {
  return TERMINAL_STATES.includes(state);
}

/** Percent change between quoted and prebook price; positive means it went up. */
export function priceChangePercent(quoted: Money, prebook: Money): number {
  if (quoted.currency !== prebook.currency || quoted.amount === 0) return NaN;
  return ((prebook.amount - quoted.amount) / quoted.amount) * 100;
}
