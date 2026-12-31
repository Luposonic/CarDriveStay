import { describe, expect, it } from "vitest";
import { addMonths, canPick, monthGrid } from "@/lib/calendar";

describe("date picker calendar", () => {
  it("lays months out Monday first and always shows some of the next month", () => {
    expect(monthGrid("2027-05")[0]).toBe("2027-04-26");
    for (let i = 0; i < 48; i++) {
      const m = addMonths("2027-01", i);
      const g = monthGrid(m);
      expect(new Date(g[0]).getUTCDay()).toBe(1);
      expect(g).toContain(`${m}-01`);
      expect(g.at(-1)! >= `${addMonths(m, 1)}-04`).toBe(true);
    }
  });
  it("only allows a finish after the start and within 30 nights", () => {
    const ok = (d: string) => canPick(d, "end", "2027-05-11", "2027-01-01");
    expect([ok("2027-05-10"), ok("2027-05-11"), ok("2027-05-12"), ok("2027-06-10"), ok("2027-06-11")]).toEqual([false, false, true, true, false]);
    expect(canPick("2026-12-31", "start", "2027-05-11", "2027-01-01")).toBe(false);
  });
});
