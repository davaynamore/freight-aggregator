import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, sanitizeSettings } from '../js/dashboard/settings.js';
import { taxEur } from '../js/dashboard/tax.js';
import { carriesTogether, planTrip, addToTrip } from '../js/dashboard/route.js';
import { tripResult } from '../js/dashboard/economics.js';
import { parseRow } from '../js/dashboard/parse.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} !== ${b}`);
const P = (lat, lon, cc = 'PL') => ({ lat, lon, cc, label: cc });
const BASE = P(51.1, 17.0);
const offer = (id, over = {}) => ({
  id, from: BASE, to: P(52.4, 16.9), loadDate: '2026-12-28', unloadDate: '2026-12-29',
  weightKg: 300, ldm: 0.4, priceEur: 200, ...over,
});

test('tax: each regime, hand computed', () => {
  const s = { ...DEFAULTS, taxMode: 'ryczalt', ryczaltPct: 8.5 };
  near(taxEur({ revenue: 1000, deductible: 400 }, s).total, 85);
  near(taxEur({ revenue: 1000, deductible: 400 }, { ...s, taxMode: 'liniowy' }).total, 600 * (0.19 + 0.049));
  near(taxEur({ revenue: 1000, deductible: 400 }, { ...s, taxMode: 'skala', skalaPct: 12 }).total, 600 * 0.21);
  near(taxEur({ revenue: 1000, deductible: 400 }, { ...s, taxMode: 'custom', customPct: 10 }).total, 60);
  near(taxEur({ revenue: 1000, deductible: 400 }, { ...s, taxMode: 'none' }).total, 0);
});

test('tax: a loss is never taxed on profit', () => {
  near(taxEur({ revenue: 100, deductible: 400 }, { ...DEFAULTS, taxMode: 'liniowy' }).total, 0);
});

test('route: two loads in one direction share the run', () => {
  const a = planTrip([offer('a')], DEFAULTS, BASE);
  const both = addToTrip(a, offer('b', { to: P(51.7, 17.0) }), DEFAULTS, BASE);
  assert.ok(both);
  assert.equal(both.stops.length, 4);
  assert.ok(both.km < a.km * 2);
});

test('route: delivery never precedes its pickup, and the load never exceeds the van', () => {
  let t = planTrip([offer('a', { weightKg: 500 })], DEFAULTS, BASE);
  t = addToTrip(t, offer('b', { weightKg: 500 }), DEFAULTS, BASE);
  if (t) {
    let kg = 0;
    for (const s of t.stops) {
      kg += s.type === 'pickup' ? s.offer.weightKg : -s.offer.weightKg;
      assert.ok(kg <= DEFAULTS.payloadKg && kg >= 0);
    }
  }
  assert.equal(planTrip([offer('x', { ldm: 2 })], DEFAULTS, BASE), null);
});

test('route: an impossible delivery date is rejected', () => {
  const far = offer('f', { to: P(40.4, -3.7, 'ES'), unloadDate: '2026-12-28' });
  assert.equal(planTrip([far], DEFAULTS, BASE), null);
});

test('economics: net is income minus every cost and tax', () => {
  const plan = planTrip([offer('a', { priceEur: 500 })], DEFAULTS, BASE);
  const r = tripResult(plan, DEFAULTS);
  near(r.netEur, r.revenueEur - r.costEur - r.taxEur);
  near(r.costEur, r.lines.reduce((n, l) => n + l.eur, 0));
  assert.ok(r.days >= 1);
});

test('economics: the empty way home is counted and can be switched off', () => {
  const on = planTrip([offer('a')], DEFAULTS, BASE);
  const off = planTrip([offer('a')], { ...DEFAULTS, returnToBase: false }, BASE);
  assert.ok(on.km > off.km);
});

test('economics: a manual toll figure replaces the estimate', () => {
  const plan = planTrip([offer('a')], DEFAULTS, BASE);
  const r = tripResult(plan, DEFAULTS, { tollsEur: 77 });
  near(r.lines.find((l) => l.key === 'tolls').eur, 77);
});

test('settings: junk falls back to defaults', () => {
  const s = sanitizeSettings({ fuelPriceEur: 'abc', payloadKg: -5, taxMode: 'x', returnToBase: false });
  assert.equal(s.fuelPriceEur, DEFAULTS.fuelPriceEur);
  assert.equal(s.payloadKg, DEFAULTS.payloadKg);
  assert.equal(s.taxMode, DEFAULTS.taxMode);
  assert.equal(s.returnToBase, false);
});

test('parseRow: an exchange row', () => {
  const o = parseRow('PL 62-080 Jankowice | 23.12, 16:00 - 17:00 | 152 | NL 2988 Ridderkerk | 24.12, 08:00 - 17:00 | 0,84 t, standard, 0,5 ldm | bus, LTL | * | - | 60 dni | 23.12.2026 | 00:23');
  assert.equal(o.from.label, 'PL 62-080 Jankowice');
  assert.equal(o.to.cc, 'NL');
  assert.equal(o.loadDate, '2026-12-23');
  assert.equal(o.unloadDate, '2026-12-24');
  near(o.weightKg, 840);
  near(o.ldm, 0.5);
  assert.equal(o.pickupNearKm, 152);
  assert.equal(o.fridgeOnly, false);
});

test('parseRow: January dates after a December publication are next year', () => {
  const o = parseRow('CZ 293 01 Boleslav | 06.01, 08:00 | 168 | DE 38165 Lehre | 07.01, 08:00 | 0,15 t, standard | 493 km, bus | - | 23.12.2026');
  assert.equal(o.loadDate, '2027-01-06');
});

test('findPlace: exact code, shortened code, city name', async () => {
  const { indexPostal, findPlace } = await import('../js/dashboard/places.js');
  const row = (code, name, lat, lon) => ['PL', code, name, '', '', '', '', '', '', lat, lon, '6'].join('\t');
  const rows = indexPostal([row('62-080', 'Tarnowo', 52.5, 16.6), row('62-080', 'Jankowice', 52.4, 16.7), row('41-500', 'Chorzów', 50.3, 19.0)].join('\n'));
  near(findPlace(rows, 'PL 62-080 Jankowice').lat, 52.4);
  near(findPlace(rows, 'PL 41-505 Somewhere').lat, 50.3);
  near(findPlace(rows, 'PL 99-999 Chorzow').lon, 19.0);
  assert.equal(findPlace(rows, 'PL 99-999 Nowhere'), null);
});

test('cargo that shares the van is told apart from cargo carried one after another', () => {
  const offer = {};
  const stops = (order) => order.split(' ').map((s) => ({ type: s[0] === '+' ? 'pickup' : 'delivery', offer }));
  assert.equal(carriesTogether({ stops: stops('+A +B -A -B') }), true);
  assert.equal(carriesTogether({ stops: stops('+A -A +B -B') }), false);
});
