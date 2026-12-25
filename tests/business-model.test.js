import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  MARKET_INPUTS, SCENARIOS, breakEven, monthlyModel, regimes, sensitivity, startupBudget, withTotalKm,
  workingCapital,
} from '../js/business-model.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} !== ${b}`);

// Every cost switched off: only what a test turns on can move the result.
const ZERO = Object.freeze({
  rateEurPerKm: 1, paidKmPerMonth: 1000, emptyShare: 0, consumptionL100: 0, fuelPriceEur: 0,
  servicePlnPerKm: 0, otherWearEurPerKm: 0, vehiclePricePln: 0, residualShare: 0, downPaymentShare: 0,
  termMonths: 1, ocpPlnYear: 0, ocPlnYear: 0, acPctOfPrice: 0, cargoPlnYear: 0, exchangeEurMonth: 0,
  otherSubscriptionsEurMonth: 0, accountantPlnMonth: 0, phoneEurMonth: 0, claudePlnMonth: 0, internetPlnMonth: 0, roadEurYear: 0, factoringPct: 0,
  delayedShare: 0, safePayClaimShare: 0, safePayFeePct: 0, taxMode: 'none', ryczaltPct: 8.5, zus: 'none',
  plnPerEur: 4, gvwAbove2_5t: false,
});

test('hand computed: 1 000 paid km at 1,00 EUR/km and no costs earn 1 000 EUR', () => {
  const m = monthlyModel(ZERO);
  near(m.revenue, 1000);
  near(m.totalKm, 1000);
  near(m.netMonth, 1000);
  near(m.netYear, 12000);
});

test('hand computed: a 20% empty share is paid for in fuel', () => {
  // 1 000 paid km are 80% of the distance: 1 000 / 0,8 = 1 250 km, 250 of them empty.
  // Fuel: 1 250 km * 10 l/100 km = 125 l * 1,00 EUR = 125 EUR. Net: 1 000 - 125 = 875.
  const m = monthlyModel({ ...ZERO, emptyShare: 0.2, consumptionL100: 10, fuelPriceEur: 1 });
  near(m.totalKm, 1250);
  near(m.emptyKm, 250);
  near(m.fuel, 125);
  near(m.netMonth, 875);
  near(m.netPerPaidKm, 0.875);
});

test('hand computed: one exchange subscription comes off the month', () => {
  // the case above, 875, less Trans.eu 125 = 750
  const m = monthlyModel({ ...ZERO, emptyShare: 0.2, consumptionL100: 10, fuelPriceEur: 1, exchangeEurMonth: 125 });
  near(m.subscriptions, 125);
  near(m.netMonth, 750);
});

test('hand computed: ryczałt 8,5% matches the year in the existing tax test', () => {
  // 2 500 paid km * 1,00 = 2 500 EUR a month; * 12 * 4 zł = 120 000 zł a year, the YEAR of
  // tests/dashboard.test.js. Preferential ZUS 456,18 zł a month = 5 474,16 a year.
  // Health tier 60-300k: 830,58 a month = 9 966,96 a year, half of it 4 983,48.
  // Tax: (120 000 - 5 474,16 - 4 983,48) * 0,085 = 109 542,36 * 0,085 = 9 311,1006 zł a year.
  // A month in EUR: tax 9 311,1006 / 12 / 4 = 193,98126; health 830,58 / 4 = 207,645;
  // ZUS 456,18 / 4 = 114,045. Net: 2 500 - 193,98126 - 207,645 - 114,045 = 1 984,32874.
  const m = monthlyModel({ ...ZERO, paidKmPerMonth: 2500, taxMode: 'ryczalt', zus: 'preferential' });
  near(m.incomeTax, 193.98126, 1e-5);
  near(m.health, 207.645, 1e-9);
  near(m.zus, 114.045, 1e-9);
  near(m.netMonth, 1984.32874, 1e-5);
});

