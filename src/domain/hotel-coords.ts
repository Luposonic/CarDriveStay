/**
 * Map coordinates for curated hotels, keyed by primary LiteAPI id.
 * Taken from LiteAPI /data/hotel on 16 and 31 Dec 2026. Kept apart from curated-hotels.ts so the
 * hotel list can change without touching map data. A hotel missing here is left off the map.
 */
export const HOTEL_COORDS: Record<string, { lat: number; lng: number }> = {
  lp5380c: { lat: 43.351063, lng: 11.559935 }, // Castel Monastero
  lp65d66: { lat: 43.324846, lng: 11.083789 }, // Castello di Casole
  lp6cdbd: { lat: 44.401963, lng: 11.510196 }, // Palazzo di Varignana
  lp6556b87d: { lat: 46.675855, lng: 11.710299 }, // Forestis
  lp655b1a84: { lat: 46.559126, lng: 11.747003 }, // Alpenroyal
  lp320f4: { lat: 43.250384, lng: 5.783779 }, // Hôtel & Spa du Castellet
  lp464f1: { lat: 43.838791, lng: 6.217591 }, // La Bastide de Moustiers
  lp7653a: { lat: 43.884114, lng: 5.31985 }, // Coquillade Provence
  lp6571d462: { lat: 45.83925, lng: 6.2108 }, // Auberge du Père Bise
  lp62c21: { lat: 43.010512, lng: 12.225039 }, // Borgo dei Conti Resort
  lpd4b70: { lat: 43.276481, lng: 11.986993 }, // Monastero di Cortona
  lpe4a35: { lat: 44.497623, lng: 10.916875 }, // Opera02
  lpfe198: { lat: 44.643677, lng: 10.922582 }, // Rua Frati 48 in San Francesco
  lp49408: { lat: 44.293672, lng: 11.855895 }, // Villa Abbondanzi Resort
  lp39fb4: { lat: 45.607898, lng: 9.980607 }, // L'Albereta
  lp1eba7: { lat: 45.592824, lng: 9.271629 }, // Hotel de la Ville
  lp5587c: { lat: 45.848242, lng: 9.107661 }, // Mandarin Oriental, Lago di Como
  lp4f476: { lat: 44.594144, lng: 8.000391 }, // Il Boscareto Resort
  lp383e2: { lat: 43.133482, lng: 5.751462 }, // Thalazur Bandol Île Rousse
  lp340df: { lat: 43.593308, lng: 6.729883 }, // Terre Blanche
  lp374fb: { lat: 43.682262, lng: 7.124355 }, // Domaine du Mas de Pierre
};
