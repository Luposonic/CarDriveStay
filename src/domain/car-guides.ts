/**
 * Car-lover starting points for the homepage. Each one leads to hotels, not tickets: museum visits and
 * track days are not bookable here (Nuitee Experiences is not enabled on our account as of 31 Dec 2026).
 */
export type CarGuide = { label: string; region: string; prompt: string };

export const CAR_GUIDES: CarGuide[] = [
  { label: "Ferrari Museum", region: "emilia-romagna", prompt: "Three nights near Maranello for 2, one room, with time for the Ferrari museums in Maranello and Modena" },
  { label: "Pagani and Lamborghini", region: "emilia-romagna", prompt: "A long weekend in Motor Valley for 4 of us in 2 rooms, near the Pagani and Lamborghini museums" },
  { label: "Imola", region: "emilia-romagna", prompt: "Two nights near the Imola circuit for 2, then over the Apennines into Tuscany" },
  { label: "Monza", region: "lombardy", prompt: "Four nights for 2 around Monza and Lake Como, with the circuit and the Alfa Romeo museum" },
  { label: "Paul Ricard", region: "provence", prompt: "A week in the south of France for 2, starting near Circuit Paul Ricard and ending above Monaco" },
];