test('the vehicle, insurance, commissions and roads are each one line of the month', () => {
  // 100 000 zł van, 35% buyout, 50 months: 65 000 / 50 = 1 300 zł = 325 EUR at 4 zł.
  // Insurance: OCP 1 200 + OC 1 200 + AC 2% of 100 000 = 2 000 + cargo 400 = 4 800 zł / 12 = 400 zł = 100 EUR.
  // Factoring: half of 1 000 EUR at 2% = 10 EUR; SafePay: 10% of 1 000 at 10% = 10 EUR. Roads: 120 / 12 = 10.
  const m = monthlyModel({
    ...ZERO, vehiclePricePln: 100000, residualShare: 0.35, termMonths: 50,
    ocpPlnYear: 1200, ocPlnYear: 1200, acPctOfPrice: 2, cargoPlnYear: 400,
    delayedShare: 0.5, factoringPct: 2, safePayClaimShare: 0.1, safePayFeePct: 10, roadEurYear: 120,
  });
  near(m.vehicle, 325);
  near(m.insurance, 100);
  near(m.commissions, 20);
  near(m.road, 10);
  near(m.netMonth, 1000 - 325 - 100 - 20 - 10);
});

for (const key of ['base', 'pessimistic', 'optimistic']) {
  test(`break-even of the ${key} scenario: zero at the point, positive at +1%, negative at -1%`, () => {
    const s = SCENARIOS[key];
    const be = breakEven(s);
    assert.ok(Number.isFinite(be.paidKmPerMonth) && Number.isFinite(be.rateEurPerKm));
    const at = (over) => monthlyModel({ ...s, ...over }).netMonth;
    near(at({ paidKmPerMonth: be.paidKmPerMonth }), 0, 0.01);
    assert.ok(at({ paidKmPerMonth: be.paidKmPerMonth * 1.01 }) > 0);
    assert.ok(at({ paidKmPerMonth: be.paidKmPerMonth * 0.99 }) < 0);
    near(at({ rateEurPerKm: be.rateEurPerKm }), 0, 0.01);
    assert.ok(at({ rateEurPerKm: be.rateEurPerKm * 1.01 }) > 0);
    assert.ok(at({ rateEurPerKm: be.rateEurPerKm * 0.99 }) < 0);
  });
}

test('negative, NaN, junk and out-of-range inputs are rejected, not computed', () => {
  const bad = [
    { rateEurPerKm: -1 }, { paidKmPerMonth: NaN }, { fuelPriceEur: '1.5' }, { exchangeEurMonth: undefined },
    { emptyShare: 1 }, { delayedShare: 1.5 }, { termMonths: 0 }, { plnPerEur: 0 }, { roadEurYear: Infinity },
    { taxMode: 'flat' }, { taxMode: 'custom' }, { zus: 'some' }, { servicePlnPerKm: -0.01 },
  ];
  for (const over of bad) {
    assert.throws(() => monthlyModel({ ...ZERO, ...over }), RangeError, JSON.stringify(over));
    assert.throws(() => breakEven({ ...ZERO, ...over }), RangeError);
    assert.throws(() => workingCapital({ ...ZERO, ...over }), RangeError);
  }
  assert.doesNotThrow(() => monthlyModel({ ...ZERO, rateEurPerKm: 0, paidKmPerMonth: 0 }));
});

test('every scenario is a valid input', () => {
  for (const s of Object.values(SCENARIOS)) assert.ok(Number.isFinite(monthlyModel(s).netMonth));
});

