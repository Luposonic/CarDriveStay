/**
 * The hand-picked hotel list. Search only ever asks Nuitee (LiteAPI) for rates at these hotels.
 *
 * To add a hotel:
 * 1. Find its LiteAPI id at /curate (or GET /data/hotels?countryCode=IT&hotelName=...).
 * 2. Add an entry below with your own notes. `region` must match a slug in regions.ts.
 * 3. Optional: set heroPhoto to an https URL you have rights to use. Without it, the card uses
 *    the best outdoor photo from the hotel's LiteAPI images.
 * 4. Add its landing page copy and photos to hotel-pages.ts, and its coordinates to hotel-coords.ts.
 *
 * Parking notes come from the shortlist doc (16 Dec 2026). None is verified with the hotel yet.
 */

export type ParkingEvidence = "strong" | "medium" | "weak";

export type CuratedHotel = {
  /** LiteAPI hotel ids. The first is primary; extras are duplicate supplier records of the same hotel. */
  liteapiIds: string[];
  name: string;
  region: string;
  town: string;
  parking: { evidence: ParkingEvidence; note: string };
  drives: string[];
  heroPhoto?: string;
};

export const CURATED_HOTELS: CuratedHotel[] = [
  // Tuscany and Emilia-Romagna
  {
    liteapiIds: ["lp5380c"],
    name: "Castel Monastero",
    region: "tuscany",
    town: "Castelnuovo Berardenga",
    parking: { evidence: "medium", note: "Free uncovered self and valet parking, EV charging" },
    drives: ["SR222 Chiantigiana", "Crete Senesi loop"],
    heroPhoto: "https://static.cupid.travel/hotels/ex_40b1ec82_z.jpg",
  },
  {
    liteapiIds: ["lp65d66"],
    name: "Castello di Casole",
    region: "tuscany",
    town: "Casole d'Elsa",
    parking: { evidence: "medium", note: "Free self and valet parking" },
    drives: ["Volterra and the SR68", "Colline Metallifere"],
    heroPhoto: "https://static.cupid.travel/hotels/323501035.jpg",
  },
  {
    liteapiIds: ["lp6cdbd"],
    name: "Palazzo di Varignana",
    region: "tuscany",
    town: "Castel San Pietro Terme",
    parking: { evidence: "medium", note: "Free self parking, coach-size bays, EV charging" },
    drives: ["Imola circuit", "Futa and Raticosa passes", "Maranello day trip"],
    heroPhoto: "https://static.cupid.travel/hotels/565948438.jpg",
  },
  // Dolomites
  {
    liteapiIds: ["lp6556b87d"],
    name: "Forestis",
    region: "dolomites",
    town: "Plose, Brixen",
    parking: { evidence: "strong", note: "Garage plus open and roofed car park, EV charging" },
    drives: ["Plose road", "Passo delle Erbe"],
    heroPhoto: "https://static.cupid.travel/hotels/294328499.jpg",
  },
  {
    liteapiIds: ["lp655b1a84", "lp6747b"],
    name: "Alpenroyal",
    region: "dolomites",
    town: "Selva di Val Gardena",
    parking: { evidence: "strong", note: "Underground, roofed and open car park; free covered valet" },
    drives: ["Sella Ronda passes from the door"],
    heroPhoto: "https://static.cupid.travel/hotels/48776831.jpg",
  },
  // Aman Rosa Alpina (San Cassiano) is on the shortlist but has no LiteAPI record as of 16 Dec 2026.
  // Provence
  {
    liteapiIds: ["lp320f4"],
    name: "Hôtel & Spa du Castellet",
    region: "provence",
    town: "Le Castellet",
    parking: { evidence: "strong", note: "Secure car park, valet, EV charging" },
    drives: ["Circuit Paul Ricard (1.5 km)", "Route des Crêtes"],
    heroPhoto: "https://static.cupid.travel/hotels/ex_11d0f151_z.jpg",
  },
  {
    liteapiIds: ["lp464f1"],
    name: "La Bastide de Moustiers",
    region: "provence",
    town: "Moustiers-Sainte-Marie",
    parking: { evidence: "weak", note: "Free onsite self parking" },
    drives: ["Gorges du Verdon rim roads"],
    heroPhoto: "https://static.cupid.travel/hotels/94321634.jpg",
  },
  {
    liteapiIds: ["lp7653a"],
    name: "Coquillade Provence",
    region: "provence",
    town: "Gargas",
    parking: { evidence: "weak", note: "Private onsite parking" },
    drives: ["Mont Ventoux", "Gorges de la Nesque"],
    heroPhoto: "https://static.cupid.travel/hotels/241829596.jpg",
  },
  // French Alps
  {
    liteapiIds: ["lp6571d462"],
    name: "Auberge du Père Bise",
    region: "french-alps",
    town: "Talloires, Lake Annecy",
    parking: { evidence: "weak", note: "Free onsite valet parking" },
    drives: ["Col de la Forclaz", "Col des Aravis"],
    heroPhoto: "https://static.cupid.travel/hotels/47930270.jpg",
  },
];

export function curatedForRegion(region: string): CuratedHotel[] {
  return CURATED_HOTELS.filter((h) => h.region === region);
}

const byId = new Map(CURATED_HOTELS.flatMap((h) => h.liteapiIds.map((id) => [id, h] as const)));

export function findCurated(liteapiId: string): CuratedHotel | undefined {
  return byId.get(liteapiId);
}
