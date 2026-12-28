import "server-only";

/**
 * Thin, inspectable LiteAPI (Nuitee) HTTP client.
 * All supplier calls go through liteFetch so auth, timing and logging live in one place.
 * Docs: https://docs.liteapi.travel (redirects to docs.nuitee.com)
 */

const DEFAULT_BASE_URL = "https://api.liteapi.travel/v3.0";
/** Prebook, book and booking retrieval live on a separate host. */
const DEFAULT_BOOK_BASE_URL = "https://book.liteapi.travel/v3.0";

export class LiteApiError extends Error {
  constructor(
    message: string,
    public readonly operation: string,
    public readonly status?: number,
    public readonly detail?: unknown,
  ) {
    super(message);
    this.name = "LiteApiError";
  }

  /** LiteAPI's own error code from `{ error: { code } }`, when present. */
  get code(): number | string | undefined {
    const d = this.detail as { code?: number | string } | undefined;
    return d && typeof d === "object" ? d.code : undefined;
  }
}

export function liteApiConfig() {
  const apiKey = process.env.LITEAPI_API_KEY;
  if (!apiKey) {
    throw new LiteApiError(
      "LITEAPI_API_KEY is not set. Copy .env.example to .env.local and add your sandbox key.",
      "config",
    );
  }
  return {
    apiKey,
    baseUrl: process.env.LITEAPI_BASE_URL || DEFAULT_BASE_URL,
    bookBaseUrl: process.env.LITEAPI_BOOK_BASE_URL || DEFAULT_BOOK_BASE_URL,
    isSandbox: apiKey.startsWith("sand_") || apiKey.startsWith("sandbox_"),
    guestNationality: process.env.LITEAPI_GUEST_NATIONALITY || "GB",
    currency: process.env.LITEAPI_CURRENCY || "EUR",
  };
}

type LiteFetchOptions = {
  operation: string;
  /** "book" targets book.liteapi.travel (prebook, book, bookings). Default "api". */
  host?: "api" | "book";
  method?: "GET" | "POST";
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  /** Next.js data cache lifetime in seconds. Omit for no caching (live rates). */
  revalidate?: number;
  /** Network timeout in ms for our side of the call. */
  timeoutMs?: number;
};

const RATE_LIMIT_WAITS = [700, 1500];

/** Price lookups wait and try again when LiteAPI is rate limiting. Nothing else does: a booking must never be sent twice. */
export async function liteFetch<T>(path: string, opts: LiteFetchOptions): Promise<T> {
  for (const wait of path === "/hotels/rates" ? RATE_LIMIT_WAITS : []) {
    try {
      return await send<T>(path, opts);
    } catch (e) {
      if (!(e instanceof LiteApiError) || e.status !== 429) throw e;
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  return send<T>(path, opts);
}

async function send<T>(path: string, opts: LiteFetchOptions): Promise<T> {
  const { apiKey, baseUrl, bookBaseUrl } = liteApiConfig();
  const url = new URL((opts.host === "book" ? bookBaseUrl : baseUrl) + path);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }

  const started = Date.now();
  let status: number | undefined;
  try {
    const res = await fetch(url, {
      method: opts.method ?? "GET",
      headers: {
        "X-API-Key": apiKey,
        accept: "application/json",
        ...(opts.body ? { "content-type": "application/json" } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
      ...(opts.revalidate ? { next: { revalidate: opts.revalidate } } : { cache: "no-store" as const }),
    });
    status = res.status;
    const text = await res.text();
    const json = text ? safeJson(text) : undefined;

    if (!res.ok) {
      throw new LiteApiError(
        `LiteAPI ${opts.operation} failed with HTTP ${res.status}`,
        opts.operation,
        res.status,
        sanitiseError(json ?? text),
      );
    }
    return json as T;
  } catch (err) {
    if (err instanceof LiteApiError) throw err;
    throw new LiteApiError(
      `LiteAPI ${opts.operation} request error: ${(err as Error).message}`,
      opts.operation,
      status,
    );
  } finally {
    // Structured log line: operation, status, latency. Never log the key or request bodies.
    console.info(
      JSON.stringify({
        at: new Date().toISOString(),
        provider: "liteapi",
        operation: opts.operation,
        method: opts.method ?? "GET",
        path,
        status: status ?? "network_error",
        ms: Date.now() - started,
      }),
    );
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function sanitiseError(payload: unknown): unknown {
  // LiteAPI errors look like { error: { code, message } }. Keep only that.
  if (payload && typeof payload === "object" && "error" in payload) {
    const e = (payload as { error: { code?: unknown; message?: unknown } }).error;
    return { code: e?.code, message: e?.message };
  }
  return typeof payload === "string" ? payload.slice(0, 300) : undefined;
}
