/**
 * Map coordinates for curated hotels, keyed by primary LiteAPI id.
 * Taken from LiteAPI /data/hotel on 16 Dec 2026. Kept apart from curated-hotels.ts so the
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
};
