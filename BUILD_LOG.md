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

## 2026-12-16 – Milestone 2: rates, prebook, sandbox payment, booking (proven in sandbox)

### What was built
- `src/domain/booking.ts`: explicit internal states (`draft` → `availability_checked` → `prebooking` →
  `prebooked` → `payment_pending` → `booking_pending` → `confirmed`, plus `payment_failed`, `failed`,
  `cancelled`). Every change goes through `transition()`, which rejects illegal moves and appends history.
  Payment can never jump straight to `confirmed`.
- `client.ts`: `host: "book"` option targets `https://book.liteapi.travel/v3.0` (`LITEAPI_BOOK_BASE_URL`).
- `rates.ts` `POST /hotels/rates` for one hotel → normalised `RoomOffer` (price, board, refundable,
  cancellation deadlines, taxes payable at hotel).
- `prebook.ts` `POST /rates/prebook { offerId, usePaymentSdk: true }` → `prebookId`, `transactionId`,
  `secretKey`, final price.
- `book.ts` `POST /rates/book { prebookId, clientReference, holder, guests, payment: { method: "TRANSACTION_ID" } }`,
  `GET /bookings/{id}` to reconcile. HTTP mapping per docs: 200 classify status, 409 pending (poll, never
  retry), 503 retryable, 410/400 failed, network error → pending.
- `src/server/booking-service.ts` orchestrates; `booking-store.ts` persists one JSON file per booking in
  `.data/bookings` (PoC only; swap for Postgres). Per-booking lock + `clientReference` idempotency key
  stop double bookings on double submit.
- Pages: `/stays/[hotelId]` live rooms and rates → `/booking/[id]` (prebook, lead guest, Nuitee payment
  SDK) → `/booking/[id]/return` (finalise + poll) → `/confirmation/[id]` (references, price, state history).
  Search result cards link to `/stays/...`.

### Safety
- Server refuses to prebook for payment unless `LITEAPI_API_KEY` is a sandbox key; SDK `publicKey` is
  always `"sandbox"`.
- `secretKey` is sent to the browser once and never stored or logged. `transactionId` and guest PII never
  leave the server; the stored confirmation payload has PII keys redacted.
- Rate is re-checked against a live rates response before a booking is created; the browser's price is
  never trusted. Price change at prebook is shown and must be accepted before payment.

### Verified live (sandbox key, 2026-12-16)
- Two end-to-end test bookings through the real UI in headless Chrome: rooms page → Select → lead guest →
  Nuitee payment form (Stripe test mode, card 4242) → `/rates/book` → confirmation page.
  LiteAPI booking IDs `cdT2PbHKP`, `lenh44b3I` and (after merging the live-search fixes) `SiMuV9FE1`, status `CONFIRMED`, hotel 25hours Hotel Florence
  Piazza San Paolino (`lp655756d4`), 2027-01-20 to 01-22, €235.87, hotel confirmation code `test`.
- State history of a real run: draft → availability_checked → prebooking → prebooked → payment_pending
  → booking_pending → confirmed, about 21 s end to end (book call 3.3 s, prebook 1.4 s).
- Prebook response fields match our types: `prebookId`, `price`, `currency`, `priceDifferencePercent`,
  `cancellationChanged`, `boardChanged`, `transactionId` (`tr_…`), `secretKey` (a Stripe PaymentIntent
  client secret), `paymentTypes`, `roomTypes`, `checkin`, `checkout`.

### Learned from the live API
- **offerIds are per search.** A fresh `/hotels/rates` call returns new offerIds for the same room, so
  "re-search and match the offerId" always fails. Prebook is now the supplier-side validation; its
  price, room and cancellation terms replace what the browser showed, and a price change is surfaced.
- The payment SDK loads `liteAPIPaymentStripe.js`; sandbox config resolves to provider `stripe-test`.
  Hosts needed: payment-wrapper.liteapi.travel, js.stripe.com, api.stripe.com, m.stripe.network,
  merchant-ui-api.stripe.com (r.stripe.com is telemetry only and can stay blocked).
- The SDK redirects to `returnUrl?payment_intent=…&payment_intent_client_secret=…&redirect_status=succeeded`.
  We read `redirect_status`, strip the query from the URL, and record `payment_failed` (no book call)
  for anything but `succeeded`.
- Sandbox room names in the book response differ from rates ("Test rate 1"); we keep the prebook name.

### Still open
- Declined-card and 3DS paths not exercised yet (Stripe test cards 4000 0000 0000 0002 / 3220).
- 409 / 503 / timeout paths are coded per docs but not provoked.
- Booking store is JSON files; move to Postgres before anything shared.

## 2026-12-28: Restyle to the Stitch design
- Palette cut to five colours (ink, oxblood, cream, sand, line) in `globals.css`; Playfair, Alata and Spline Sans Mono via next/font.
- New pages: `/hotels`, `/hotels/[slug]` (one per curated hotel, copy and photos in `src/domain/hotel-pages.ts`) and `/about`.
- `(site)` route group carries the footer; search, planner and checkout stay full-height without it.
- LiteAPI photos go through next/image (`static.cupid.travel`), with few sizes to stay inside Vercel's free quota.

## 2026-12-31 – 12 more hotels and car-lover prompts
- Curated list goes from 9 to 21, picked from the Nuitee feed around Maranello, Imola, Monza, Franciacorta,
  Magione and Paul Ricard. Regions are now Tuscany and Umbria, Emilia-Romagna, Lombardy and Piedmont,
  Dolomites, Provence and the Riviera, Lake Annecy.
- Parking evidence comes from the feed plus booking sites and guides, not from the hotels.
- Left out for no sandbox rates on five dates tested: Eden Reserve, Byblos Art Hotel, Airelles Gordes,
  Airelles Messardière. Cape of Senses only priced in February.
- Nuitee Experiences: `GET /v3.0/experiences/tours` returns 403, code 40301, "not enabled for this account".
  Catalogue contents are therefore unknown. Homepage guides (`src/domain/car-guides.ts`) lead to hotels only.
