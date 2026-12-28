import { describe, expect, it } from "vitest";
import { CURATED_HOTELS } from "@/domain/curated-hotels";
import { HOMEPAGE_HOTELS, HOTELS_WITH_PAGES, hotelBySlug, hotelHref } from "@/domain/hotel-pages";

describe("hotel landing pages", () => {
  it("covers every curated hotel, with unique slugs", () => {
    expect(HOTELS_WITH_PAGES.map((h) => h.name)).toEqual(CURATED_HOTELS.map((h) => h.name));
    expect(new Set(HOTELS_WITH_PAGES.map((h) => h.page.slug)).size).toBe(CURATED_HOTELS.length);
  });

  it("leads with the same photo as the rest of the site", () => {
    for (const h of HOTELS_WITH_PAGES) expect(h.heroPhoto, h.name).toBe(h.page.photos[0].url);
  });

  it("links any LiteAPI id, including duplicates, to one page and keeps the search", () => {
    expect(hotelHref("lp6747b", { adults: "2" })).toBe("/hotels/alpenroyal?adults=2");
    expect(hotelBySlug("alpenroyal")?.id).toBe("lp655b1a84");
    expect(hotelHref("unknown")).toBeUndefined();
  });

  it("has four homepage hotels", () => {
    expect(HOMEPAGE_HOTELS.filter(Boolean)).toHaveLength(4);
  });
});
