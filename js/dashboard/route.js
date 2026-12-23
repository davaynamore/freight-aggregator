// A trip is an ordered list of pickups and deliveries. Loads are added one by one
// into the cheapest position that keeps the van within its limits and its deadlines.
// The clock runs on Polish time; loading windows are read on the local clock.
import { roadKmEstimate } from '../geo.js';

const DEFAULT_WINDOW = { pickup: [8, 22], delivery: [6, 22] };
const REST_H = 11;
// hours ahead of Poland; countries not listed share its time
const TZ = { PT: -1, GB: -1, IE: -1, FI: 1, EE: 1, LV: 1, LT: 1, RO: 1, BG: 1, GR: 1, UA: 1, MD: 1, TR: 2 };
export const tzOffset = (cc) => TZ[cc] ?? 0;
const RUSH = [[7, 9], [15, 18]];
const hourOf = (date) => Date.parse(`${date}T00:00:00Z`) / 3600000;
export const legKey = (a, b) => `${a.lat},${a.lon}>${b.lat},${b.lon}`;

const isRush = (hour) => {
  const weekday = new Date(hour * 3600000).getUTCDay();
  const clock = ((hour % 24) + 24) % 24;
  return weekday > 0 && weekday < 6 && RUSH.some(([a, b]) => clock >= a && clock < b);
};

// Only weight and loading metres are known, so only they are checked: not width,
// height or whether pallets may be stacked. A load whose length the shipper did not
// state shares the van with nothing.
function fits(stops, s) {
  let kg = 0;
  let ldm = 0;
  let onBoard = 0;
  let unknown = 0;
  return stops.every((st) => {
    const sign = st.type === 'pickup' ? 1 : -1;
    kg += sign * st.offer.weightKg;
    ldm += sign * st.offer.ldm;
    onBoard += sign;
    if (st.offer.assumedLdm) unknown += sign;
    return kg <= s.payloadKg + 1e-9 && ldm <= s.maxLdm + 1e-9 && (onBoard < 2 || unknown === 0);
  });
}

/** True when two loads are in the van at the same time on some part of the way. */
export function carriesTogether({ stops }) {
  let onBoard = 0;
  return stops.some((st) => (onBoard += st.type === 'pickup' ? 1 : -1) > 1);
}

/** Runs the stops in the given order, late or not. `roads` replaces estimates with real legs. */
export function timeline(stops, s, base, roads) {
  const legs = [];
  const schedule = [];
  let at = base;
  let clock = null;
  let start = null;
  let sinceRest = 0;
  let driveH = 0;

  const travel = (to) => {
    const road = roads?.get(legKey(at, to));
    const km = road?.km ?? roadKmEstimate(at, to);
    let hours = Math.max(km / s.avgSpeedKmh, road?.hours ?? 0);
    if (!road?.traffic) hours *= 1 + s.bufferPct / 100; // live traffic data already has delays in it
    return { from: at, to, km, hours, traffic: Boolean(road?.traffic), delayH: road?.delayH ?? 0, ...(road?.path ? { path: road.path } : {}) };
  };
  const drive = (leg) => {
    const rests = Math.floor((sinceRest + leg.hours) / s.maxDriveH);
    sinceRest = (sinceRest + leg.hours) % s.maxDriveH;
    let needed = leg.hours + rests * REST_H;
    if (!leg.traffic && leg.km > 1 && (isRush(clock) || isRush(clock + needed))) needed += s.rushMin / 60;
    Object.assign(leg, { departH: clock, arriveH: clock + needed });
    legs.push(leg);
    driveH += leg.hours;
    at = leg.to;
    clock += needed;
  };

  for (const st of stops) {
    const [defFrom, defTo] = DEFAULT_WINDOW[st.type];
    const pickup = st.type === 'pickup';
    const tz = tzOffset(st.point.cc);
    const from = hourOf(st.date) + ((pickup ? st.offer.loadFrom : st.offer.unloadFrom) ?? defFrom) - tz;
    const deadline = hourOf(st.date) + ((pickup ? st.offer.loadTo : st.offer.unloadTo) ?? defTo) - tz;
    const leg = travel(st.point);
    if (clock === null) {
      // leave home early enough to keep the wanted margin at the first pickup
      clock = start = deadline - s.minSlackH - leg.hours - s.rushMin / 60;
    }
    drive(leg);
    schedule.push({ ...st, tz, arriveH: clock, deadlineH: deadline, slackH: deadline - clock });
    if (clock < from) {
      if (from - clock >= REST_H) sinceRest = 0;
      clock = from;
    }
    clock += s.stopH;
  }
  if (s.returnToBase) drive(travel(base));

  const nights = Math.max(0, Math.floor(clock / 24) - Math.floor(start / 24));
  return {
    stops, schedule, legs, start, driveH, nights, days: nights + 1,
    offers: [...new Set(stops.map((st) => st.offer))],
    km: legs.reduce((n, l) => n + l.km, 0),
    minSlackH: Math.min(...schedule.map((st) => st.slackH)),
  };
}

const stopsOf = (offer) => [
  { type: 'pickup', offer, point: offer.from, date: offer.loadDate },
  { type: 'delivery', offer, point: offer.to, date: offer.unloadDate },
];

/** @returns the longer trip, or null when the load does not fit or a deadline would be missed. */
export function addToTrip(trip, offer, s, base) {
  const [pickup, delivery] = stopsOf(offer);
  const old = trip?.stops ?? [];
  let best = null;
  for (let i = 0; i <= old.length; i++) {
    for (let j = i; j <= old.length; j++) {
      const stops = [...old.slice(0, i), pickup, ...old.slice(i, j), delivery, ...old.slice(j)];
      if (!fits(stops, s)) continue;
      const next = timeline(stops, s, base);
      if (next.minSlackH >= 0 && (!best || next.km < best.km)) best = next;
    }
  }
  return best && { ...best, offers: [...(trip?.offers ?? []), offer] };
}

export function planTrip(offers, s, base) {
  let trip = null;
  for (const offer of offers) {
    trip = addToTrip(trip, offer, s, base);
    if (!trip) return null;
  }
  return trip;
}
