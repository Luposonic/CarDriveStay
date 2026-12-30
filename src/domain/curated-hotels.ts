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
 * Parking notes come from the shortlist doc (16 Dec 2026) and, for hotels added on 31 Dec 2026, from the
 * Nuitee facility list plus booking sites and guides. None is verified with the hotel yet.
 * strong: a garage or secured parking, described consistently by several listings. medium: covered, garage or valet
 * parking with limits or conflicting detail. weak: only free or private onsite parking is recorded.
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
  // Tuscany and Umbria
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
    liteapiIds: ["lp62c21"],
    name: "Borgo dei Conti Resort",
    region: "tuscany",
    town: "Monte Petriolo, near Perugia",
    parking: { evidence: "weak", note: "Free onsite parking, EV charging" },
    drives: ["Autodromo dell'Umbria, Magione", "Lake Trasimeno loop"],
    heroPhoto: "https://static.cupid.travel/hotels/148170980.jpg",
  },
  {
    liteapiIds: ["lpd4b70"],
    name: "Monastero di Cortona",
    region: "tuscany",
    town: "Cortona",
    parking: { evidence: "medium", note: "Garage and carport on request, limited spaces, height limits; about €25 a day" },
    drives: ["Val d'Orcia", "Lake Trasimeno and Magione"],
    heroPhoto: "https://static.cupid.travel/hotels/348030061.jpg",
  },
  // Emilia-Romagna: Motor Valley
  {
    liteapiIds: ["lp6cdbd"],
    name: "Palazzo di Varignana",
    region: "emilia-romagna",
    town: "Castel San Pietro Terme",
    parking: { evidence: "medium", note: "Free self parking, coach-size bays, EV charging" },
    drives: ["Imola circuit", "Futa and Raticosa passes", "Maranello day trip"],
    heroPhoto: "https://static.cupid.travel/hotels/565948438.jpg",
  },
  {
    liteapiIds: ["lpe4a35"],
    name: "Opera02",
    region: "emilia-romagna",
    town: "Castelvetro di Modena",
    parking: { evidence: "weak", note: "Free onsite parking, EV charging" },
    drives: ["Ferrari Museum, Maranello", "Pagani, San Cesario sul Panaro", "Lamborghini museum, Sant'Agata Bolognese"],
    heroPhoto: "https://static.cupid.travel/hotels/518015004.jpg",
  },
  {
    liteapiIds: ["lpfe198"],
    name: "Rua Frati 48 in San Francesco",
    region: "emilia-romagna",
    town: "Modena",
    parking: { evidence: "medium", note: "Garage, private and valet parking listed, EV charging" },
    drives: ["Museo Enzo Ferrari, Modena", "Ferrari Museum, Maranello", "Pagani and Lamborghini"],
    heroPhoto: "https://static.cupid.travel/hotels/201105939.jpg",
  },
  {
    liteapiIds: ["lp49408"],
    name: "Villa Abbondanzi Resort",
    region: "emilia-romagna",
    town: "Faenza",
    parking: { evidence: "weak", note: "Free onsite self parking" },
    drives: ["Imola circuit", "Colla di Casaglia, SR302"],
    heroPhoto: "https://static.cupid.travel/hotels/293151657.jpg",
  },
  // Lombardy and Piedmont
  {
    liteapiIds: ["lp39fb4"],
    name: "L'Albereta",
    region: "lombardy",
    town: "Erbusco, Franciacorta",
    parking: { evidence: "strong", note: "Garage, free parking and valet, EV charging" },
    drives: ["Porsche Experience Center Franciacorta", "Brescia and the Mille Miglia museum", "Lake Iseo shore road"],
    heroPhoto: "https://static.cupid.travel/hotels/59203439.jpg",
  },
  {
    liteapiIds: ["lp1eba7"],
    name: "Hotel de la Ville",
    region: "lombardy",
    town: "Monza",
    parking: { evidence: "weak", note: "Free private onsite parking, EV charging" },
    drives: ["Autodromo Nazionale Monza", "Museo Alfa Romeo, Arese"],
    heroPhoto: "https://static.cupid.travel/hotels/211404157.jpg",
  },
  {
    liteapiIds: ["lp5587c"],
    name: "Mandarin Oriental, Lago di Como",
    region: "lombardy",
    town: "Blevio, Lake Como",
    parking: { evidence: "medium", note: "Free private parking, covered but limited; garage and valet listed, EV charging" },
    drives: ["SS583 Como to Bellagio", "Madonna del Ghisallo", "Autodromo Nazionale Monza"],
    heroPhoto: "https://static.cupid.travel/hotels/588126431.jpg",
  },
  {
    liteapiIds: ["lp4f476"],
    name: "Il Boscareto Resort",
    region: "lombardy",
    town: "Serralunga d'Alba, Piedmont",
    parking: { evidence: "medium", note: "Free covered parking, limited spaces; garage and valet listed, EV charging" },
    drives: ["Barolo villages loop", "Alta Langa", "Museo dell'Automobile, Turin"],
    heroPhoto: "https://static.cupid.travel/hotels/417191899.jpg",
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
  // Provence and the Riviera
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
  {
    liteapiIds: ["lp383e2"],
    name: "Thalazur Bandol Île Rousse",
    region: "provence",
    town: "Bandol",
    parking: { evidence: "medium", note: "Secured private valet parking, about €25 a day; garage listed" },
    drives: ["Circuit Paul Ricard", "Route des Crêtes"],
    heroPhoto: "https://static.cupid.travel/hotels/208612459.jpg",
  },
  {
    liteapiIds: ["lp340df"],
    name: "Terre Blanche",
    region: "provence",
    town: "Tourrettes, Var",
    parking: { evidence: "strong", note: "Free covered and secured self parking, EV charging" },
    drives: ["Route Napoléon", "Gorges du Verdon"],
    heroPhoto: "https://static.cupid.travel/hotels/ex_82d242e1_z.jpg",
  },
  {
    liteapiIds: ["lp374fb"],
    name: "Domaine du Mas de Pierre",
    region: "provence",
    town: "Saint-Paul-de-Vence",
    parking: { evidence: "strong", note: "Secured covered valet parking in an underground garage, about €20 to €25 a day" },
    drives: ["Col de Vence", "Gorges du Loup", "Monaco"],
    heroPhoto: "https://static.cupid.travel/hotels/310021770.jpg",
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

const byId = new Map(CURATED_HOTELS.flatMap((h) => h.liteapiIds.map((id) => [id, h] as const)));

export function findCurated(liteapiId: string): CuratedHotel | undefined {
  return byId.get(liteapiId);
}
