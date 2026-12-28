import "server-only";
import { cacheLife } from "next/cache";
import { liteFetch, LiteApiError } from "./client";
import { phoneNumber, postalAddress } from "@/lib/format";
import { rankPhotos, type PhotoKind } from "@/domain/photos";

type LiteHotelDetail = {
  data?: {
    id: string;
    name?: string;
    main_photo?: string;
    parking?: string;
    address?: string;
    zip?: string;
    city?: string;
    phone?: string;
    hotelImages?: { url?: string; urlHd?: string; caption?: string; defaultImage?: boolean }[];
  };
};

export type HotelContent = {
  /** Best-first photos, at most 6. */
  photos: { url: string; caption?: string; kind: PhotoKind }[];
  hasOutdoorPhoto: boolean;
  /** LiteAPI's parking summary, e.g. "FREE" or "PAID". */
  parking?: string;
  address?: string;
  /** Many hotels have none on record. */
  phone?: string;
};

// LiteAPI returns 429 if we fan out too hard, so detail calls share a small queue.
const MAX_CONCURRENT = 3;
let active = 0;
const waiting: (() => void)[] = [];
async function limited<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENT) await new Promise<void>((r) => waiting.push(r));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

async function fetchDetail(hotelId: string, attempt = 0): Promise<LiteHotelDetail> {
  try {
    return await limited(() =>
      liteFetch<LiteHotelDetail>("/data/hotel", { operation: "data.hotel", query: { hotelId }, timeoutMs: 15_000 }),
    );
  } catch (e) {
    if (e instanceof LiteApiError && e.status === 429 && attempt < 4) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      return fetchDetail(hotelId, attempt + 1);
    }
    throw e;
  }
}

/** Hotel photos ranked for a driving audience (outdoor spaces first). Static content, cached for a day. */
export async function getHotelContent(hotelId: string): Promise<HotelContent | undefined> {
  "use cache";
  cacheLife("days");
  try {
    const res = await fetchDetail(hotelId);
    const images = (res.data?.hotelImages ?? [])
      .map((i) => ({ url: i.urlHd || i.url || "", caption: i.caption, isDefault: i.defaultImage }))
      .filter((i) => i.url);
    const ranked = rankPhotos(images).slice(0, 6).map(({ url, caption, kind }) => ({ url, caption, kind }));
    return { photos: ranked, hasOutdoorPhoto: ranked[0]?.kind === "outdoor", parking: res.data?.parking || undefined, address: postalAddress(res.data ?? {}), phone: phoneNumber(res.data?.phone) };
  } catch (e) {
    console.error("[content] hotel detail failed", hotelId, e instanceof Error ? e.message : e);
    return undefined;
  }
}
