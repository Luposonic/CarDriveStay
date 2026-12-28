import type { Metadata } from "next";
import { TourBuilder, type Contact } from "@/components/tour/TourBuilder";
import { allTourHotels } from "@/domain/tour";
import { getHotelContent } from "@/providers/liteapi/content";

export const metadata: Metadata = { title: "Your tour · Car Drive Stay" };

/** Address and phone for each hotel, where the supplier has them. */
async function loadContacts(): Promise<Record<string, Contact>> {
  "use cache";
  return Object.fromEntries(await Promise.all(allTourHotels().map(async (h) => {
    const c = await getHotelContent(h.id);
    return [h.id, { address: c?.address, phone: c?.phone }] as const;
  })));
}

export default async function TourPage() {
  return <TourBuilder hotels={allTourHotels()} contacts={await loadContacts()} />;
}
