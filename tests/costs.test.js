import test from 'node:test';
import assert from 'node:assert/strict';
import { tripEconomics, sanitizeCosts, DEFAULT_COSTS } from '../js/costs.js';

const costs = { consumptionL100: 10, fuelPriceEur: 1.6, wearEurPerKm: 0.1 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} !== ${b}`);

test('tripEconomics: hand-computed example', () => {
  // 500 km: fuel 500*10/100 = 50 l * 1.6 = 80; wear 500*0.1 = 50; tolls 30; fees 20 -> cost 180.
  const e = tripEconomics({ totalKm: 500, priceEur: 600, tollsEur: 30, feesEur: 20 }, costs);
  near(e.fuelL, 50);
  near(e.fuelEur, 80);
  near(e.wearEur, 50);
  near(e.costEur, 180);
  near(e.costPerKm, 0.36);
  near(e.incomeEur, 600);
  near(e.incomePerKm, 1.2);
  near(e.profitEur, 420);
  near(e.profitPerKm, 0.84);
});

test('tripEconomics: tolls and fees default to zero and a loss is negative, not clamped', () => {
  const e = tripEconomics({ totalKm: 100, priceEur: 50 }, costs);
  near(e.costEur, 16 + 10); // 10 l * 1.6 + wear 10
  assert.ok(e.profitEur > 0);
  const loss = tripEconomics({ totalKm: 100, priceEur: 20 }, costs);
  near(loss.profitEur, -6);
  assert.ok(loss.profitPerKm < 0);
});

test('tripEconomics: zero or invalid distance never produces NaN or Infinity', () => {
  for (const totalKm of [0, -5, NaN, undefined]) {
    const e = tripEconomics({ totalKm, priceEur: 300, tollsEur: 10 }, costs);
    for (const v of Object.values(e)) assert.ok(Number.isFinite(v), `${totalKm}: ${v}`);
    assert.equal(e.incomePerKm, 0);
    near(e.costEur, 10); // only the fixed fee remains
  }
});

test('sanitizeCosts: blank, negative and junk fall back to defaults, zero is kept', () => {
  assert.deepEqual(sanitizeCosts({}), { ...DEFAULT_COSTS });
  assert.deepEqual(
    sanitizeCosts({ consumptionL100: '', fuelPriceEur: -1, wearEurPerKm: 'abc' }),
    { ...DEFAULT_COSTS },
  );
  const z = sanitizeCosts({ consumptionL100: '0', fuelPriceEur: '1.55', wearEurPerKm: 0 });
  assert.equal(z.consumptionL100, 0);
  assert.equal(z.fuelPriceEur, 1.55);
  assert.equal(z.wearEurPerKm, 0);
});
