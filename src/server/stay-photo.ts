import "server-only";
import { findCurated } from "@/domain/curated-hotels";
import { getHotelContent } from "@/providers/liteapi/content";

/** Lead photo for a hotel: our curated hero first, else the best-ranked supplier photo. */
export async function stayPhoto(hotelId: string): Promise<string | undefined> {
  const hero = findCurated(hotelId)?.heroPhoto;
  if (hero) return hero;
  return (await getHotelContent(hotelId))?.photos[0]?.url;
}
