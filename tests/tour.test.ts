import { describe, expect, it } from "vitest";
import { appendStop, emptyTour, moveStop, removeStop, setNights, validateTour } from "@/domain/tour";

const today = new Date("2026-12-16T10:00:00Z");

describe("tour editing", () => {
  it("chains appended stops back to back", () => {
    let t = appendStop(emptyTour(), "lp5380c", today);
    t = appendStop(t, "lp6556b87d", today);
    expect(t.stops).toEqual([
      { hotelId: "lp5380c", checkin: "2027-05-11", checkout: "2027-05-13" },
      { hotelId: "lp6556b87d", checkin: "2027-05-13", checkout: "2027-05-15" },
    ]);
  });
  it("keeps dates continuous when nights change, stops move or are removed", () => {
    let t = appendStop(appendStop(appendStop(emptyTour(), "lp5380c", today), "lp65d66", today), "lp6556b87d", today);
    t = setNights(t, 0, 3);
    expect(t.stops.map((s) => s.checkin)).toEqual(["2027-05-11", "2027-05-14", "2027-05-16"]);
    t = moveStop(t, 2, 0);
    expect(t.stops.map((s) => [s.hotelId, s.checkin, s.checkout])).toEqual([
      ["lp6556b87d", "2027-05-11", "2027-05-13"], ["lp5380c", "2027-05-13", "2027-05-16"], ["lp65d66", "2027-05-16", "2027-05-18"],
    ]);
    t = removeStop(t, 0);
    expect(t.stops[0]).toEqual({ hotelId: "lp5380c", checkin: "2027-05-11", checkout: "2027-05-14" });
  });
});

describe("validateTour", () => {
  it("accepts curated ids, mapping duplicates to the primary id", () => {
    const v = validateTour({ adults: 4, rooms: 2, stops: [{ hotelId: "lp6747b", checkin: "2027-05-10", checkout: "2027-05-12" }] }, today);
    expect(v).toEqual({ ok: true, tour: { adults: 4, rooms: 2, stops: [{ hotelId: "lp655b1a84", checkin: "2027-05-10", checkout: "2027-05-12" }] } });
  });
  it("rejects invented hotels, overlaps and bad parties", () => {
    const v = validateTour({ adults: 1, rooms: 2, stops: [
      { hotelId: "made-up", checkin: "2027-05-10", checkout: "2027-05-12" },
      { hotelId: "lp5380c", checkin: "2027-05-10", checkout: "2027-05-12" },
      { hotelId: "lp65d66", checkin: "2027-05-11", checkout: "2027-05-13" },
    ] }, today);
    expect(v.ok).toBe(false);
    if (!v.ok) {
      expect(v.errors.join(" ")).toMatch(/not on the curated hotel list/);
      expect(v.errors.join(" ")).toMatch(/more rooms than people/);
      expect(v.errors.join(" ")).toMatch(/starts before stop 1 ends/);
    }
  });
});
