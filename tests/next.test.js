import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_COSTS } from '../js/costs.js';
import { DEFAULTS } from '../js/dashboard/settings.js';
import { offerKey, packTrips, restoreTrips } from '../js/dashboard/state.js';
import { loadData, saveData } from '../js/dashboard/data-store.js';
import { actualResult, journalEntry } from '../js/dashboard/journal.js';
import { paymentSummary } from '../js/dashboard/customer.js';
import { planTrip, tzOffset } from '../js/dashboard/route.js';
import { routeSamples } from '../js/dashboard/safety.js';
import { fromApi } from '../js/dashboard/api-offer.js';
import { addHistory } from '../js/dashboard/history.js';
import { allowedPath } from '../tools/serve.mjs';
import { tripResult } from '../js/dashboard/economics.js';
import { taxEur } from '../js/dashboard/tax.js';
import { selectTrips } from '../js/dashboard/select.js';

const P = (lat, lon, cc = 'PL') => ({ lat, lon, cc, label: `${cc} ${lat}` });
const offer = (id, over = {}) => ({
  id, from: P(51.1, 17), to: P(52.4, 16.9), loadDate: '2026-12-28', unloadDate: '2026-12-29',
  weightKg: 300, ldm: 0.4, priceEur: 200, ...over,
});
const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
};

test('edited trips survive a rebuild that renumbers the offers', () => {
  const a = offer('o1');
  const b = offer('o2', { to: P(53, 18) });
  const saved = packTrips([{ key: 'k', ids: ['o1'], removed: ['o2'], fees: { tollsEur: 5 }, edited: true }], [a, b], {});
  const renumbered = [{ ...b, id: 'o7' }, { ...a, id: 'o9' }];
  const [trip] = restoreTrips([{ key: 'k', ids: ['o9', 'o7'] }], saved, renumbered);
  assert.deepEqual([trip.ids, trip.removed, trip.fees], [['o9'], ['o7'], { tollsEur: 5 }]);
});

test('a saved edit is ignored when one of its loads has left the exchange', () => {
  const a = offer('o1');
  const saved = { k: { ids: [offerKey(a), 'gone'], removed: [], fees: {} } };
  const [trip] = restoreTrips([{ key: 'k', ids: ['o1'] }], saved, [a]);
  assert.deepEqual([trip.ids, trip.removed], [['o1'], []]);
});

test('the dashboard data comes from the server, else from the copy kept in the browser', async () => {
  const storage = memory();
  const json = { snapshot: 'x', offers: [], trips: [], base: {} };
  assert.deepEqual(await loadData(async () => ({ ok: true, json: async () => json }), storage), { data: json, from: 'server' });
  const offline = async () => { throw new Error('offline'); };
  assert.deepEqual(await loadData(offline, storage), { data: json, from: 'browser' });
  assert.equal(await loadData(offline, memory()), null);
  assert.equal(saveData({ setItem: () => { throw new Error('quota'); } }, json), false);
});

test('journal: the real result replaces the invented price and the estimated fuel', () => {
  const entry = journalEntry({
    label: 'A → B', takenAt: '2026-12-23T10:00:00Z', payDays: 45,
    plan: { km: 1000 },
    result: { revenueEur: 900, costEur: 400, taxEur: 76.5, netEur: 423.5, lines: [{ key: 'fuel', eur: 108.75 }, { key: 'meals', eur: 0 }] },
  });
  assert.equal(actualResult(entry, DEFAULTS), null);
  const real = actualResult({ ...entry, actual: { revenueEur: 600, fuelL: 90, km: 1100, extraEur: 20 } }, { ...DEFAULTS, taxMode: 'ryczalt', ryczaltPct: 8.5, fuelPriceEur: 1.5 });
  assert.equal(Math.round(real.costEur * 100) / 100, 446.25); // 400 - 108.75 + 90*1.5 + 20
  const tax = taxEur({ revenue: 600, deductible: 446.25 }, { ...DEFAULTS, taxMode: 'ryczalt' }).total;
  assert.ok(Math.abs(real.netEur - (600 - 446.25 - tax)) < 0.001);
  assert.ok(Math.abs(real.diffEur - (real.netEur - 423.5)) < 0.001);
  assert.equal(Math.round(real.consumption * 10) / 10, 8.2);
});

test('a trip is as slow to pay as its slowest customer', () => {
  assert.deepEqual(paymentSummary([{ payDays: 30, rating: 5 }, { payDays: 60, rating: 4.9 }]), { days: 60, rating: 4.9, level: 'caution' });
  assert.equal(paymentSummary([{ payDays: 30, rating: 4.2 }]).level, 'caution');
  assert.equal(paymentSummary([{ payDays: 30, rating: 5 }]).level, 'ok');
  assert.deepEqual(paymentSummary([{ payDays: 30, rating: 5 }, {}]), { days: null, rating: null, level: 'unknown' });
});

test('payment term and rating are read from the exchange offer', () => {
  const spot = (type) => ({ address: { locality: 'X', country: '47_poland' }, at: { latitude: 51, longitude: 17 }, operations: [{ type, from: '2026-12-29T07:00', to: '2026-12-29T14:00' }] });
  const o = fromApi({ tonnes: 0.5, ldm: null, bodies: [], other: [], payDays: 45, rating: 4.9, spots: [spot('loading'), spot('unloading')] });
  assert.deepEqual([o.payDays, o.rating], [45, 4.9]);
});

