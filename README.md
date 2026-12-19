# Freight aggregator (vans up to 3.5 t, Europe)

Static web app: search freight, rank it by real profitability, plan the route
from the driver's current position to pickup and on to delivery.

**Status: prototype with no automatic load source.** The list holds only the loads
the driver adds by hand, until a provider is added in `js/providers/index.js`. No real freight exchange is
connected yet, and the app ships no sample loads (tests use their own fixture in
`tests/fixtures/sample-loads.js`).

## What it does

- The driver sets the current position (address search or browser geolocation).
- Filters: load weight, default and ceiling 1600 kg (3.5 t is the van's gross
  mass, the payload is what is left after the van itself), radius to pickup, origin/destination country,
  body type, minimum price. Sorting by EUR/km, distance to pickup, price, date.
- EUR/km counts the empty run to pickup, not only the loaded leg.
- Manual loads: the driver finds a load on an exchange and types it in (from, to,
  weight, price, tolls with the load, tolls on the way to pickup, vignettes and other fees). Addresses are geocoded, the load is
  kept in the browser (`localStorage`), nothing is read from any exchange.
- Costs: fuel consumption (l/100 km), fuel price and wear (EUR/km) are set once and
  remembered. For every load the app shows income, cost and profit, each in total and
  per driven km. Fuel and wear cover the whole distance driven, the empty run included.
  The run from the driver's position to the pickup is shown as its own line (km and cost,
  with the tolls entered for that leg); without a position it is not charged and the app says so.
  The list uses an approximate road distance (straight line x 1.25); selecting a load
  recomputes everything from the real route. The starting values (10 l/100 km,
  1.70 EUR/l, 0.10 EUR/km) are assumptions, not data.
- Selecting a load draws the route driver -> pickup -> delivery with distance and
  time per leg.

## Freight exchanges and prices

`services.html` compares 14 freight exchanges: published price, payment model,
whether vans up to 3.5 t are covered, and where each figure comes from
(official page, third-party review, or unverified estimate). The data lives in
`js/data/services.js`; add a row there and the page shows it. Prices were checked
on the date stored in `CHECKED_AT` and change often, so re-check before relying on them.

## Search on the exchanges

The panel "Искать на биржах" on the main page opens the search page of every exchange
that has one reachable without an account, and copies the selected load's route for
pasting. It does not import loads: no exchange offers a permitted way to read them
(`services.html`, column "Автосбор и API"). `docs/partner-outreach.md` holds drafts of
letters asking for an official channel; nothing in it has been sent.

## Run locally

```bash
npm start      # http://localhost:8080
npm test       # node:test, no dependencies
```

## Deploy to GitHub Pages

Settings -> Pages -> Deploy from a branch -> `main` / root. There is no build step.

## Architecture

| Part | File | Replace it by |
|---|---|---|
| Load sources | `js/providers/` | add a provider: `{ id, name, search(): Promise<Load[]> }` |
| Ranking and filters | `js/search.js` | pure functions, covered by tests |
| Geocoding | `js/geocode.js` | Photon today; keep the returned shape |
| Routing | `js/routing.js` | OSRM by default, OpenRouteService with a user key |
| UI text | `js/strings.js` | add a dictionary for another language |

## Known limits

- **Real loads need a backend.** Freight exchanges (Trans.eu, Timocom, Teleroute)
  have paid, contract-based APIs. GitHub Pages is static, so a key placed in this
  bundle would be readable by every visitor. A proxy service is the next step.
- The public OSRM server is a car profile and fair-use only; the route is an
  estimate for a van, with no tolls or fuel.
- The OpenRouteService key is stored in the visitor's own browser (`localStorage`).
- Leaflet is loaded from unpkg with a pinned version and an SRI hash.