test('every number in the scenarios carries its source or an UNKNOWN/assumption mark', () => {
  const text = readFileSync(fileURLToPath(new URL('../js/business-model.js', import.meta.url)), 'utf8');
  const block = text.slice(text.indexOf('const COSTS ='), text.indexOf('const NUMERIC'));
  const valued = block.split('\n').filter((l) => /^\s+\w+: [\d(]/.test(l));
  // 23 cost lines + 3 market inputs in each of 3 scenarios = 32; a lower count means the pattern misses lines
  assert.ok(valued.length >= 32, `only ${valued.length} valued lines found`);
  for (const l of valued) assert.match(l, /\/\/ (source:|UNKNOWN|assumption)/, l);
});

test('working capital: costs and receivables for 60 and 90 days', () => {
  // costs 100 EUR a month: 2 months = 200, 3 months = 300; revenue 1 000: 2 000 and 3 000
  const w = workingCapital({ ...ZERO, exchangeEurMonth: 100 });
  near(w[60].costs, 200);
  near(w[90].costs, 300);
  near(w[60].receivables, 2000);
  near(w[90].receivables, 3000);
});

test('working capital is the case with nothing factored, so no factoring commission in it', () => {
  // Revenue 1 000 EUR, Trans.eu 100 EUR, half of the revenue factored at 2%.
  // The month itself pays the commission: 1 000 * 0,5 * 2% = 10 EUR, costs 110.
  // The reserve assumes nothing is factored: costs 100 EUR a month, so 60 days = 200
  // (with the commission it would be 220), 90 days = 300; the whole revenue waits: 2 000, 3 000.
  const inputs = { ...ZERO, exchangeEurMonth: 100, delayedShare: 0.5, factoringPct: 2 };
  near(monthlyModel(inputs).totalCosts, 110);
  const w = workingCapital(inputs);
  near(w[60].costs, 200);
  near(w[90].costs, 300);
  near(w[60].receivables, 2000);
  near(w[90].receivables, 3000);
});

test('service cost is in zł and follows the exchange rate', () => {
  // 0,04 zł/km over 1 000 km = 40 zł: 10 EUR at 4 zł/EUR, 8 EUR at 5 zł/EUR
  near(monthlyModel({ ...ZERO, servicePlnPerKm: 0.04 }).wear, 10);
  near(monthlyModel({ ...ZERO, servicePlnPerKm: 0.04, plnPerEur: 5 }).wear, 8);
  // and in a real scenario the sensitivity to the rate now moves the wear line too
  const at = (rate) => monthlyModel({ ...SCENARIOS.base, plnPerEur: rate }).wear;
  assert.ok(at(4.0) > at(4.5), `${at(4.0)} vs ${at(4.5)}`);
});

test('the custom tax mode is refused instead of computing a zero tax', () => {
  assert.throws(() => monthlyModel({ ...SCENARIOS.base, taxMode: 'custom' }), /taxMode must be one of/);
});

test('hand computed: liniowy takes social ZUS off the income before tax', () => {
  // 2 500 paid km * 1,00 = 2 500 EUR a month, Trans.eu 500 EUR a month, 4 zł/EUR, preferential ZUS.
  // Year: revenue 2 500 * 12 * 4 = 120 000 zł; costs 500 * 12 * 4 = 24 000 + ZUS 456,18 * 12 = 5 474,16,
  // together 29 474,16. Income 120 000 - 29 474,16 = 90 525,84.
  // Health: max(90 525,84 * 4,9% = 4 435,77; minimum 432,54 * 12 = 5 190,48) = 5 190,48.
  // Tax: (90 525,84 - 5 190,48) * 19% = 85 335,36 * 0,19 = 16 213,7184 zł.
  // Month in EUR: tax 16 213,7184 / 48 = 337,7858; health 5 190,48 / 48 = 108,135; ZUS 456,18 / 4 = 114,045.
  // Net: 2 500 - 500 - 337,7858 - 108,135 - 114,045 = 1 440,0342.
  const m = monthlyModel({ ...ZERO, paidKmPerMonth: 2500, exchangeEurMonth: 500, taxMode: 'liniowy', zus: 'preferential' });
  near(m.taxSettings.yearCostsPln, 29474.16, 1e-6);
  near(m.incomeTax, 337.7858, 1e-6);
  near(m.health, 108.135, 1e-6);
  near(m.netMonth, 1440.0342, 1e-6);
});

test('hand computed: skala on the same year', () => {
  // Same year as the liniowy case: income 90 525,84 zł.
  // Tax: 90 525,84 * 12% - 3 600 = 10 863,1008 - 3 600 = 7 263,1008 zł.
  // Health: max(90 525,84 * 9% = 8 147,3256; 5 190,48) = 8 147,3256 zł.
  // Month in EUR: 7 263,1008 / 48 = 151,3146; 8 147,3256 / 48 = 169,73595.
  // Net: 2 500 - 500 - 151,3146 - 169,73595 - 114,045 = 1 564,90445.
  const m = monthlyModel({ ...ZERO, paidKmPerMonth: 2500, exchangeEurMonth: 500, taxMode: 'skala', zus: 'preferential' });
  near(m.incomeTax, 151.3146, 1e-6);
  near(m.health, 169.73595, 1e-6);
  near(m.netMonth, 1564.90445, 1e-6);
});

test('hand computed: full ZUS is paid with the Labour Fund, deducted without it', () => {
  // Paid: 1 926,76 zł a month (social 1 788,29 + Fundusz Pracy) = 1 926,76 / 4 = 481,69 EUR.
  // ryczałt deducts the social part only (tax.js): 1 788,29 * 12 = 21 459,48 zł.
  // Revenue 120 000 zł; health tier from 120 000 - 21 459,48 = 98 540,52 -> 830,58 a month, 9 966,96 a year.
  // Tax: (120 000 - 21 459,48 - 4 983,48) * 8,5% = 93 557,04 * 0,085 = 7 952,3484 zł -> / 48 = 165,673925 EUR.
  // Net: 2 500 - 165,673925 - 207,645 - 481,69 = 1 644,991075.
  const m = monthlyModel({ ...ZERO, paidKmPerMonth: 2500, taxMode: 'ryczalt', zus: 'full' });
  near(m.zus, 481.69, 1e-9);
  near(m.incomeTax, 165.673925, 1e-6);
  near(m.netMonth, 1644.991075, 1e-6);
});

test('the three scenarios share every cost and differ only in the market inputs', () => {
  const { pessimistic: p, base: b, optimistic: o } = SCENARIOS;
  assert.deepEqual([...MARKET_INPUTS].sort(), ['emptyShare', 'paidKmPerMonth', 'rateEurPerKm']);
  assert.deepEqual(Object.keys(p).sort(), Object.keys(b).sort());
  assert.deepEqual(Object.keys(p).sort(), Object.keys(o).sort());
  for (const key of Object.keys(p)) {
    if (MARKET_INPUTS.includes(key)) {
      assert.ok(p[key] !== b[key] && b[key] !== o[key], `${key} must differ between the scenarios`);
    } else {
      assert.deepEqual([b[key], o[key]], [p[key], p[key]], `${key} is a cost and must be the same everywhere`);
    }
  }
  // the market gets better from the pessimistic to the optimistic scenario
  assert.ok(p.rateEurPerKm < b.rateEurPerKm && b.rateEurPerKm < o.rateEurPerKm);
  assert.ok(p.paidKmPerMonth < b.paidKmPerMonth && b.paidKmPerMonth < o.paidKmPerMonth);
  assert.ok(p.emptyShare > b.emptyShare && b.emptyShare > o.emptyShare);
});

test('the shared costs take no zero for an unknown cost', () => {
  const s = SCENARIOS.base;
  for (const key of ['otherWearEurPerKm', 'otherSubscriptionsEurMonth', 'safePayClaimShare', 'cargoPlnYear', 'delayedShare', 'internetPlnMonth']) {
    assert.ok(s[key] > 0, `${key} is zero: that would be the most optimistic value`);
  }
  assert.equal(s.zus, 'full');
});

test('hand computed: the cost lines every scenario carries', () => {
  // Vehicle: 119 094 zł, 35% bought out, 60 months: 119 094 * 0,65 / 60 = 1 290,185 zł = 304,2889 EUR at 4,24.
  // Insurance a year: OCP 2 500 + OC 1 500 + AC 3% of 119 094 = 3 572,82 + cargo 1 012 = 8 584,82 zł;
  //   a month 715,4017 zł = 168,7268 EUR.
  // Subscriptions: Trans.eu 125 + a second exchange 100 = 225 EUR.
  for (const s of Object.values(SCENARIOS)) {
    const m = monthlyModel(s);
    near(m.vehicle, 304.2889, 1e-3);
    near(m.insurance, 168.7268, 1e-3);
    near(m.subscriptions, 225, 1e-9);
    near(m.accountant, 211 / 4.24, 1e-9);
  }
});

test('hand computed: Claude and the internet in the cab come off every month', () => {
  // Claude Pro 89 zł + a mobile plan 100 zł = 189 zł; at 4 zł/EUR that is 47,25 EUR.
  // The tax is ryczałt on revenue, so the costs do not move it: the net falls by exactly 47,25.
  const m = monthlyModel({ ...ZERO, taxMode: 'ryczalt', claudePlnMonth: 89, internetPlnMonth: 100 });
  near(m.tools, 47.25, 1e-9);
  near(m.operating, 47.25, 1e-9);
  const without = monthlyModel({ ...ZERO, taxMode: 'ryczalt' });
  near(m.netMonth, without.netMonth - 47.25, 1e-9);
  // in the scenarios: 189 zł at 530/125 = 4,24 zł/EUR
  for (const s of Object.values(SCENARIOS)) near(monthlyModel(s).tools, 189 / 4.24, 1e-9);
});

test('hand computed: the base scenario revenue and fuel', () => {
  // Paid km: (15 500 + 29 600) / 2 = 22 550 km a year of driving, 77% of it paid, a month:
  //   22 550 * 0,77 / 12 = 1 446,9583 paid km; at (1,30 + 1,83) / 2 = 1,565 EUR/km: 2 264,4898 EUR.
  // All km: 22 550 / 12 = 1 879,1667. Fuel: 1 879,1667 * 8,42 / 100 * 2,05 = 324,363 EUR.
  const m = monthlyModel(SCENARIOS.base);
  near(m.revenue, 2264.4898, 1e-3);
  near(m.totalKm, 1879.1667, 1e-3);
  near(m.fuel, 324.363, 1e-3);
});

test('regression anchors: the monthly net of the three scenarios in this build', () => {
  // These are outputs of the model as it stands, not hand-computed values: they are here so a
  // change of any cost or market input shows up as a red test and has to be written down.
  const net = (k) => monthlyModel(SCENARIOS[k]).netMonth;
  near(net('pessimistic'), -745, 1);
  near(net('base'), 9, 1);
  near(net('optimistic'), 1296, 1);
});

test('withTotalKm: the paid km are what is left after the empty share', () => {
  // base: 23% empty. 10 000 km in all: 7 700 paid, 2 300 empty, revenue 7 700 * 1,565 = 12 050,5 EUR.
  const m = monthlyModel(withTotalKm(SCENARIOS.base, 10000));
  near(m.totalKm, 10000, 1e-6);
  near(m.emptyKm, 2300, 1e-6);
  near(m.revenue, 12050.5, 1e-6);
  assert.throws(() => withTotalKm(SCENARIOS.base, -1), RangeError);
  assert.throws(() => withTotalKm(SCENARIOS.base, NaN), RangeError);
});

test('startup budget: the down payment, and the licence set only above 2,5 t', () => {
  // 100 000 zł * 25% = 25 000 zł / 4 = 6 250 EUR
  const light = startupBudget({ ...ZERO, vehiclePricePln: 100000, downPaymentShare: 0.25 });
  near(light.carriageEur, 6250);
  assert.equal(light.aggregatorEur, 0);
  assert.equal(light.unknownItems, 2);
  // + (1 000 + 4 000 + 400) zł / 4 = 1 350, tachograph 1 000, financial standing 1 800
  const heavy = startupBudget({ ...ZERO, vehiclePricePln: 100000, downPaymentShare: 0.25, gvwAbove2_5t: true });
  near(heavy.carriageEur, 6250 + 1350 + 1000 + 1800);
});

test('sensitivity holds everything but the one input', () => {
  const rows = sensitivity(SCENARIOS.base, 'emptyShare', [0.1, 0.4]);
  near(rows[0].netMonth, monthlyModel({ ...SCENARIOS.base, emptyShare: 0.1 }).netMonth);
  assert.ok(rows[0].netMonth > rows[1].netMonth, 'more empty km cost more');
});

test('regimes are ranked cheapest first and the net follows that order', () => {
  for (const s of Object.values(SCENARIOS)) {
    const r = regimes(s);
    assert.deepEqual([...r.map((x) => x.mode)].sort(), ['liniowy', 'ryczalt', 'skala']);
    for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].netMonth >= r[i].netMonth - 1e-9);
  }
});

test('the model script prints the same text on every run, with no date in it', () => {
  const script = fileURLToPath(new URL('../scripts/run-model.js', import.meta.url));
  const a = execFileSync(process.execPath, [script], { encoding: 'utf8' });
  const b = execFileSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(a, b);
  assert.match(a, /Чистая прибыль в месяц/);
  assert.doesNotMatch(a, /\d{4}-\d{2}-\d{2}|\d{2}:\d{2}:\d{2}/);
  assert.doesNotMatch(a, /NaN|undefined/);
});
