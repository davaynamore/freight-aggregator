// Real road distance and time for each leg. With a TomTom key the time includes
// traffic for the departure moment; without it, OSRM gives a free-flow time.
import { buildRoute } from '../routing.js';
import { legKey } from './route.js';
import { holidayUrl, wallClockHours } from './timing.js';

export function parseTomTom(body) {
  const sum = body?.routes?.[0]?.summary;
  if (!sum) throw new Error('TomTom: no route');
  return { km: sum.lengthInMeters / 1000, hours: sum.travelTimeInSeconds / 3600, delayH: (sum.trafficDelayInSeconds ?? 0) / 3600, traffic: true };
}

let queue = Promise.resolve(); // the public OSRM server is for light use: one at a time
const inTurn = (job) => {
  const result = queue.then(job);
  queue = result.catch(() => {});
  return result;
};

async function tomtomLeg(leg, key) {
  const query = new URLSearchParams({ key, traffic: 'true', travelMode: 'van' });
  if (leg.departH > wallClockHours()) query.set('departAt', new Date(leg.departH * 3600000).toISOString().slice(0, 19));
  const res = await fetch(`https://api.tomtom.com/routing/1/calculateRoute/${leg.from.lat},${leg.from.lon}:${leg.to.lat},${leg.to.lon}/json?${query}`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`TomTom HTTP ${res.status}`);
  return parseTomTom(await res.json());
}

/** @returns {Promise<{roads: Map, live: boolean}>} */
export async function fetchRoads(plan, key) {
  const roads = new Map();
  const legs = plan.legs.filter((l) => l.km > 1);
  if (key) {
    for (const leg of legs) {
      roads.set(legKey(leg.from, leg.to), await inTurn(() => tomtomLeg(leg, key)));
    }
  } else if (legs.length) {
    const points = [plan.legs[0].from, ...plan.legs.map((l) => l.to)];
    const route = await inTurn(() => buildRoute(points));
    plan.legs.forEach((leg, i) => roads.set(legKey(leg.from, leg.to), { km: route.legs[i].distanceKm, hours: route.legs[i].durationS / 3600 }));
  }
  return { roads, live: Boolean(key) };
}

/** Public holidays by country; null when any country could not be read. */
export async function fetchHolidays(countries, years) {
  try {
    const out = {};
    for (const cc of countries) {
      for (const year of years) {
        const res = await fetch(holidayUrl(cc, year), { signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error(String(res.status));
        const list = res.status === 204 ? [] : await res.json();
        (out[cc] ??= []).push(...list.filter((h) => h.global).map((h) => ({ date: h.date, name: h.localName })));
      }
    }
    return out;
  } catch {
    return null;
  }
}
