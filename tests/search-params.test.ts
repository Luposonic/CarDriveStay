import { describe, expect, it } from "vitest";
import { defaultDates, parseSearch, roomLimits, splitOccupancies } from "@/lib/search-params";

const today = new Date("2026-12-16T09:00:00Z");

describe("parseSearch", () => {
  it("defaults to two midweek nights in the next driving season", () => {
    expect(defaultDates(today)).toEqual({ checkin: "2027-05-11", checkout: "2027-05-13" });
    expect(defaultDates(new Date("2027-04-10T09:00:00Z"))).toEqual({ checkin: "2027-09-14", checkout: "2027-09-16" });
    expect(defaultDates(new Date("2027-08-20T09:00:00Z"))).toEqual({ checkin: "2028-05-09", checkout: "2028-05-11" });
    const r = parseSearch({}, today);
    expect(r.ok).toBe(true);
    expect(r.value).toMatchObject({ adults: 2, nights: 2 });
  });
  it("accepts valid input and counts nights", () => {
    const r = parseSearch({ checkin: "2027-05-01", checkout: "2027-05-04", adults: "3" }, today);
    expect(r).toEqual({
      ok: true,
      value: { checkin: "2027-05-01", checkout: "2027-05-04", adults: 3, rooms: 1, nights: 3, occupancies: [{ adults: 3 }] },
    });
  });
  it("splits the party across its rooms", () => {
    const r = parseSearch({ checkin: "2027-05-01", checkout: "2027-05-03", adults: "5", rooms: "2" }, today);
    expect(r.ok).toBe(true);
    expect(r.value.occupancies).toEqual([{ adults: 3 }, { adults: 2 }]);
  });
  it("splits adults evenly, larger rooms first", () => {
    expect(splitOccupancies(2, 1)).toEqual([{ adults: 2 }]);
    expect(splitOccupancies(6, 3)).toEqual([{ adults: 2 }, { adults: 2 }, { adults: 2 }]);
    expect(splitOccupancies(7, 3)).toEqual([{ adults: 3 }, { adults: 2 }, { adults: 2 }]);
  });
  it.each([
    [{ checkin: "2026-12-01", checkout: "2026-12-03" }, "past"],
    [{ checkin: "2027-05-04", checkout: "2027-05-04" }, "after check-in"],
    [{ checkin: "05/01/2027", checkout: "2027-05-04" }, "YYYY-MM-DD"],
    [{ checkin: "2027-05-01", checkout: "2027-05-03", adults: "0" }, "People"],
    [{ checkin: "2027-05-01", checkout: "2027-07-01" }, "30 nights"],
    [{ checkin: "2027-05-01", checkout: "2027-05-03", adults: "2", rooms: "3" }, "more rooms than people"],
    [{ checkin: "2027-05-01", checkout: "2027-05-03", adults: "2", rooms: "0" }, "Rooms"],
    [{ checkin: "2027-05-01", checkout: "2027-05-03", adults: "9", rooms: "2" }, "Add another room"],
  ])("rejects %o", (params, msg) => {
    const r = parseSearch(params, today);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });
  it("limits rooms to what the party can fill", () => {
    expect(roomLimits(2)).toEqual({ min: 1, max: 2 });
    expect(roomLimits(5)).toEqual({ min: 2, max: 5 });
    expect(roomLimits(16)).toEqual({ min: 4, max: 8 });
  });
  it("still reads the old cars parameter as rooms", () => {
    const r = parseSearch({ checkin: "2027-05-01", checkout: "2027-05-03", adults: "4", cars: "2" }, today);
    expect(r.value.rooms).toBe(2);
  });
});
