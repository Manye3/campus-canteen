# CampusBite

Check what a campus canteen delivery will cost before ordering. Pick a canteen, enter a cart amount and a delivery location, then get an itemised quote. You can also filter recent quotes by canteen.

[Try CampusBite](https://campus-canteen-three.vercel.app/) · [Live canteen API](https://campus-canteen-three.vercel.app/api/canteens) · [Burst Orders](dsa/burstOrders.js)

The live demo uses Express for validation, pricing and quote history. Select **Load example**, then **Get delivery quote**. A ₹120 cart at North Canteen, 1,100 m away at 22:30, should come to **₹188.50**. The example fills in the form without requesting your location.

## Optional tools

- **Cart tips** use the returned fees to show how much extra food fits the same total. Near ₹500, the tip subtracts the cost of extra food from the delivery and night fees waived. It never changes the quote.
- **Saved locations** lets you name the current coordinates, reuse them or delete them. Only the coordinates are sent when you request a quote.
- **Rate & compare** lets you score each shop from 1 to 5 for quality, taste and service. A category needs two rated shops before a leader appears. Overall compares fully rated shops with equal weight, and ties show every leader.

Location names, saved coordinates and personal scores stay in this browser's local storage. Anyone using the same browser profile can see them. Clear site data to remove them all.

## Run locally

Use Node.js 24 or newer and npm 11. From the repository root run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The API runs on [localhost:4000](http://localhost:4000/api/canteens). The defaults work without any environment files.

## How it works

- `frontend/` contains a Next.js page with React, TypeScript and Tailwind. The form accepts rupees. It converts the digits to integer paise before sending a request, so ₹1.15 stays exactly 115 paise.
- `backend/` contains an Express API. Zod checks the input, the server looks up the canteen and calculates the Haversine distance, then `calculatePrice` returns a breakdown or rejects the distance. The route saves successful quotes.
- `dsa/` contains a separate JavaScript function for finding the first customer to complete a burst of orders. It scans the sorted orders once, discarding orders that are at least one window old. Counts are kept separately for each customer.

### Pricing

Distance is rounded to the nearest metre before checking the 3 km limit. Orders below ₹150 pay the difference as a surcharge. The first 500 m cost ₹20, then each started 250 m adds ₹5. From 22:00 through 05:59 the night fee is 10% of delivery, rounded up to a paisa. At ₹500 or more both delivery and night fees are waived. The distance limit still applies.

### API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/canteens` | All three canteens and their coordinates |
| POST | `/api/quotes` | A saved quote with HTTP 201 |
| GET | `/api/quotes?canteen=lake-cafe` | Latest 20 quotes, newest first. Omit the query to include all canteens. |

All API amounts are in paise. For example, in a POSIX shell run

```sh
curl http://localhost:4000/api/quotes \
  -H 'Content-Type: application/json' \
  -d '{"canteenSlug":"north-canteen","cartValue":12000,"userLat":12.98149,"userLon":77.59460,"orderTime":"22:30"}'
```

The response includes a generated ID, the slug, cart value, distance in metres, surcharge, delivery fee, night fee and total. For this example the fees are 3000, 3500 and 350 paise, giving a total of 18850 paise.

Invalid fields and out-of-range locations return HTTP 400. Unknown canteens return 404. Errors have an `error` string.

## Checks

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Vitest covers distance steps, the range limit, both cart thresholds, night hours, the worked example, money conversion and burst ordering. Supertest checks the API, including rejected requests, history limits and filtering. To run just the algorithm tests use `npx vitest run dsa`.

## Configuration and hosting

For custom settings copy the relevant `.env.example` to `.env` in the same directory.

| File | Variable | Default | Purpose |
| --- | --- | --- | --- |
| `frontend/.env` | `NEXT_PUBLIC_API_URL` | `http://localhost:4000` in development, same origin in production | Optional public API origin without `/api`, set at build time |
| `backend/.env` | `CLIENT_ORIGIN` | `http://localhost:3000` | Allowed browser origin, without a trailing slash |
| `backend/.env` | `PORT` | `4000` | API port |

**Vercel** builds both workspaces from the repository root using `vercel.json`. The static Next.js export is served from `frontend/out`. The function in `api/[endpoint].js` sends all three routes to the same Express app. Keep `NEXT_PUBLIC_API_URL` unset for same-origin requests and set `CLIENT_ORIGIN` to the public site origin. Leave service auto-detection off so the frontend and API keep their shared paths.

**Local production build** — run `npm run build`, then `npm start` from the repository root. Express serves the exported page alongside the API at http://localhost:4000. Use HTTPS for browser location access outside localhost.

For separate hosting, set `NEXT_PUBLIC_API_URL` to the API origin before building the frontend. Set `CLIENT_ORIGIN` to the frontend origin on the API server.

The separate [GitHub Pages preview](https://manye3.github.io/campus-canteen/) uses `NEXT_PUBLIC_PREVIEW=true` and runs the same pricing logic in the browser. Its history resets on reload. Leave this flag unset for the full app.

## Limitations

Quote history is public and held in memory per server instance. It resets on restart and can differ between instances. Keeping 20 quotes per canteen bounds memory while preserving each filtered list. The server uses the submitted coordinates for distance and leaves them out of the saved quote. Delivery uses straight-line distance, and the time is interpreted as entered on the device.

For longer-term use, I would add persistent storage with a retention policy and request rate limits. I would also add browser tests to the repository for location permissions and failed requests.

## AI assistance

I chose a small app with a separate Express API and in-memory history. I used OpenAI Codex to review the requirements, implement the frontend, API and Burst Orders function, write tests and documentation, and resolve dependency issues. Codex ran the automated checks, published the repository, deployed the app and verified the live quote flow.
