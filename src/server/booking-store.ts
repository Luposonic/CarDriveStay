import "server-only";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Booking } from "@/domain/booking";

/**
 * Booking store for the proof of concept. Callers only use get/put.
 * Never stores card data or the payment SDK secretKey.
 *
 * Backends, picked at runtime:
 * - Redis over Upstash's REST API when its env vars are set (Vercel Marketplace adds them).
 *   Needed on Vercel: serverless instances don't share a disk, so files can't carry a
 *   booking from prebook through payment to confirmation.
 * - Otherwise one JSON file per booking. On Vercel only /tmp is writable, so it falls back there.
 */
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
const TTL_SECONDS = 60 * 60 * 24 * 30;

const DIR =
  process.env.BOOKING_STORE_DIR ??
  (process.env.VERCEL ? path.join(os.tmpdir(), "bookings") : path.join(process.cwd(), ".data", "bookings"));

function checkId(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Bad booking id");
}

function file(id: string) {
  checkId(id);
  return path.join(DIR, `${id}.json`);
}

async function redis(command: (string | number)[]): Promise<unknown> {
  const res = await fetch(REDIS_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const json = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || json.error) throw new Error(`Booking store error: ${json.error ?? res.status}`);
  return json.result;
}

export async function getBooking(id: string): Promise<Booking | null> {
  if (REDIS_URL && REDIS_TOKEN) {
    checkId(id);
    const raw = await redis(["GET", `booking:${id}`]);
    return typeof raw === "string" ? (JSON.parse(raw) as Booking) : null;
  }
  try {
    return JSON.parse(await fs.readFile(file(id), "utf8")) as Booking;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

export async function putBooking(b: Booking): Promise<void> {
  if (REDIS_URL && REDIS_TOKEN) {
    checkId(b.id);
    await redis(["SET", `booking:${b.id}`, JSON.stringify(b), "EX", TTL_SECONDS]);
    return;
  }
  await fs.mkdir(DIR, { recursive: true });
  const tmp = `${file(b.id)}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(b, null, 2));
  await fs.rename(tmp, file(b.id));
}

// In-process lock so a double-submitted finalise can't call /rates/book twice.
// Per instance only; good enough for a single-user demo.
const locks = new Map<string, Promise<unknown>>();
export async function withBookingLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(id) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(id, next.catch(() => undefined));
  return next;
}
