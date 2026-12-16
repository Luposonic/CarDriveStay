export type Region = {
  slug: string;
  name: string;
  country: string;
  /** Text used to resolve a LiteAPI placeId via GET /data/places. */
  placeQuery: string;
  /**
   * Fallback if no place is found: a radius search.
   * GUESS: centre roughly between Florence and Siena, 80 km radius. Tune once we see results.
   */
  fallback: { latitude: number; longitude: number; radiusMeters: number };
};

export const REGIONS: Region[] = [
  {
    slug: "tuscany",
    name: "Tuscany",
    country: "IT",
    placeQuery: "Tuscany, Italy",
    fallback: { latitude: 43.45, longitude: 11.2, radiusMeters: 80_000 },
  },
];

export function getRegion(slug: string): Region | undefined {
  return REGIONS.find((r) => r.slug === slug);
}
