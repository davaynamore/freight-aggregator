// Unit economics of a one-van carrier business, a month at a time.
// Pure functions (no DOM, no network) so they are unit-tested.
//
// Reuse, not copies:
// - fuel and wear over EVERY driven kilometre, the empty ones included, come from
//   tripEconomics() in costs.js: the month is passed to it as one long "trip" whose
//   deadheadKm is the empty share of the distance. No adapter was needed.
// - income tax and the health contribution come from annualTax() in tax.js, the
//   ranking of regimes from compareRegimes(), the social ZUS amounts from settings.js.
// - monthlyFixedEur()/tripResult() in economics.js are NOT used: they take the health
//   contribution as a fixed monthly cost and a trip's share of the year's tax, while
//   this model computes the whole year with annualTax(), which already returns the
//   health contribution. Using both would count health twice.
//
// Every scenario value carries `// source: <research file>, evidence: П|В|оценка`.
// Values the research did not find are marked UNKNOWN: they are explicit inputs, and
// scripts/run-model.js prints how the result moves with them.

import { tripEconomics } from './costs.js';
import { annualTax, compareRegimes } from './dashboard/tax.js';
import { TAX_MODES, ZUS_PLN } from './dashboard/settings.js';

/** Payment delays the working-capital reserve is computed for, days. */
export const DELAY_DAYS = Object.freeze([60, 90]);

/** Inputs that the research did not find: every one of them is a guess. */
export const UNKNOWN_INPUTS = Object.freeze([
  'rateEurPerKm', // no public van rate; proxies are heavy trucks or the whole market
  'paidKmPerMonth', // derived from mileage of vans of all uses, not spot carriers
  'emptyShare', // all road freight, not vans
  'termMonths', // leasing or depreciation period
  'otherWearEurPerKm', // tyres, brakes, repairs
  'cargoPlnYear', // cargo insurance
  'phoneEurMonth', // phone and navigation
  'internetPlnMonth', // mobile data in the cab: the plan and the volume are a guess
  'otherSubscriptionsEurMonth', // TIMOCOM and other exchanges
  'roadEurYear', // depends on the routes driven
  'delayedShare', // share of revenue paid late and sold to factoring
  'safePayClaimShare', // share of revenue claimed from SafePay
  'plnPerEur', // no exchange rate in the research
]);

/**
 * The costs, ONE set for all three scenarios: the pessimistic end of every range the research
 * found. Where nothing was found, a stated non-zero assumption stands in, because zero would be
 * the most optimistic value. Not varied: the diesel price (one figure in the research) and the
 * exchange rate. The scenarios differ only in MARKET below.
 *
 * Why one set (decision of 2026-12-24): with each scenario taking its own end of every cost
 * range, the spread between the columns mixed what the market pays with what the owner guessed
 * about tyres, a second exchange or factoring, and the base case earned 913 EUR a month only
 * because three unknown costs were zero. With common costs the base case earns 54 EUR.
 */
