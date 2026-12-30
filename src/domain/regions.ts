/** Regions shown in the search box. Hotels in each come from curated-hotels.ts, not a geo search. */
export type Region = {
  slug: string;
  name: string;
  country: string;
};

export const REGIONS: Region[] = [
  { slug: "tuscany", name: "Tuscany and Umbria", country: "Italy" },
  { slug: "emilia-romagna", name: "Emilia-Romagna, Motor Valley", country: "Italy" },
  { slug: "lombardy", name: "Lombardy and Piedmont", country: "Italy" },
  { slug: "dolomites", name: "Dolomites", country: "Italy" },
  { slug: "provence", name: "Provence and the Riviera", country: "France" },
  { slug: "french-alps", name: "Lake Annecy", country: "France" },
];

export function getRegion(slug: string): Region | undefined {
  return REGIONS.find((r) => r.slug === slug);
}
