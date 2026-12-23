import test from 'node:test';
import assert from 'node:assert/strict';
import { filterAndRank, DEFAULT_MAX_WEIGHT_KG, labelCount } from '../js/search.js';
import { buildSampleLoads } from './fixtures/sample-loads.js';
import { searchAll, providers } from '../js/providers/index.js';

const loads = buildSampleLoads(new Date('2026-01-10T12:00:00Z'));
const berlin = { lat: 52.52, lon: 13.405 };

test('sample fixture: weights are positive and under 3.5 t, prices sane', () => {
  assert.ok(loads.length >= 30);
  for (const l of loads) {
    assert.ok(l.weightKg > 0 && l.weightKg <= 3500, l.id);
    assert.ok(l.priceEur >= 60, l.id);
    assert.match(l.pickupDate, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(new Set(loads.map((l) => l.id)).size, loads.length, 'ids are unique');
});

test('weight filter drops heavier loads', () => {
  const all = filterAndRank(loads, null, { maxWeightKg: 3500 });
  const light = filterAndRank(loads, null, { maxWeightKg: 1000 });
  assert.ok(light.length > 0 && light.length < all.length);
  assert.ok(light.every((l) => l.weightKg <= 1000));
});

test('radius filter uses deadhead from the driver and is ignored without a driver', () => {
  const near = filterAndRank(loads, berlin, { radiusKm: 200 });
  assert.ok(near.length > 0);
  assert.ok(near.every((l) => l.deadheadKm <= 200));
  const withoutDriver = filterAndRank(loads, null, { radiusKm: 200, maxWeightKg: 3500 });
  assert.equal(withoutDriver.length, loads.length, 'no driver -> radius cannot apply');
});

test('radius really excludes something (control: wide radius keeps more)', () => {
  const near = filterAndRank(loads, berlin, { radiusKm: 200 });
  const wide = filterAndRank(loads, berlin, { radiusKm: 5000 });
  assert.ok(wide.length > near.length);
});

test('country, vehicle and price filters', () => {
  // Weight limit lifted: these cases test the other filters, and tent loads are heavy.
  const any = { maxWeightKg: 3500 };
  const pl = filterAndRank(loads, null, { ...any, fromCountry: 'PL' });
  assert.ok(pl.length > 0 && pl.every((l) => l.origin.country === 'PL'));
  const to = filterAndRank(loads, null, { ...any, toCountry: 'AT' });
  assert.ok(to.length > 0 && to.every((l) => l.destination.country === 'AT'));
  const tent = filterAndRank(loads, null, { ...any, vehicle: 'curtain' });
  assert.ok(tent.length > 0 && tent.every((l) => l.vehicleTypes.includes('curtain')));
  const rich = filterAndRank(loads, null, { ...any, minPriceEur: 800 });
  assert.ok(rich.every((l) => l.priceEur >= 800));
});

test('sorting: eurPerKm descending, deadhead ascending, date ascending', () => {
  const byRate = filterAndRank(loads, berlin, { sort: 'eurPerKm' });
  for (let i = 1; i < byRate.length; i++) assert.ok(byRate[i - 1].eurPerKm >= byRate[i].eurPerKm);
  const byNear = filterAndRank(loads, berlin, { sort: 'deadhead' });
  for (let i = 1; i < byNear.length; i++) assert.ok(byNear[i - 1].deadheadKm <= byNear[i].deadheadKm);
  const byDate = filterAndRank(loads, berlin, { sort: 'date' });
  for (let i = 1; i < byDate.length; i++) assert.ok(byDate[i - 1].pickupDate <= byDate[i].pickupDate);
});

test('eurPerKm includes the empty run to pickup when the driver is known', () => {
  // loads[0] starts in Berlin, so the driver must be elsewhere for the empty run to be > 0.
  const prague = { lat: 50.075, lon: 14.437 };
  const [withDriver] = filterAndRank(loads.slice(0, 1), prague, {});
  const [without] = filterAndRank(loads.slice(0, 1), null, {});
  assert.ok(withDriver.deadheadKm > 0);
  assert.ok(withDriver.eurPerKm <= without.eurPerKm);
});

test('sort by deadhead without a driver falls back instead of mixing nulls', () => {
  const res = filterAndRank(loads, null, { sort: 'deadhead' });
  for (let i = 1; i < res.length; i++) assert.ok(res[i - 1].econ.profitPerKm >= res[i].econ.profitPerKm);
});

test('searchAll: a failing provider does not hide the others', async () => {
  const ok = { id: 'ok', name: 'ok', search: async () => [{ id: 'x' }] };
  const bad = { id: 'bad', name: 'bad', search: async () => Promise.reject(new Error('down')) };
  const { loads: got, errors } = await searchAll([ok, bad]);
  assert.deepEqual(got, [{ id: 'x' }]);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].provider, 'bad');
});

test('no sample or demo source is shipped: with no provider connected the list is empty', async () => {
  assert.deepEqual(providers.map((p) => p.id).filter((id) => /demo|sample/i.test(id)), []);
  const { loads: got, errors } = await searchAll();
  assert.deepEqual(got, []);
  assert.deepEqual(errors, []);
});