const COSTS = Object.freeze({
  // vehicle: Fiat Doblo Cargo Maxi 1.5 BlueHDi
  consumptionL100: 8.42, // source: B1.json (single Doblo Multicab 130 AT log), evidence: В
  // The research has ONE diesel price, so it is the same in every scenario: a limitation, not a choice.
  fuelPriceEur: 2.05, // source: C.json/C.md (Ti, EU average diesel Q3 2026), evidence: П; EU average, not Poland
  servicePlnPerKm: 840 / 15000, // source: B1.json (840 zł dealer oil service every 15 000 km), evidence: В; zł->EUR at plnPerEur in compute()
  // assumption: tyres, brakes and repairs, 0.10 EUR/km, the top row of the sensitivity table. B1.json
  // tyres_eur_per_year is null (sizes known, prices and wear rate not), so zero here would be the most
  // optimistic value.
  otherWearEurPerKm: 0.1, // UNKNOWN, source: B1.json tyres_eur_per_year (not found), evidence: оценка
  vehiclePricePln: 119094, // source: B1.json (catalogue price net in a 2026 listing), evidence: В
  residualShare: 0.35, // source: B1.md (VEHIS leasing buyout 35%, Doblo Combi listing), evidence: В
  downPaymentShare: 0.25, // source: B1.md (VEHIS leasing down payment 25%, Doblo Combi listing), evidence: В
  termMonths: 60, // UNKNOWN: leasing term not found in B1/B2; assumption, see sensitivity
  gvwAbove2_5t: false, // source: B1.json gvw_kg 2400 (below 2.5 t, no licence or tachograph), evidence: В
  ocpPlnYear: 2500, // source: B2.json insurance_oc_carrier range_pln max, evidence: В
  ocPlnYear: 1500, // source: B2.json insurance_vehicle_oc_ac oc max, evidence: В
  acPctOfPrice: 3, // source: B2.json insurance_vehicle_oc_ac ac (2-3% of the vehicle value), evidence: В
  cargoPlnYear: 1012, // UNKNOWN: the only figure found (PZU, food, 3 M zł turnover), not comparable; source: B2.json, evidence: В
  exchangeEurMonth: 125, // source: B2.json exchange_trans_eu_monthly (530 zł net = 125 EUR), evidence: П
  // assumption: one more exchange next to Trans.eu. TIMOCOM's price is not published (B2.md); 100 EUR is the
  // order of Trans.eu's own 125 EUR and the middle row of the sensitivity table. Not data.
  otherSubscriptionsEurMonth: 100, // UNKNOWN, source: B2.json exchange_trans_eu_monthly as the order of magnitude, evidence: оценка
  accountantPlnMonth: 211, // source: B2.json accountant vat_payer (iFirma), evidence: П
  phoneEurMonth: 20, // UNKNOWN: not found (B2.md); 20 EUR is the code's own default, not data
  // Claude Pro, the cheapest tier with Claude Code. The price is in zł WITH 23% VAT and the VAT is not taken
  // off, the pessimistic reading. The tier is a choice: Max costs 449 zł a month, Ultra 899.
  claudePlnMonth: 89, // source: claude.com/pricing (Poland, read 2026-12-24), evidence: П
  // assumption: a Polish mobile plan with EU roaming, 60-100 zł a month for 21-34 GB of roaming data, the top
  // of that range; whether the plan allows a hotspot was not found. Starlink Roam 100 GB (185 zł a month plus
  // a 730 zł dish) is dearer and is in the sensitivity table.
  internetPlnMonth: 100, // UNKNOWN, source: polandithub.pl and twojefinanseonline.pl (operator prices, VAT not stated), evidence: В
  roadEurYear: 106.8 + 90, // source: B1.json vignettes AT + SK yearly, evidence: П; CZ left out (CZK rate not in the research)
  factoringPct: 3, // source: B2.json factoring_fee_pct_range max, evidence: В
  delayedShare: 1, // UNKNOWN: assumption, every invoice sold to factoring
  // assumption: 10% of the revenue claimed through SafePay, the top row of the sensitivity table.
  // No data on how often a claim is needed (B2.md); zero would be the most optimistic value.
  safePayClaimShare: 0.1, // UNKNOWN, source: B2.md (fee known, frequency not), evidence: оценка
  safePayFeePct: 10, // source: B2.json safepay_fee ("10% or less + VAT"), evidence: П
  taxMode: 'ryczalt', // source: B2.json tax_rates_2026, evidence: П
  ryczaltPct: 8.5, // source: B2.json ryczalt_services_pct (payload up to 2 t), evidence: П
  zus: 'full', // source: B2.json zus_full_monthly_pln (1 926,76 zł), evidence: П; the preferential rate lasts 24 months only
  plnPerEur: 530 / 125, // UNKNOWN as a market rate; implied by Trans.eu's own PLN/EUR price pair (B2.json), evidence: оценка
});

/** The inputs the scenarios differ in: what the market pays and how much of it the owner can drive. */
export const MARKET_INPUTS = Object.freeze(['rateEurPerKm', 'emptyShare', 'paidKmPerMonth']);

