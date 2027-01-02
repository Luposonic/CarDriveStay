import { describe, expect, it } from "vitest";
import { addStay, basketTotal, bookedPart, findClash, fitsTrip, nextCheckin, nextStop, searchHref, shortNames, stretchStay, tripSpan, tripStatus, tourDays, type TourStay } from "@/domain/basket";

const stay = (hotelId: string, checkin: string, checkout: string, p: Partial<TourStay> = {}): TourStay => ({
  hotelId, hotelName: hotelId, region: "tuscany", checkin, checkout, adults: 2, rooms: 1, offerId: `${hotelId}-offer`,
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

const trip = { checkin: "2027-05-10", checkout: "2027-05-15" };

describe("nextStop", () => {
  it("starts on the first day, one night by default", () => {
    expect(nextStop([], trip)).toEqual({ checkin: "2027-05-10", checkout: "2027-05-11" });
  });
  it("carries on from the last hotel, and stops when every night is covered", () => {
    expect(nextStop([a, b], trip)).toEqual({ checkin: "2027-05-13", checkout: "2027-05-14" });
    expect(nextStop([a, b, stay("c", "2027-05-13", "2027-05-15")], trip)).toBeUndefined();
  });
  it("fills a gap left in the middle without running into the next hotel", () => {
    const c = stay("c", "2027-05-12", "2027-05-15");
    expect(nextStop([a, c], trip, 3)).toEqual({ checkin: "2027-05-11", checkout: "2027-05-12" });
  });
});

describe("trips", () => {
  const whole = { ...trip, region: "tuscany", adults: 2, rooms: 1 };
  it("keeps a tour with a new search only for the same party and joining dates", () => {
    expect(fitsTrip([a], whole)).toBe(true);
    expect(fitsTrip([a], { ...whole, rooms: 2 })).toBe(false);
    expect(fitsTrip([a], { ...whole, checkin: "2027-06-01", checkout: "2027-06-03" })).toBe(false);
  });
  it("stretches to cover the hotels already chosen", () => {
    expect(tripSpan([a], { checkin: "2027-05-11", checkout: "2027-05-12" })).toEqual({ checkin: "2027-05-10", checkout: "2027-05-12" });
  });
  it("links to a hotel open on its own dates", () => {
    expect(searchHref(whole, b)).toContain("hotel=b&in=2027-05-11&out=2027-05-13");
  });
  it("swaps a room chosen from a duplicate supplier record of the same hotel", () => {
    const first = stay("lp655b1a84", "2027-05-10", "2027-05-11");
    expect(addStay([first], { ...first, hotelId: "lp6747b", checkout: "2027-05-12" }, today)).toHaveLength(1);
  });
});

describe("stretchStay", () => {
  it("runs a stay on to the end of the trip, or to the next hotel", () => {
    expect(stretchStay([a], a, trip)).toEqual({ checkin: "2027-05-10", checkout: "2027-05-15" });
    expect(stretchStay([a, stay("c", "2027-05-13", "2027-05-15")], a, trip)).toEqual({ checkin: "2027-05-10", checkout: "2027-05-13" });
  });
  it("has nothing to offer when the next night is taken or the trip is over", () => {
    expect(stretchStay([a, b], a, trip)).toBeUndefined();
    expect(stretchStay([a], a, { checkin: a.checkin, checkout: a.checkout })).toBeUndefined();
  });
});

describe("saved trips", () => {
  const whole = { ...trip, region: "tuscany", adults: 2, rooms: 1 };
  it("keeps only booked hotels when a tour is deleted, cut to their dates", () => {
    expect(bookedPart({ trip: whole, stays: [a, b] })).toBeUndefined();
    const booked = { ...b, booked: true };
    expect(bookedPart({ trip: whole, stays: [a, booked] })).toEqual({ trip: { ...whole, checkin: "2027-05-11", checkout: "2027-05-13" }, stays: [booked] });
  });
  it("names and labels a trip briefly", () => {
    expect([shortNames([a]), shortNames([a, b])]).toEqual(["a", "a + 1 more"]);
    const done = { ...a, booked: true };
    expect([[a, b], [done, b], [done]].map((s) => tripStatus(s, today))).toEqual(["open", "part-booked", "booked"]);
    expect(tripStatus([a], "2027-05-11")).toBe("past");
  });
});
