// Usage: node tools/build-dashboard.mjs   (takes the newest snapshot in stats/transeu)
// Writes stats/transeu/dashboard.json, which dashboard.html reads.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseRow } from '../js/dashboard/parse.js';
import { tripResult } from '../js/dashboard/economics.js';
import { selectTrips } from '../js/dashboard/select.js';
import { DEFAULTS } from '../js/dashboard/settings.js';
import { planTrip } from '../js/dashboard/route.js';
import { routeCountries } from '../js/dashboard/safety.js';
import { fetchAdvisories, fetchWarnings } from '../js/dashboard/safety-sources.js';
import { indexPostal, findPlace } from '../js/dashboard/places.js';
import { fromApi } from '../js/dashboard/api-offer.js';
import { regionLoads } from '../js/dashboard/return.js';
import { roadKmEstimate } from '../js/geo.js';

const NEAR_BASE_KM = 200; // how far the van goes empty to pick a load up

const dir = fileURLToPath(new URL('../stats/transeu/', import.meta.url));
const BASE = { label: 'PL 50-001 Wrocław', cc: 'PL', lat: 51.1079, lon: 17.0385 };
const snapshot = readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().at(-1);
let data = JSON.parse(readFileSync(dir + snapshot, 'utf8'));
if (typeof data === 'string') data = JSON.parse(data);
const marketDir = dir + 'market/';
const marketFile = existsSync(marketDir) ? readdirSync(marketDir).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().at(-1) : null;
const day = (marketFile ?? snapshot).slice(0, 10);

// Customs and permits are not modelled, so loads outside the EU are left out.
// UA and MD stay, only to be shown with their travel warning: never recommended.
const OUTSIDE_EU = ['AD', 'CH', 'GB', 'GE', 'IS', 'NO', 'RS'];
const WARNED = ['MD', 'UA'];
const key = (o) => [o.from.label, o.to.label, o.weightKg, o.ldm, o.fridgeOnly, o.tailLift, o.adr].join('|');
// One cargo is often reposted with several dates: keep the earliest only.
function distinct(list) {
  const out = new Map();
  for (const o of list) {
    if (!o || o.loadDate < day || OUTSIDE_EU.includes(o.from.cc) || OUTSIDE_EU.includes(o.to.cc)) continue;
    const load = { ...o, ldm: o.ldm ?? 0.4, assumedLdm: o.ldm === null };
    if (load.weightKg > DEFAULTS.payloadKg || load.ldm > DEFAULTS.maxLdm) continue;
    if (!out.has(key(load)) || load.loadDate < out.get(key(load)).loadDate) out.set(key(load), load);
  }
  return [...out.values()];
}

let raw = marketFile ? JSON.parse(readFileSync(marketDir + marketFile, 'utf8')) : null;
if (typeof raw === 'string') raw = JSON.parse(raw);
const everywhere = raw ? distinct(raw.offers.map(fromApi)) : [];

let candidates;
let unlocated = 0;
if (raw) {
  // the exchange list has coordinates: no lookup needed
  candidates = everywhere.filter((o) => roadKmEstimate(o.from, BASE) <= NEAR_BASE_KM);
} else {
  const geoDir = fileURLToPath(new URL('../stats/geonames/', import.meta.url));
  const tables = {};
  const locate = ({ label, cc }) => {
    tables[cc] ??= existsSync(`${geoDir}${cc}.txt`) ? indexPostal(readFileSync(`${geoDir}${cc}.txt`, 'utf8')) : [];
    return findPlace(tables[cc], label);
  };
  candidates = distinct(data.rows.map(parseRow).filter((o) => o && o.pickupNearKm <= NEAR_BASE_KM)).flatMap((o) => {
    const [from, to] = [locate(o.from), locate(o.to)];
    if (!from || !to) { unlocated++; return []; }
    return [{ ...o, from: { ...o.from, ...from }, to: { ...o.to, ...to } }];
  });
}
// no prices: the exchange hides them
const offers = candidates.map((o, i) => ({ ...o, id: `o${i + 1}` }));
for (const o of offers) o.warned = WARNED.includes(o.from.cc) || WARNED.includes(o.to.cc);
// trips are picked for a plain van: no fridge body, no tail lift
const plain = (o) => !o.warned && !o.fridgeOnly && !o.tailLift && !o.adr;
const trips = selectTrips(offers.filter(plain), DEFAULTS, BASE);
const dangerous = offers
  .filter((o) => o.warned && !o.fridgeOnly && !o.tailLift && !o.adr && planTrip([o], DEFAULTS, BASE))
  .sort((a, b) => tripResult(planTrip([a], DEFAULTS, BASE), DEFAULTS).minRate - tripResult(planTrip([b], DEFAULTS, BASE), DEFAULTS).minRate)
  .slice(0, 2);
trips.push(...dangerous.map((o) => [o.id]));
// The whole exchange also tells where work exists.
let market;
if (raw) {
  const list = everywhere.filter((o) => !WARNED.includes(o.from.cc) && !WARNED.includes(o.to.cc));
  const short = (x) => Math.round(x * 1000) / 1000;
  market = {
    taken: raw.taken, excluded: [...OUTSIDE_EU, ...WARNED], total: raw.total, collected: raw.offers.length,
    points: list.map((o) => [o.from.label, o.to.label, o.loadDate, o.weightKg, short(o.from.lat), short(o.from.lon), short(o.to.lat), short(o.to.lon), `${o.fridgeOnly ? 'f' : ''}${o.tailLift ? 'l' : ''}${o.adr ? 'a' : ''}`]),
  };
  // loads home from the end of every picked trip, offered as additions to it
  const added = new Set();
  for (const ids of trips) {
    const trip = planTrip(ids.map((id) => offers.find((o) => o.id === id)), DEFAULTS, BASE);
    const last = trip.stops.findLast((st) => st.type === 'delivery');
    const { homeward } = regionLoads(last.point, market, BASE);
    const known = new Set(offers.map(key));
    homeward
      .map((p) => list[market.points.indexOf(p)])
      .filter((o) => !added.has(o) && !known.has(key(o)) && !o.fridgeOnly && !o.tailLift && !o.adr && o.loadDate >= last.date)
      .sort((a, b) => a.loadDate.localeCompare(b.loadDate))
      .slice(0, 8)
      .forEach((o) => {
        added.add(o);
        offers.push({ ...o, id: `r${added.size}`, warned: false, returnOnly: true });
      });
  }
}
const countries = [...new Set(offers.flatMap((o) => {
  const trip = planTrip([o], DEFAULTS, BASE);
  return trip ? routeCountries(trip) : [];
}))].sort();
const advisories = await fetchAdvisories(countries);
const { warnings, failed } = await fetchWarnings(countries);
const safety = { checkedAt: new Date().toISOString(), advisories, warnings, failed };
writeFileSync(dir + 'dashboard.json', JSON.stringify({ snapshot: day, base: BASE, offers, trips, safety, market }));
console.log(`market: ${market ? `${market.points.length} loads of ${market.collected}/${market.total} rows, return candidates ${offers.filter((o) => o.returnOnly).length}` : 'not collected'}`);
console.log(`safety: advisories=${Object.keys(advisories).length}/${countries.length} warnings=${warnings.length} countries=${countries.join(',')} unread=${failed.join(',') || '-'}`);
console.log(`${marketFile ?? snapshot}: candidates=${offers.filter((o) => !o.returnOnly).length} unlocated=${unlocated} trips=${trips.length} loads=${trips.map((t) => t.length).join(',')}`);