const MARKET = Object.freeze({
  pessimistic: Object.freeze({
    // assumption: no van rate found; lower end of the proxies in C.json: Ti PL->DE spot 1.30 EUR/km, HEAVY trucks
    rateEurPerKm: 1.3, // source: C.json rate_eur_per_km_van_pl_de_range note, evidence: П (heavy trucks, not vans)
    emptyShare: 0.33, // source: C.json deadhead_share_range high (PL domestic, all road freight), evidence: В
    // assumption: C.json annual_km_range low 15 500 km/year (UK vans of all uses), paid part = 1 - emptyShare
    paidKmPerMonth: (15500 * (1 - 0.33)) / 12, // source: C.json, evidence: П (vans of all uses, 2015-2017)
  }),
  base: Object.freeze({
    rateEurPerKm: (1.3 + 1.83) / 2, // assumption: midpoint of 1.30 (Ti PL->DE heavy) and 1.83 (TIMOCOM carriers, whole market), source: C.json, evidence: П
    emptyShare: (0.13 + 0.33) / 2, // source: C.json deadhead_share_range midpoint, evidence: В (all road freight)
    paidKmPerMonth: (((15500 + 29600) / 2) * (1 - (0.13 + 0.33) / 2)) / 12, // assumption: C.json annual_km_range midpoint, evidence: П (vans of all uses)
  }),
  optimistic: Object.freeze({
    rateEurPerKm: 1.83, // assumption: upper end, TIMOCOM Europe carriers Q4 2025, whole market; source: C.json, evidence: П
    emptyShare: 0.13, // source: C.json deadhead_share_range low (international), evidence: В
    paidKmPerMonth: (29600 * (1 - 0.13)) / 12, // assumption: C.json annual_km_range high (NL transport and storage vans), evidence: П
  }),
});

/** Three scenarios: the same costs, three markets. */
export const SCENARIOS = Object.freeze(
  Object.fromEntries(Object.entries(MARKET).map(([key, market]) => [key, Object.freeze({ ...COSTS, ...market })])),
);

const NUMERIC = [
  'rateEurPerKm', 'paidKmPerMonth', 'emptyShare', 'consumptionL100', 'fuelPriceEur', 'servicePlnPerKm',
  'otherWearEurPerKm', 'vehiclePricePln', 'residualShare', 'downPaymentShare', 'termMonths', 'ocpPlnYear',
  'ocPlnYear', 'acPctOfPrice', 'cargoPlnYear', 'exchangeEurMonth', 'otherSubscriptionsEurMonth',
  'accountantPlnMonth', 'phoneEurMonth', 'claudePlnMonth', 'internetPlnMonth', 'roadEurYear', 'factoringPct', 'delayedShare', 'safePayClaimShare',
  'safePayFeePct', 'ryczaltPct', 'plnPerEur',
];
const SHARES = ['emptyShare', 'residualShare', 'downPaymentShare', 'delayedShare', 'safePayClaimShare'];
const POSITIVE = ['termMonths', 'plnPerEur'];
// 'custom' is left out: it needs a customPct the model has no input for, and tax.js would
// then compute a zero tax without saying so.
export const MODEL_TAX_MODES = Object.freeze(TAX_MODES.filter((m) => m !== 'custom'));

/** Throws on a missing, negative or non-numeric input instead of quietly computing nonsense. */
export function validateInputs(inputs) {
  for (const key of NUMERIC) {
    const v = inputs[key];
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new RangeError(`${key} must be a finite number, got ${v}`);
    if (v < 0) throw new RangeError(`${key} must not be negative, got ${v}`);
    if (POSITIVE.includes(key) && v === 0) throw new RangeError(`${key} must be above zero`);
    if (SHARES.includes(key) && v > 1) throw new RangeError(`${key} is a share and must not exceed 1, got ${v}`);
  }
  if (inputs.emptyShare >= 1) throw new RangeError('emptyShare must be below 1');
  if (!MODEL_TAX_MODES.includes(inputs.taxMode)) {
    throw new RangeError(`taxMode must be one of ${MODEL_TAX_MODES.join(', ')}, got ${inputs.taxMode}`);
  }
  if (!Object.hasOwn(ZUS_PLN, inputs.zus)) throw new RangeError(`unknown zus ${inputs.zus}`);
  return inputs;
}

/** What tax.js needs for one year. Costs include every ZUS payment, as tax.js expects. */
function taxSettings(inputs, revenueEur, deductibleEur) {
  return {
    taxMode: inputs.taxMode,
    ryczaltPct: inputs.ryczaltPct,
    zus: inputs.zus,
    yearRevenuePln: revenueEur * 12 * inputs.plnPerEur,
    yearCostsPln: deductibleEur * 12 * inputs.plnPerEur + ZUS_PLN[inputs.zus] * 12,
  };
}

