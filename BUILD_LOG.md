# Build log

## 2026-12-16 – Milestone 1: first Tuscany search

### What was built
- Next.js 16.5 (App Router, Cache Components on by default), React 19, TypeScript, Tailwind 4.
- Server-only LiteAPI client (`src/providers/liteapi/client.ts`): `X-API-Key` auth, per-call timeout,
  structured log line per call, sanitised errors (`{ code, message }` only).
- Region search (`src/providers/liteapi/hotels.ts`):
  1. `GET /data/places?textQuery=Tuscany, Italy` to resolve a Google `placeId`.
  2. `POST /hotels/rates` with that `placeId`, dates, one room, `maxRatesPerHotel: 1`,
     `includeHotelData: true`, `limit: 30`, `timeout: 10`.
  3. Join `hotels[]` (content) to `data[]` (rates) by hotel id, pick the cheapest rate, sort by price.
- `/` home with search form; `/search` results page with photo, address, stars, guest score, cheapest
  total, per-night price, board, refundable flag, LiteAPI hotel id. Clear messages for bad input,
  missing key, supplier errors and no availability.
- 10 unit tests (input validation, cheapest-rate selection, content/rate join).

### Verified
- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` all pass.
- Running app renders the home page and returns the "key not set" message on `/search` without a key.
- `api.liteapi.travel` reachable from the dev container (401 without a key).

### Not yet verified
- **No live call with a real sandbox key has been made yet.** Milestone 1 is not done until one has.
  When it has, record here: places result for "Tuscany, Italy", hotel count, latency, and one sample
  response shape. Then tighten `src/providers/liteapi/types.ts` to match.

### Guesses (marked in code)
- Region resolution via `/data/places` "Tuscany, Italy". If no place returns, falls back to an 80 km
  radius around 43.45, 11.20 (between Florence and Siena). Both untested.
- `guestNationality` defaults to `GB`, `currency` to `EUR`. Nationality affects price; confirm with Nuitee
  what a European motoring audience should send.
- Default dates: 30 days out, 2 nights, 2 adults.
- Per-night price is our own `total / nights`, not a supplier field.
- Raw response types come from the docs (docs.nuitee.com, Dec 2026), not a captured response.
- Photos use a plain `<img>` because supplier CDN hosts are not yet known for `next/image` allow-listing.

### Next
- Capture a real response, then property detail (`GET /data/hotel`), then rates per room, then prebook.
- Rates, prebook and booking work extends `src/providers/liteapi/` (rates.ts, prebook.ts, book.ts).

## 2026-12-16 – Renamed to Car Drive Stay
- Product and repo renamed from "Motoring Stays" (the brief's working name) to Car Drive Stay /
  `Luposonic/CarDriveStay`. Visible brand, README and package name updated.
