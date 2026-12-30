import { describe, expect, it } from "vitest";
import { CAR_GUIDES } from "@/domain/car-guides";
import { CURATED_HOTELS } from "@/domain/curated-hotels";
import { HOTEL_COORDS } from "@/domain/hotel-coords";
import { getRegion } from "@/domain/regions";

describe("curated data", () => {
  it("sends every homepage guide to a region with hotels", () => {
    for (const g of CAR_GUIDES) expect(CURATED_HOTELS.some((h) => h.region === g.region), g.label).toBe(true);
  });

  it("gives every hotel a known region and a place on the map", () => {
    for (const h of CURATED_HOTELS) {
      expect(getRegion(h.region), h.name).toBeDefined();
      expect(HOTEL_COORDS[h.liteapiIds[0]], h.name).toBeDefined();
    }
  });
});
