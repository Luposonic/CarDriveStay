import { describe, it, expect } from "vitest";
import { transition, canTransition, IllegalTransitionError, isTerminal, type Booking } from "@/domain/booking";
import { classifyBookData } from "@/providers/liteapi/book-outcome";

function draft(): Booking {
  return {
    id: "b1", state: "draft", supplier: "liteapi", hotelId: "lp1", checkin: "2027-03-10", checkout: "2027-03-12",
    occupancies: [{ adults: 2 }], offerId: "o1", quotedPrice: { amount: 300, currency: "EUR" },
    clientReference: "ms-1", history: [], createdAt: "", updatedAt: "",
  };
}

describe("booking state machine", () => {
  it("walks the happy path and records history", () => {
    let b = draft();
    for (const s of ["availability_checked", "prebooking", "prebooked", "payment_pending", "booking_pending", "confirmed"] as const) {
      b = transition(b, s);
    }
    expect(b.state).toBe("confirmed");
    expect(b.history.map((h) => h.to)).toEqual(["availability_checked", "prebooking", "prebooked", "payment_pending", "booking_pending", "confirmed"]);
  });

  it("never lets payment jump straight to confirmed", () => {
    expect(canTransition("payment_pending", "confirmed")).toBe(false);
  });

  it("rejects skipping prebook", () => {
    expect(() => transition(transition(draft(), "availability_checked"), "payment_pending")).toThrow(IllegalTransitionError);
  });

  it("terminal states are final except confirmed -> cancelled", () => {
    expect(isTerminal("failed")).toBe(true);
    expect(canTransition("failed", "prebooking")).toBe(false);
    expect(canTransition("confirmed", "cancelled")).toBe(true);
    expect(canTransition("cancelled", "confirmed")).toBe(false);
  });

  it("allows a failed prebook to return to rate selection", () => {
    const b = transition(transition(draft(), "availability_checked"), "prebooking");
    expect(transition(b, "availability_checked").state).toBe("availability_checked");
  });
});

describe("payment failure", () => {
  it("a failed payment can re-prebook but never book", () => {
    let b = draft();
    for (const s of ["availability_checked", "prebooking", "prebooked", "payment_pending", "payment_failed"] as const) b = transition(b, s);
    expect(canTransition(b.state, "booking_pending")).toBe(false);
    expect(transition(b, "prebooking").state).toBe("prebooking");
  });
});

describe("classifyBookData", () => {
  it("CONFIRMED is confirmed", () => {
    expect(classifyBookData({ bookingId: "x", status: "CONFIRMED" }).kind).toBe("confirmed");
  });
  it("unknown or missing status stays pending", () => {
    expect(classifyBookData({ bookingId: "x", status: "PENDING" }).kind).toBe("pending");
    expect(classifyBookData(undefined).kind).toBe("pending");
  });
  it("FAILED is failed", () => {
    expect(classifyBookData({ bookingId: "x", status: "FAILED" }).kind).toBe("failed");
  });
});