test('default weight limit is the payload of a 3.5 t van, not its gross mass', () => {
  assert.equal(DEFAULT_MAX_WEIGHT_KG, 1600);
  const byDefault = filterAndRank(loads, null, {});
  const unlimited = filterAndRank(loads, null, { maxWeightKg: 3500 });
  assert.ok(byDefault.length > 0 && byDefault.every((l) => l.weightKg <= DEFAULT_MAX_WEIGHT_KG));
  // Control: the sample holds loads above the limit, so the default really removes some.
  assert.ok(unlimited.length > byDefault.length);
  assert.ok(unlimited.some((l) => l.weightKg > DEFAULT_MAX_WEIGHT_KG));
});

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} !== ${b}`);

test('economics count the empty run too: fuel is burnt on the whole distance driven', () => {
  const prague = { lat: 50.075, lon: 14.437 };
  const [withDriver] = filterAndRank(loads.slice(0, 1), prague, { maxWeightKg: 3500 });
  const [without] = filterAndRank(loads.slice(0, 1), null, { maxWeightKg: 3500 });
  near(withDriver.econ.totalKm, withDriver.deadheadKm + withDriver.loadedKm);
  near(without.econ.totalKm, without.loadedKm);
  assert.ok(withDriver.econ.fuelL > without.econ.fuelL, 'the empty run costs fuel');
  near(withDriver.econ.incomePerKm, withDriver.eurPerKm);
});

test('the driver\'s own costs change the profit; income stays the same', () => {
  const cheap = { consumptionL100: 8, fuelPriceEur: 1.5, wearEurPerKm: 0 };
  const dear = { consumptionL100: 14, fuelPriceEur: 2, wearEurPerKm: 0.2 };
  const [a] = filterAndRank(loads.slice(0, 1), berlin, { maxWeightKg: 3500, costs: cheap });
  const [b] = filterAndRank(loads.slice(0, 1), berlin, { maxWeightKg: 3500, costs: dear });
  assert.equal(a.econ.incomeEur, b.econ.incomeEur);
  assert.ok(a.econ.profitEur > b.econ.profitEur);
});

test('profit per km ranks by what is left after tolls, income per km does not', () => {
  const base = loads[0];
  const withTolls = { ...base, id: 'tolls', tollsEur: 150, feesEur: 20 };
  const clean = { ...base, id: 'clean' };
  const o = { maxWeightKg: 3500 };
  assert.equal(filterAndRank([withTolls, clean], berlin, { ...o, sort: 'profitPerKm' })[0].id, 'clean');
  // Control: income per km is identical for both, so tolls only show up in the profit sort.
  const byIncome = filterAndRank([withTolls, clean], berlin, { ...o, sort: 'eurPerKm' });
  near(byIncome[0].eurPerKm, byIncome[1].eurPerKm);
  assert.equal(filterAndRank([withTolls, clean], berlin, o)[0].id, 'clean', 'profit per km is the default sort');
});

test('the way to pickup is costed separately: it follows the driver position and its tolls', () => {
  const prague = { lat: 50.075, lon: 14.437 };
  const base = { ...loads[0], id: 'dh' }; // starts in Berlin
  const o = { maxWeightKg: 3500 };
  const [far] = filterAndRank([base], prague, o);
  const [near0] = filterAndRank([base], berlin, o);
  const [noDriver] = filterAndRank([base], null, o);
  assert.ok(far.econ.deadheadKm > 100 && far.econ.deadheadCostEur > 0);
  near(near0.econ.deadheadKm, 0);
  assert.equal(noDriver.econ.deadheadCostEur, 0, 'unknown position: nothing to charge (the UI warns about it)');
  // Tolls on the way to pickup raise the cost by exactly that amount.
  const [withTolls] = filterAndRank([{ ...base, deadheadTollsEur: 40 }], prague, o);
  near(withTolls.econ.costEur - far.econ.costEur, 40);
  near(withTolls.econ.deadheadCostEur - far.econ.deadheadCostEur, 40);
});

test('labelled offers (SafePay, QuickPay) come first whatever the sort, then the sort decides', () => {
  const base = { origin: { city: 'A', country: 'DE', lat: 52, lon: 13 }, destination: { city: 'B', country: 'CZ', lat: 50, lon: 14 }, pickupDate: '2026-12-20', weightKg: 500, vehicleTypes: ['van'] };
  const loads = [
    { ...base, id: 'none-rich', priceEur: 2000 },
    { ...base, id: 'safe', priceEur: 600, safePay: true },
    { ...base, id: 'both', priceEur: 400, safePay: true, quickPay: true },
    { ...base, id: 'quick', priceEur: 700, quickPay: true },
    { ...base, id: 'none-poor', priceEur: 500 },
  ];
  const ids = (sort) => filterAndRank(loads, null, { sort }).map((r) => r.id);
  // Control: the cheapest offer wins a plain price sort only because it carries both labels.
  assert.deepEqual(ids('price'), ['both', 'quick', 'safe', 'none-rich', 'none-poor']);
  assert.deepEqual(ids('profitPerKm').slice(0, 1), ['both']);
  assert.deepEqual(ids('profitPerKm').slice(-2).sort(), ['none-poor', 'none-rich']);
  assert.equal(labelCount({ safePay: true, quickPay: true }), 2);
  assert.equal(labelCount({ safePay: 'yes' }), 0); // only a real boolean counts
});
