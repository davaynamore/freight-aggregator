import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, sanitizeSettings } from '../js/dashboard/settings.js';
import { annualTax, compareRegimes, healthFixedPln, taxEur } from '../js/dashboard/tax.js';
import { carriesTogether, planTrip, addToTrip } from '../js/dashboard/route.js';
import { monthlyFixedEur, tripResult } from '../js/dashboard/economics.js';
import { parseRow } from '../js/dashboard/parse.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} !== ${b}`);
const P = (lat, lon, cc = 'PL') => ({ lat, lon, cc, label: cc });
const BASE = P(51.1, 17.0);
const offer = (id, over = {}) => ({
  id, from: BASE, to: P(52.4, 16.9), loadDate: '2026-12-28', unloadDate: '2026-12-29',
  weightKg: 300, ldm: 0.4, priceEur: 200, ...over,
});

// a year of 120 000 zł income and 70 000 zł costs, preferential ZUS (456,18 zł a month)
const YEAR = { ...DEFAULTS, yearRevenuePln: 120000, yearCostsPln: 70000, zus: 'preferential' };

test('tax for a year: each regime, hand computed (rules of 2026)', () => {
  // ryczałt: health tier 60-300k = 830,58 a month; social and half of health leave the base
  const flat = annualTax({ ...YEAR, taxMode: 'ryczalt' });
  near(flat.incomeTax, (120000 - 5474.16 - 4983.48) * 0.085, 0.01);
  near(flat.health, 830.58 * 12, 0.01);
  // liniowy: 4,9% is under the minimum of 432,54 a month, which is then deducted
  const linear = annualTax({ ...YEAR, taxMode: 'liniowy' });
  near(linear.health, 432.54 * 12, 0.01);
  near(linear.incomeTax, (50000 - 432.54 * 12) * 0.19, 0.01);
  // skala: 12% less the 3 600 zł that makes 30 000 zł tax free
  const scale = annualTax({ ...YEAR, taxMode: 'skala' });
  near(scale.incomeTax, 50000 * 0.12 - 3600, 0.01);
  near(scale.health, 432.54 * 12, 0.01);
});

test('tax for a year: upper brackets, the deduction limit and the ryczałt tiers', () => {
  const rich = { ...YEAR, yearRevenuePln: 500000, yearCostsPln: 100000 };
  near(annualTax({ ...rich, taxMode: 'skala' }).incomeTax, 120000 * 0.12 - 3600 + 280000 * 0.32, 0.01);
  near(annualTax({ ...rich, taxMode: 'liniowy' }).incomeTax, (400000 - 14100) * 0.19, 0.01);
  assert.equal(healthFixedPln({ ...rich, taxMode: 'ryczalt' }), 1495.04);
  assert.equal(healthFixedPln({ ...YEAR, yearRevenuePln: 60000, taxMode: 'ryczalt' }), 498.35);
  near(annualTax({ ...YEAR, yearRevenuePln: 20000, yearCostsPln: 15000, taxMode: 'skala' }).incomeTax, 0);
});

test('a trip carries its share of the year', () => {
  near(taxEur({ revenue: 1000, deductible: 400 }, { ...YEAR, taxMode: 'ryczalt' }).total, 1000 * ((120000 - 5474.16 - 4983.48) * 0.085) / 120000, 0.001);
  const linear = taxEur({ revenue: 1000, deductible: 400 }, { ...YEAR, taxMode: 'liniowy' });
  near(linear.incomeTax, 600 * ((50000 - 5190.48) * 0.19) / 50000, 0.001);
  near(linear.health, 0); // the minimum is a monthly cost, not a share of this trip
  const rich = taxEur({ revenue: 1000, deductible: 400 }, { ...YEAR, yearRevenuePln: 270000, taxMode: 'skala' });
  near(rich.health, 600 * (200000 * 0.09 - 5190.48) / 200000, 0.001);
  near(taxEur({ revenue: 1000, deductible: 400 }, { ...YEAR, taxMode: 'custom', customPct: 10 }).total, 60);
  near(taxEur({ revenue: 1000, deductible: 400 }, { ...YEAR, taxMode: 'none' }).total, 0);
});

test('the regimes are ranked by what a year costs', () => {
  assert.deepEqual(compareRegimes(YEAR).map((r) => r.mode), ['skala', 'liniowy', 'ryczalt']);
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

test('route: a load of unknown length never shares the van', () => {
  const unknown = offer('u', { assumedLdm: true, to: P(51.7, 17.0) });
  const stated = offer('s');
  assert.ok(planTrip([unknown], DEFAULTS, BASE), 'alone it is still a trip');
  for (const [a, b] of [[stated, unknown], [unknown, stated], [unknown, offer('v', { assumedLdm: true })]]) {
    const trip = planTrip([a, b], DEFAULTS, BASE);
    if (trip) assert.equal(carriesTogether(trip), false);
  }
  assert.equal(carriesTogether(planTrip([stated, offer('b', { to: P(51.7, 17.0) })], DEFAULTS, BASE)), true);
});

test('economics: Claude and the internet in the cab are part of the monthly fixed costs', () => {
  // defaults 21 + 24 = 45 EUR a month; a trip carries 45 / 20 working days = 2,25 EUR a day
  const none = { ...DEFAULTS, claudeEur: 0, internetEur: 0 };
  near(monthlyFixedEur(DEFAULTS) - monthlyFixedEur(none), 45);
  const plan = planTrip([offer('a')], DEFAULTS, BASE);
  const fixed = (s) => tripResult(plan, s).lines.find((l) => l.key === 'fixed').eur;
  near(fixed(DEFAULTS) - fixed(none), (45 / DEFAULTS.workDays) * plan.days);
});
