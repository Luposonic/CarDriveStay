/**
 * Editorial content for each hotel's landing page, keyed by primary LiteAPI id.
 *
 * Photos are the hotel's own, from LiteAPI, chosen by eye on 28 Dec 2026 (first one leads).
 * Keep parking copy within what curated-hotels.ts records: none of it is confirmed with the hotels.
 * Seasonal closures are the usual pattern, not live road status.
 */
import { CURATED_HOTELS, type CuratedHotel } from "./curated-hotels";

export type PagePhoto = { url: string; alt: string; position?: string };

export type HotelPage = {
  slug: string;
  /** Short place label, e.g. "Chianti, Tuscany". */
  area: string;
  /** One or two words on parking for image captions. */
  parkingTag: string;
  /** One sentence: why a driver would stay here. */
  lead: string;
  parkingTitle: string;
  roadsTitle: string;
  roadsSummary: string;
  stay: { title: string; body: string };
  roads: { name: string; note: string }[];
  photos: PagePhoto[];
};

const cupid = (id: string, alt: string, position?: string): PagePhoto => ({ url: `https://static.cupid.travel/hotels/${id}.jpg`, alt, position });

const PAGES: Record<string, HotelPage> = {
  lp5380c: {
    slug: "castel-monastero",
    area: "Chianti, Tuscany",
    parkingTag: "Valet",
    lead: "A walled Tuscan hamlet with the Chiantigiana on one side and the Crete Senesi on the other.",
    parkingTitle: "Valet or self-park",
    roadsTitle: "Between two classics",
    roadsSummary: "Vineyard bends to the north-west and open clay hills to the south, both within a morning's drive.",
    stay: { title: "A hamlet of its own", body: "Rooms sit around a brick piazza, with two restaurants, a spa and pools, so the cars can stay put once you arrive." },
    roads: [
      { name: "SR222 Chiantigiana", note: "The wine road between Florence and Siena, through Greve and Castellina in Chianti." },
      { name: "Crete Senesi loop", note: "Bare, rolling clay hills south-east of Siena, around Asciano." },
    ],
    photos: [
      cupid("ex_40b1ec82_z", "The brick piazza and tower at Castel Monastero"),
      cupid("ex_009e49df_z", "Castel Monastero among woodland from the air"),
      cupid("ex_4efed413_z", "A red scooter above the Chianti hills"),
      cupid("ex_6b2cf49f_z", "The pools below the hamlet"),
    ],
  },
  lp65d66: {
    slug: "castello-di-casole",
    area: "Val d'Elsa, Tuscany",
    parkingTag: "Valet",
    lead: "A hilltop castle at the end of a cypress-lined drive, on the way to Volterra.",
    parkingTitle: "Valet or self-park",
    roadsTitle: "The road to Volterra",
    roadsSummary: "The SR68 climbs to Volterra and runs on towards the coast. Quieter hills start to the south-west.",
    stay: { title: "A proper arrival", body: "A Belmond hotel with two restaurants, an outdoor pool, a spa and terraces facing the hills you just drove through." },
    roads: [
      { name: "Volterra and the SR68", note: "Up from Colle di Val d'Elsa to the walls of Volterra, then down towards Cecina and the sea." },
      { name: "Colline Metallifere", note: "Wooded, winding country south-west of the hotel, towards Massa Marittima." },
    ],
    photos: [
      cupid("323501035", "The cypress-lined drive up to Castello di Casole"),
      cupid("259742604", "Castello di Casole at dusk", "85% 50%"),
      cupid("538812725", "A terrace with red geraniums facing the hills"),
      cupid("157805873", "The castle and its grounds from the air"),
    ],
  },
  lp6cdbd: {
    slug: "palazzo-di-varignana",
    area: "Bologna hills, Emilia",
    parkingTag: "Large bays",
    lead: "A hillside resort in Motor Valley, close to Imola and the old Mille Miglia passes.",
    parkingTitle: "Room for trailers",
    roadsTitle: "Motor Valley on the doorstep",
    roadsSummary: "Imola is the next town along the Via Emilia, Maranello is a day trip, and the Futa climbs south from Bologna.",
    stay: { title: "Space for a group", body: "A large resort with seven outdoor pools, open May to September, and a 2,500 m² spa for anyone who would rather not drive." },
    roads: [
      { name: "Futa and Raticosa passes", note: "The SS65, the old Bologna to Florence road, used in many editions of the Mille Miglia." },
      { name: "Imola circuit", note: "The Autodromo Enzo e Dino Ferrari. Check the calendar before you go." },
      { name: "Maranello day trip", note: "Ferrari's home town and its museum, west beyond Bologna." },
    ],
    photos: [
      cupid("565948438", "The paved approach at Palazzo di Varignana"),
      cupid("168527805", "The palazzo and gardens from the air"),
      cupid("565948408", "The resort in the hills above the Via Emilia"),
      cupid("565948410", "Hillside rooms at Palazzo di Varignana"),
    ],
  },
  lp6556b87d: {
    slug: "forestis",
    area: "Brixen, Dolomites",
    parkingTag: "Garage",
    lead: "High on the Plose above Brixen, with a garage and a mountain road to reach it.",
    parkingTitle: "Garage and roofed spaces",
    roadsTitle: "The drive up counts",
    roadsSummary: "The Plose road climbs from Brixen to the hotel, and the Passo delle Erbe is close by.",
    stay: { title: "Peaks from the room", body: "Suites with balconies facing the Dolomites, a pool terrace and a spa. A quiet place to stop, better for couples than convoys." },
    roads: [
      { name: "Plose road", note: "The climb from Brixen to the hotel. Expect snow in winter." },
      { name: "Passo delle Erbe", note: "Narrow and dramatic, beneath the Peitlerkofel. Normally closed in winter, so check before you set off." },
    ],
    photos: [
      cupid("294328499", "The pool terrace at Forestis facing the Dolomites at dusk"),
      cupid("266264805", "The road past Forestis through the pines"),
      cupid("242740033", "A fire pit with the Dolomites behind"),
      cupid("266261366", "A suite terrace with mountain views"),
    ],
  },
  lp655b1a84: {
    slug: "alpenroyal",
    area: "Val Gardena, Dolomites",
    parkingTag: "Covered",
    lead: "Underground parking in Selva, with the Sella Ronda passes starting from the door.",
    parkingTitle: "Underground and covered",
    roadsTitle: "Four passes, one loop",
    roadsSummary: "Gardena, Campolongo, Pordoi and Sella make one circuit, and you can start it straight after breakfast.",
    stay: { title: "Made for early starts", body: "A family-style alpine hotel with three pools, saunas and a gourmet restaurant to come back to." },
    roads: [
      { name: "Sella Ronda", note: "The Gardena, Campolongo, Pordoi and Sella passes. Go early in summer, and check for bike-day closures in June and September." },
    ],
    photos: [
      cupid("48776831", "The red and timber front of Alpenroyal in summer", "70% 50%"),
      cupid("542403592", "A car charging in the garage at Alpenroyal"),
      cupid("190654315", "The gardens and pool with Val Gardena behind"),
      cupid("221661263", "The garden terrace below the forest"),
    ],
  },
  lp320f4: {
    slug: "hotel-du-castellet",
    area: "Le Castellet, Provence",
    parkingTag: "Secure",
    lead: "Next to Circuit Paul Ricard, with a secure car park and the coast road within reach.",
    parkingTitle: "Secure, with valet",
    roadsTitle: "Track and coast",
    roadsSummary: "The former French Grand Prix circuit is minutes away, and the cliffs above Cassis are an easy run.",
    stay: { title: "Calm after the circuit", body: "Colonnades, gardens and a long pool looking towards the sea, with a spa and Mediterranean cooking." },
    roads: [
      { name: "Circuit Paul Ricard", note: "About 1.5 km away. Event weekends change both the traffic and the room rates." },
      { name: "Route des Crêtes", note: "The clifftop road between Cassis and La Ciotat. It can close in high wind." },
    ],
    photos: [
      cupid("ex_11d0f151_z", "The white colonnade at Hôtel du Castellet"),
      cupid("ex_4cd843e8_z", "The garden terrace with palms"),
      cupid("ex_58e91b8a_z", "Pines and pool with the hills beyond"),
      cupid("ex_98611e31_z", "The long pool and lawns"),
    ],
  },
  lp464f1: {
    slug: "la-bastide-de-moustiers",
    area: "Verdon, Provence",
    parkingTag: "Free",
    lead: "A small country house below the cliffs of Moustiers, at the start of the Verdon rim roads.",
    parkingTitle: "Free, on site",
    roadsTitle: "The Verdon, both sides",
    roadsSummary: "Take one rim of the gorge out and the other one home, with Moustiers at the start and finish.",
    stay: { title: "Dinner worth arriving for", body: "Alain Ducasse's Provençal house, cooking from its own kitchen garden. Small, so book early for a group." },
    roads: [
      { name: "Gorges du Verdon rim roads", note: "The D952 follows the north side and the D71 Corniche Sublime the south." },
      { name: "Route des Crêtes, La Palud", note: "A one-way viewpoint loop off the D952. Its middle section closes from about late November to late March." },
    ],
    photos: [
      cupid("94321634", "La Bastide de Moustiers below the cliffs"),
      cupid("110632700", "An archway onto the shaded terrace"),
      cupid("95235324", "The stone front door framed by climbers"),
      cupid("25189563", "The village of Moustiers-Sainte-Marie under its cliffs"),
    ],
  },
  lp7653a: {
    slug: "coquillade-provence",
    area: "Luberon, Provence",
    parkingTag: "Private",
    lead: "A restored hamlet among Luberon vines, with Mont Ventoux on the horizon.",
    parkingTitle: "Private, on site",
    roadsTitle: "Ventoux country",
    roadsSummary: "The Giant of Provence and the Nesque gorge fit into one long, very good day.",
    stay: { title: "Easy to stay two nights", body: "Three restaurants, indoor and outdoor pools, a spa and EV charging listed on site." },
    roads: [
      { name: "Mont Ventoux", note: "Three roads up, from Bédoin, Malaucène and Sault. The summit road closes in winter." },
      { name: "Gorges de la Nesque", note: "The D942 cut into the cliff between Sault and Villes-sur-Auzon." },
    ],
    photos: [
      cupid("241829596", "Lavender in front of the stone buildings at Coquillade"),
      cupid("455238589", "A shaded loggia beside the pool"),
      cupid("455238437", "A vine-covered house on the estate"),
      cupid("455238766", "The restaurant terrace among the gardens"),
    ],
  },
  lp6571d462: {
    slug: "auberge-du-pere-bise",
    area: "Lake Annecy, French Alps",
    parkingTag: "Valet",
    lead: "On the water at Talloires, at the foot of the Col de la Forclaz.",
    parkingTitle: "Free valet, on site",
    roadsTitle: "A pass from the village",
    roadsSummary: "The Forclaz climbs straight out of Talloires, and the Aravis is the longer day out.",
    stay: { title: "Park up, sit by the lake", body: "Jean Sulpice's lakeside inn, with a gourmet restaurant, a bistro and a jetty for the end of the day." },
    roads: [
      { name: "Col de la Forclaz", note: "About 10 km up from Talloires to a viewpoint over the lake at 1,150 m." },
      { name: "Col des Aravis", note: "The pass above La Clusaz, with views to Mont Blanc on a clear day." },
    ],
    photos: [
      cupid("47930270", "Auberge du Père Bise from the water at Talloires"),
      cupid("104082167", "The auberge below snow-topped mountains"),
      cupid("100812578", "Lake Annecy and the Talloires bay from above"),
      cupid("100808006", "Loungers on the lake terrace"),
    ],
  },
};