test('a deadline abroad is kept on the local clock', () => {
  assert.deepEqual(['PL', 'DE', 'PT', 'RO', 'TR'].map(tzOffset), [0, 0, -1, 1, 2]);
  const s = { ...DEFAULTS, returnToBase: false };
  const at = (cc) => planTrip([offer('o1', { to: P(52.4, 16.9, cc), unloadTo: 12 })], s, P(51.1, 17)).schedule[1];
  assert.equal(at('PL').deadlineH - at('RO').deadlineH, 1);
  assert.equal(at('RO').tz, 1);
});

test('weather is sampled along the road when its shape is known', () => {
  const from = P(50, 10);
  const to = P(50, 14);
  const leg = { from, to, km: 300, departH: 0, arriveH: 5 };
  assert.ok(routeSamples({ legs: [leg] }).every((p) => p.lat === 50));
  const bent = routeSamples({ legs: [{ ...leg, path: [[50, 10], [52, 12], [50, 14]] }] });
  assert.equal(Math.max(...bent.map((p) => p.lat)), 52);
  assert.deepEqual([bent[0].lon, bent.at(-1).lon], [10, 14]);
});

test('daily history keeps one line per day', () => {
  const day = { date: '2026-12-23', total: 10, collected: 10, suitable: 4, nearBase: 2, trips: 1 };
  const once = addHistory('', day);
  assert.equal(once, 'date,total,collected,suitable,near_base,trips\n2026-12-23,10,10,4,2,1\n');
  const twice = addHistory(addHistory(once, { ...day, date: '2026-12-24' }), { ...day, suitable: 5 });
  assert.equal(twice.split('\n').length, 4);
  assert.match(twice, /2026-12-23,10,10,5,2,1\n2026-12-24/);
});

test('the server gives out the app and its data, nothing else from the folder', () => {
  assert.equal(allowedPath('/'), 'index.html');
  assert.equal(allowedPath('/js/dashboard/view.js'), 'js/dashboard/view.js');
  assert.equal(allowedPath('/evidence.html?back=1'), 'evidence.html');
  assert.equal(allowedPath('/stats/transeu/dashboard.json'), 'stats/transeu/dashboard.json');
  for (const bad of ['/.git/config', '/stats/transeu/market/2026-12-23.json', '/js/../.git/config', '/js/%2e%2e/.gitignore', '/tools/serve.mjs', '/js/%00.js']) {
    assert.equal(allowedPath(bad), null, bad);
  }
});

test('both pages start from the same running costs', () => {
  assert.deepEqual(DEFAULT_COSTS, { consumptionL100: DEFAULTS.consumptionL100, fuelPriceEur: DEFAULTS.fuelPriceEur, wearEurPerKm: DEFAULTS.wearEurPerKm });
});

test('without a price the trip shows the lowest price that loses nothing', () => {
  const trip = planTrip([offer('o1', { priceEur: null })], DEFAULTS, P(51.1, 17));
  for (const taxMode of ['ryczalt', 'liniowy', 'skala', 'none']) {
    const s = { ...DEFAULTS, taxMode };
    const unpriced = tripResult(trip, s);
    assert.deepEqual([unpriced.revenueEur, unpriced.netEur, unpriced.netPerDay, unpriced.taxEur], [null, null, null, null]);
    assert.ok(unpriced.breakEvenEur >= unpriced.costEur && unpriced.minRate > 0);
    const paid = tripResult({ ...trip, offers: [{ ...trip.offers[0], priceEur: unpriced.breakEvenEur }] }, s);
    assert.ok(Math.abs(paid.netEur) < 0.01, `${taxMode}: ${paid.netEur}`);
  }
});

test('one unpriced load leaves the income of the whole trip unknown', () => {
  const trip = planTrip([offer('o1'), offer('o2', { priceEur: null })], DEFAULTS, P(51.1, 17));
  assert.equal(tripResult(trip, DEFAULTS).revenueEur, null);
});

test('trips are picked by the lowest rate they need per paid kilometre', () => {
  const near = offer('near', { priceEur: null, to: P(51.3, 17) });
  const long = offer('long', { priceEur: null, to: P(53.5, 17), weightKg: 900 });
  const picked = selectTrips([near, long], { ...DEFAULTS, returnToBase: false }, P(51.1, 17), { maxLoads: 1 });
  assert.deepEqual(picked, [['long'], ['near']]);
});

test('journal: a trip taken without a price has nothing to differ from', () => {
  const trip = planTrip([offer('o1', { priceEur: null })], DEFAULTS, P(51.1, 17));
  const entry = journalEntry({ label: 'A → B', takenAt: 'now', payDays: null, plan: trip, result: tripResult(trip, DEFAULTS) });
  const real = actualResult({ ...entry, actual: { revenueEur: 500 } }, DEFAULTS);
  assert.equal(entry.estimate.netEur, null);
  assert.equal(real.diffEur, null);
  assert.ok(Number.isFinite(real.netEur));
});