function compute(inputs) {
  const pln = inputs.plnPerEur;
  const revenue = inputs.rateEurPerKm * inputs.paidKmPerMonth;
  // emptyShare is a share of ALL driven km, so the paid km are (1 - emptyShare) of them
  const totalKm = inputs.paidKmPerMonth / (1 - inputs.emptyShare);
  const road = inputs.roadEurYear / 12;
  const trip = tripEconomics(
    { totalKm, deadheadKm: totalKm - inputs.paidKmPerMonth, priceEur: revenue, feesEur: road },
    {
      consumptionL100: inputs.consumptionL100,
      fuelPriceEur: inputs.fuelPriceEur,
      wearEurPerKm: inputs.servicePlnPerKm / pln + inputs.otherWearEurPerKm,
    },
  );
  // Depreciation (price less buyout over the term), not a leasing instalment: leasing interest is
  // not modelled, and the down payment is ALSO in startupBudget(), so in cash terms it is counted twice.
  const vehicle = (inputs.vehiclePricePln * (1 - inputs.residualShare)) / inputs.termMonths / pln;
  const insurance =
    (inputs.ocpPlnYear + inputs.ocPlnYear + (inputs.vehiclePricePln * inputs.acPctOfPrice) / 100 + inputs.cargoPlnYear) /
    12 / pln;
  const subscriptions = inputs.exchangeEurMonth + inputs.otherSubscriptionsEurMonth;
  const accountant = inputs.accountantPlnMonth / pln;
  const phone = inputs.phoneEurMonth;
  const tools = (inputs.claudePlnMonth + inputs.internetPlnMonth) / pln;
  const commissions =
    (revenue * inputs.delayedShare * inputs.factoringPct) / 100 +
    (revenue * inputs.safePayClaimShare * inputs.safePayFeePct) / 100;
  const operating =
    trip.fuelEur + trip.wearEur + road + vehicle + insurance + subscriptions + accountant + phone + tools + commissions;
  const s = taxSettings(inputs, revenue, operating);
  const tax = annualTax(s);
  const zus = ZUS_PLN[inputs.zus] / pln;
  const incomeTax = tax.incomeTax / 12 / pln;
  const health = tax.health / 12 / pln;
  const totalCosts = operating + incomeTax + health + zus;
  const net = revenue - totalCosts;
  return {
    revenue,
    totalKm,
    emptyKm: trip.deadheadKm,
    fuel: trip.fuelEur,
    wear: trip.wearEur,
    fuelWear: trip.fuelEur + trip.wearEur,
    emptyKmCost: trip.deadheadCostEur,
    vehicle,
    insurance,
    subscriptions,
    accountant,
    phone,
    tools,
    road: trip.feesEur,
    commissions,
    operating,
    incomeTax,
    health,
    zus,
    totalCosts,
    netMonth: net,
    netYear: net * 12,
    netPerPaidKm: inputs.paidKmPerMonth > 0 ? net / inputs.paidKmPerMonth : 0,
    taxSettings: s,
  };
}

/** One month of the business, EUR. */
export function monthlyModel(inputs) {
  return compute(validateInputs(inputs));
}

/**
 * The smallest value of `key` at which the monthly net turns non-negative. Scans upward
 * first and only then bisects, because ryczałt health steps up at revenue thresholds and
 * the net is therefore not monotone: a pure bisection could land on a later crossing.
 */
function firstCrossing(inputs, key, max, step) {
  const net = (v) => compute({ ...inputs, [key]: v }).netMonth;
  if (net(0) >= 0) return 0;
  let prev = 0;
  for (let v = step; v <= max; v += step) {
    if (net(v) >= 0) {
      let low = prev;
      let high = v;
      for (let i = 0; i < 80; i++) {
        const mid = (low + high) / 2;
        if (net(mid) < 0) low = mid;
        else high = mid;
      }
      return high;
    }
    prev = v;
  }
  return Infinity;
}

/** Paid km a month that break even at the given rate, and the rate that breaks even at the given km. */
export function breakEven(inputs) {
  validateInputs(inputs);
  return {
    paidKmPerMonth: firstCrossing(inputs, 'paidKmPerMonth', 100000, 25),
    rateEurPerKm: firstCrossing(inputs, 'rateEurPerKm', 20, 0.005),
  };
}

