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

## Profitability dashboard

`dashboard.html` shows trips (one load or several going the same way) with every cost.
The exchange hides prices, so none are invented: a trip shows the **lowest price that
loses nothing** and the rate that means per kilometre with a load. Once the driver types
in the customer's price, it shows the tax and what is left. Trips are picked by the
lowest rate they need.

Taxes follow the Polish rules of 2026 (`js/dashboard/tax.js`): a trip carries its share of
the year the driver expects, so health tiers, the tax-free amount and the 32% bracket
count, and the settings compare the three regimes. The figures come from accounting
sites, not from the acts, and VAT and reliefs are left out.

Loads share the van only when every one of them states its loading metres. Only weight
and length are checked: the exchange gives no width, height or pallet count.

```bash
node tools/update.mjs               # collect the exchange list, build, note the day
node tools/update.mjs --no-collect  # rebuild from the newest saved list
node tools/serve.mjs --lan          # open the dashboard from a tablet on the same network
```

Collecting needs Playwright (`npm i --no-save playwright`), Google Chrome and your own
exchange login. `stats/` is not committed: a published site asks for `dashboard.json`
once and keeps it in the browser, together with your prices, edits and trip journal.

### Safety check

| Hazard | Source | Read by |
|---|---|---|
| War, unrest | UK Foreign Office travel advice (country level) | build tool |
| Official weather warnings (flood, fire, ice) | MeteoAlarm | build tool |
| Ice, snow, wind, heavy rain, fire weather, up to 16 days | Open-Meteo (free for non-commercial use only) | browser |
| Active wildfires, floods, storms, earthquakes | GDACS | browser |

Not covered: road closures, strikes, border queues, events inside a country that has no
country-level warning. A source that fails makes the trip "not checked", never "safe".

### Deadlines and traffic

Load and unload hours from the exchange are deadlines. Road distance and time come
from OSRM (no traffic) plus a margin, rush-hour minutes and public holidays
(Nager.Date). With a TomTom key, typed into the page, time includes traffic.

### Return loads and filters

`stats/transeu/market/YYYY-MM-DD.json` holds the exchange list for all countries to
all countries (same filters: van, up to 0.9 t). The agent collects it with
`tools/collect-market.js`, which reads the data the Trans.eu page itself loads
(about 1.5 minutes for 6700 offers). The "Заявок там" column counts loads
that start within 100 km of the last delivery; the popup says how many lead towards home. Without that
file, or when it is incomplete, a region is "not checked", never "empty".
Filters above the table hide loads needing a fridge body, a tail lift or ADR (hidden
by default) and risky trips.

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
