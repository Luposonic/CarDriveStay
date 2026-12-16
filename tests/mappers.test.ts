import { describe, expect, it } from "vitest";
import { cheapestOffer, toHotelResults } from "@/providers/liteapi/mappers";

const roomTypes = [
  {
    offerId: "offer-a",
    name: "Double",
    rates: [{ name: "Double Room", boardName: "Room Only", retailRate: { total: [{ amount: 300, currency: "EUR" }] }, cancellationPolicies: { refundableTag: "RFN" } }],
  },
  {
    offerId: "offer-b",
    rates: [{ name: "Twin Room", retailRate: { total: [{ amount: 240, currency: "EUR" }] }, cancellationPolicies: { refundableTag: "NRFN" } }],
  },
];

describe("cheapestOffer", () => {
  it("picks the lowest total and derives per-night", () => {
    expect(cheapestOffer(roomTypes, 2)).toEqual({
      roomName: "Twin Room",
      boardName: undefined,
      total: { amount: 240, currency: "EUR" },
      perNight: { amount: 120, currency: "EUR" },
      refundable: false,
      supplierOfferId: "offer-b",
    });
  });
  it("sums one rate per room for multi-room offers", () => {
    const twoRooms = [{
      offerId: "offer-c",
      rates: [
        { name: "Double", retailRate: { total: [{ amount: 200, currency: "EUR" }] }, cancellationPolicies: { refundableTag: "RFN" } },
        { name: "Twin", retailRate: { total: [{ amount: 180, currency: "EUR" }] }, cancellationPolicies: { refundableTag: "RFN" } },
      ],
    }];
    expect(cheapestOffer(twoRooms, 2)).toMatchObject({ roomName: "Double + Twin", total: { amount: 380 }, refundable: true });
  });
  it("returns undefined with no priced rates", () => {
    expect(cheapestOffer([{ rates: [{}] }], 2)).toBeUndefined();
  });
});

describe("toHotelResults", () => {
  it("joins content to rates by id and sorts by price", () => {
    const out = toHotelResults(
      [
        { hotelId: "h1", roomTypes: [roomTypes[0]] },
        { hotelId: "h2", roomTypes: [roomTypes[1]] },
        { hotelId: "h3", roomTypes: [] },
      ],
      [{ id: "h1", name: "Villa Uno", main_photo: "https://x/1.jpg", latitude: 43.1, longitude: 11.2 }],
      2,
    );
    expect(out.map((h) => h.supplierHotelId)).toEqual(["h2", "h1", "h3"]);
    expect(out[1]).toMatchObject({ name: "Villa Uno", photoUrl: "https://x/1.jpg", location: { lat: 43.1, lng: 11.2 } });
    expect(out[0].name).toBe("Hotel h2");
    expect(out[2].cheapest).toBeUndefined();
  });
});
