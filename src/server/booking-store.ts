import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Booking } from "@/domain/booking";

/**
 * File-backed booking store for the proof of concept (one JSON file per booking).
 * Swap for Postgres later; callers only use get/put.
 * Never stores card data or the payment SDK secretKey.
 */
const DIR = process.env.BOOKING_STORE_DIR ?? path.join(process.cwd(), ".data", "bookings");

function file(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Bad booking id");
  return path.join(DIR, `${id}.json`);
}

export async function getBooking(id: string): Promise<Booking | null> {
  try {
    return JSON.parse(await fs.readFile(file(id), "utf8")) as Booking;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

export async function putBooking(b: Booking): Promise<void> {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = `${file(b.id)}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(b, null, 2));
  await fs.rename(tmp, file(b.id));
}

// In-process lock so a double-submitted finalise can't call /rates/book twice.
const locks = new Map<string, Promise<unknown>>();
export async function withBookingLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(id) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(id, next.catch(() => undefined));
  return next;
}
