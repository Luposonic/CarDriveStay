import { describe, expect, it } from "vitest";
import { describeCancellation, formatDeadline, type RoomOffer } from "@/domain/rates";

const offer = (o: Partial<RoomOffer>): RoomOffer => ({
  offerId: "x", roomName: "Room", total: { amount: 100, currency: "EUR" }, refundable: true,
  cancellationDeadlines: [], taxesAndFees: [], hotelRemarks: [], ...o,
});

describe("cancellation wording (shapes from live sandbox, Dec 2026)", () => {
  it("formats LiteAPI cancelTime with its timezone", () => {
    expect(formatDeadline("2027-05-08 04:00:00", "GMT")).toBe("8 May 2027, 04:00 GMT");
  });
  it("shows unparseable times as given", () => {
    expect(formatDeadline("soon")).toBe("soon");
  });
  it("describes a refundable rate with a formatted penalty", () => {
    const o = offer({ cancellationDeadlines: [{ from: "2027-05-08 04:00:00", timezone: "GMT", penalty: { amount: 366.8, currency: "EUR" } }] });
    expect(describeCancellation(o)).toBe("Free cancellation until 8 May 2027, 04:00 GMT, then €366.80");
  });
  it("says non-refundable plainly", () => {
    expect(describeCancellation(offer({ refundable: false }))).toBe("Non-refundable");
  });
});