export type FeaturedHotel = CuratedHotel & { id: string; page: HotelPage };

/** Every curated hotel that has a landing page, in list order. */
export const HOTELS_WITH_PAGES: FeaturedHotel[] = CURATED_HOTELS.flatMap((h) => {
  const id = h.liteapiIds[0];
  return PAGES[id] ? [{ ...h, id, page: PAGES[id] }] : [];
});

const bySlug = new Map(HOTELS_WITH_PAGES.map((h) => [h.page.slug, h]));
const byAnyId = new Map(HOTELS_WITH_PAGES.flatMap((h) => h.liteapiIds.map((id) => [id, h] as const)));

export const hotelBySlug = (slug: string): FeaturedHotel | undefined => bySlug.get(slug);
export const hotelPageFor = (liteapiId: string): FeaturedHotel | undefined => byAnyId.get(liteapiId);

/** Landing page link, keeping the visitor's dates and party if they have searched. */
export function hotelHref(liteapiId: string, query?: Record<string, string>): string | undefined {
  const h = byAnyId.get(liteapiId);
  if (!h) return undefined;
  return `/hotels/${h.page.slug}${query ? `?${new URLSearchParams(query)}` : ""}`;
}

/** One hotel per region for the homepage. */
export const HOMEPAGE_HOTELS: FeaturedHotel[] = ["lp65d66", "lp320f4", "lp6571d462", "lp655b1a84"].map((id) => byAnyId.get(id)!);
