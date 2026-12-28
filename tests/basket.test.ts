import { describe, expect, it } from "vitest";
import { addStay, basketTotal, findClash, nextCheckin, tourDays, type TourStay } from "@/domain/basket";

const stay = (hotelId: string, checkin: string, checkout: string, p: Partial<TourStay> = {}): TourStay => ({
  hotelId, hotelName: hotelId, region: "tuscany", checkin, checkout, adults: 2, cars: 1, offerId: `${hotelId}-offer`,
  roomName: "Double", cancellation: "Non-refundable", total: { amount: 100, currency: "EUR" }, ...p,
});
const today = "2027-01-01";
const a = stay("a", "2027-05-10", "2027-05-11");
const b = stay("b", "2027-05-11", "2027-05-13");

describe("addStay", () => {
  it("keeps stays in date order whatever order they are chosen in", () => {
    expect(addStay([b], a, today).map((s) => s.hotelId)).toEqual(["a", "b"]);
  });
  it("swaps the room when the same hotel is chosen again for overlapping dates, dropping its old booking", () => {
    const out = addStay([{ ...a, bookingId: "x" }, b], { ...a, roomName: "Suite" }, today);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ roomName: "Suite" });
    expect(out[0].bookingId).toBeUndefined();
  });
  it("starts afresh after a fully booked tour, but keeps booked stays on one in progress", () => {
    const booked = { ...a, booked: true };
    expect(addStay([booked], b, today)).toEqual([b]);
    expect(addStay([booked, stay("c", "2027-05-13", "2027-05-14")], b, today)).toHaveLength(3);
  });
  it("drops unbooked stays that are now in the past", () => {
    expect(addStay([stay("old", "2026-12-01", "2026-12-02")], a, today)).toEqual([a]);
  });
});

describe("tour checks", () => {
  it("allows back-to-back stays and spots clashes", () => {
    expect(findClash([a, b])).toBeUndefined();
    expect(findClash([a, stay("c", "2027-05-10", "2027-05-12")])?.map((s) => s.hotelId)).toEqual(["a", "c"]);
  });
  it("continues from the last check-out and totals one currency only", () => {
    expect(nextCheckin([a, b])).toBe("2027-05-13");
    expect(basketTotal([a, b])).toEqual({ amount: 200, currency: "EUR" });
    expect(basketTotal([a, { ...b, total: { amount: 1, currency: "GBP" } }])).toBeUndefined();
  });
});

describe("tourDays", () => {
  const ids = (l: TourStay[]) => l.map((s) => s.hotelId).join();
  it("lists every day with what happens on it, gaps included", () => {
    const days = tourDays([a, b, stay("c", "2027-05-15", "2027-05-16")]);
    expect(days.map((d) => [d.date.slice(8), ids(d.leaving), ids(d.staying), ids(d.arriving)])).toEqual([
      ["10", "", "", "a"], ["11", "a", "", "b"], ["12", "", "b", ""], ["13", "b", "", ""], ["14", "", "", ""], ["15", "", "", "c"], ["16", "c", "", ""],
    ]);
  });
  it("shows both hotels when two start on the same day", () => {
    expect(ids(tourDays([a, stay("c", "2027-05-10", "2027-05-12")])[0].arriving)).toBe("a,c");
  });
});
