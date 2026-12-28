# Car Drive Stay

Proof of concept: accommodation for driving trips, built on LiteAPI (Nuitee).
Milestone 1 is a live hotel search for Tuscany with a results page.

## Run locally

Requires Node 20.9+ (built with Node 22).

```bash
npm install
cp .env.example .env.local   # then add your LiteAPI sandbox key
npm run dev                  # http://localhost:3000
```

Get a sandbox key at https://dashboard.liteapi.travel/apikeys/ (sandbox keys start with `sand_`).

## Environment

| Variable | Required | Notes |
| --- | --- | --- |
| `LITEAPI_API_KEY` | yes | Server-side only. Never prefix with `NEXT_PUBLIC_`. |
| `LITEAPI_BASE_URL` | no | Defaults to `https://api.liteapi.travel/v3.0`. |
| `LITEAPI_GUEST_NATIONALITY` | no | ISO-2, sent with rate searches. Defaults to `GB`. |
| `LITEAPI_CURRENCY` | no | Defaults to `EUR`. |

## Scripts

- `npm run dev` / `npm run build` / `npm start`
- `npm test` – unit tests (Vitest) for search-input validation and supplier mapping
- `npm run typecheck` – generates Next route types, then `tsc --noEmit`
- `npm run lint`

## Layout

```
src/
  providers/liteapi/   all LiteAPI code: client (auth, timing, logs), raw types, mappers, hotel search
  domain/              the app's own normalised types and region config
  lib/                 pure helpers (search param parsing)
  components/          SearchForm, tour/ (split hotel list and map, hotel modal, review), planner/ (AI planner, map)
  app/                 / (home + search form), /search (hotels beside the map), /tour (review before checkout)
tests/                 Vitest unit tests
```

The UI only consumes `src/domain` types, never raw supplier payloads. Every LiteAPI call goes through
`liteFetch` in `src/providers/liteapi/client.ts`, which logs one JSON line per call (operation, status,
latency) and never logs the key or request bodies.

See `BUILD_LOG.md` for decisions, guesses and open questions.

## Booking flow (sandbox)

Search → choose a hotel → nights and room → add another hotel or finish → review the tour → lead guest → Nuitee payment form → confirmation.
Only sandbox keys are accepted for payment. Test card: `4242 4242 4242 4242`, any future expiry, any CVC.
Booking records are JSON files under `.data/bookings` (override with `BOOKING_STORE_DIR`).
On Vercel, set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (add Upstash for Redis from the
Vercel Marketplace) so bookings survive across serverless instances.

## Deploy (Vercel)

1. Import the repo at vercel.com/new (framework: Next.js, defaults are fine).
2. Add `LITEAPI_API_KEY` (sandbox key) as an environment variable.
3. Storage → Upstash for Redis → connect to the project, then redeploy.
