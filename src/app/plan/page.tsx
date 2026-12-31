import type { Metadata } from "next";
import { Planner } from "@/components/planner/Planner";
import { allTourHotels } from "@/domain/tour";
import { plannerConfigured } from "@/server/planner";
import { getHotelContent } from "@/providers/liteapi/content";

export const metadata: Metadata = { title: "Plan a tour · Car Drive Stay" };

/** Best photo per curated hotel: a hand-picked hero, else the outdoor-first LiteAPI photo. Cached for a day. */
async function loadPhotos(): Promise<Record<string, string>> {
  "use cache";
  const hotels = allTourHotels();
  const entries = await Promise.all(hotels.map(async (h) => {
    const url = h.heroPhoto ?? (await getHotelContent(h.id))?.photos[0]?.url;
    return [h.id, url] as const;
  }));
  return Object.fromEntries(entries.filter((e): e is readonly [string, string] => !!e[1]));
}

export default function PlanPage() {
  return <Planner hotels={allTourHotels()} photos={loadPhotos()} available={plannerConfigured()} />;
}
