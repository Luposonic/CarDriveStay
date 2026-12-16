import { describe, expect, it } from "vitest";
import { defaultDates, parseSearch } from "@/lib/search-params";

const today = new Date("2026-12-16T09:00:00Z");

describe("parseSearch", () => {
  it("defaults to two nights, 30 days out", () => {
    expect(defaultDates(today)).toEqual({ checkin: "2027-01-15", checkout: "2027-01-17" });
    const r = parseSearch({}, today);
    expect(r.ok).toBe(true);
    expect(r.value).toMatchObject({ adults: 2, nights: 2 });
  });
  it("accepts valid input and counts nights", () => {
    const r = parseSearch({ checkin: "2027-05-01", checkout: "2027-05-04", adults: "3" }, today);
    expect(r).toEqual({ ok: true, value: { checkin: "2027-05-01", checkout: "2027-05-04", adults: 3, nights: 3 } });
  });
  it.each([
    [{ checkin: "2026-12-01", checkout: "2026-12-03" }, "past"],
    [{ checkin: "2027-05-04", checkout: "2027-05-04" }, "after check-in"],
    [{ checkin: "05/01/2027", checkout: "2027-05-04" }, "YYYY-MM-DD"],
    [{ checkin: "2027-05-01", checkout: "2027-05-03", adults: "0" }, "Adults"],
    [{ checkin: "2027-05-01", checkout: "2027-07-01" }, "30 nights"],
  ])("rejects %o", (params, msg) => {
    const r = parseSearch(params, today);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(msg);
  });
});