/**
 * Cash needed to keep driving while customers pay late, in the case where NOTHING is sold to
 * factoring: the month is recomputed with delayedShare 0, so the factoring commission is not
 * among the costs and the whole revenue waits. `costs`: every monthly cost of that month
 * (fuel, vehicle, insurance, tax, ZUS, SafePay fees) times days / 30, paid before the first
 * invoice is. `receivables`: the whole revenue times days / 30, owed by customers at any moment.
 * `vehicle` is depreciation, not a leasing instalment, so this is not a cash-flow statement.
 */
export function workingCapital(inputs) {
  validateInputs(inputs); // before the override, so a bad delayedShare is still refused
  const m = monthlyModel({ ...inputs, delayedShare: 0 });
  return Object.fromEntries(
    DELAY_DAYS.map((days) => [days, { costs: (m.totalCosts * days) / 30, receivables: (m.revenue * days) / 30 }]),
  );
}

/**
 * One-off spending, EUR, apart for the carriage business and for the aggregator.
 * An item with eur: null was not found in the research.
 */
export function startupBudget(inputs) {
  validateInputs(inputs);
  const pln = inputs.plnPerEur;
  const carriage = [
    { label: 'Первый взнос по лизингу', eur: (inputs.vehiclePricePln * inputs.downPaymentShare) / pln, source: 'B1 (VEHIS 25%), В' },
    { label: 'Регистрация JDG в CEIDG', eur: 0, source: 'B2, В' },
  ];
  if (inputs.gvwAbove2_5t) {
    carriage.push(
      // source: B1.json community_licence_cost_pln (par. 2 ust. 2 and par. 3 ust. 1), evidence: П; wypis about 400 zł, оценка
      { label: 'Zezwolenie + licencja wspólnotowa + wypis', eur: (1000 + 4000 + 400) / pln, source: 'B1, П/оценка' },
      { label: 'Смарт-тахограф G2V2 (без монтажа)', eur: 1000, source: 'B2, В' },
      { label: 'Финансовая устойчивость (требование, не плата)', eur: 1800, source: 'B1, П' },
    );
  }
  const aggregator = [
    { label: 'Хостинг статического сайта', eur: null, source: 'не исследовано' },
    { label: 'Письменное согласие Trans.eu на автоматический доступ', eur: null, source: 'не исследовано' },
  ];
  const sum = (items) => items.reduce((n, i) => n + (i.eur ?? 0), 0);
  return {
    carriage,
    aggregator,
    carriageEur: sum(carriage),
    aggregatorEur: sum(aggregator),
    unknownItems: [...carriage, ...aggregator].filter((i) => i.eur === null).length,
  };
}

/** The monthly result for each value of one input, everything else held. */
export function sensitivity(inputs, key, values) {
  validateInputs(inputs);
  return values.map((value) => {
    const m = monthlyModel({ ...inputs, [key]: value });
    return { value, netMonth: m.netMonth, netYear: m.netYear, revenue: m.revenue, totalCosts: m.totalCosts };
  });
}

/** Net a month for each paid-km row and rate column. */
export function grid(inputs, rates, kms) {
  validateInputs(inputs);
  return kms.map((km) => rates.map((rate) => compute({ ...inputs, rateEurPerKm: rate, paidKmPerMonth: km }).netMonth));
}

/** The three legal regimes for this year, ranked by compareRegimes() in tax.js, with the monthly net under each. */
export function regimes(inputs) {
  const m = monthlyModel(inputs);
  return compareRegimes(m.taxSettings).map((r) => ({
    mode: r.mode,
    taxPlusHealthEurMonth: r.total / 12 / inputs.plnPerEur,
    netMonth: monthlyModel({ ...inputs, taxMode: r.mode }).netMonth,
  }));
}

/**
 * The same scenario driven `totalKm` kilometres in a month, the empty ones included: the paid
 * part is what is left after the scenario's empty share. For "what if the van drives 10 000 km".
 */
export function withTotalKm(inputs, totalKm) {
  validateInputs(inputs);
  if (!Number.isFinite(totalKm) || totalKm < 0) throw new RangeError(`totalKm must be a finite non-negative number, got ${totalKm}`);
  return { ...inputs, paidKmPerMonth: totalKm * (1 - inputs.emptyShare) };
}
