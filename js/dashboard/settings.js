// Every number here is an editable starting value, not data about a particular driver.
export const ZUS_PLN = Object.freeze({ none: 0, preferential: 456.18, full: 1926.76 });
// the social part alone, without the labour fund: what ryczałt takes off the revenue
export const ZUS_SOCIAL_PLN = Object.freeze({ none: 0, preferential: 456.18, full: 1788.29 });
export const TAX_MODES = Object.freeze(['ryczalt', 'liniowy', 'skala', 'custom', 'none']);

export const DEFAULTS = Object.freeze({
  // vehicle
  consumptionL100: 7.5,
  fuelPriceEur: 1.45,
  wearEurPerKm: 0.05,
  vehiclePriceEur: 14000,
  residualEur: 4000,
  lifetimeKm: 200000,
  payloadKg: 900,
  maxLdm: 0.8, // two euro pallets
  // trip
  avgSpeedKmh: 70,
  maxDriveH: 9,
  stopH: 0.5,
  overnightEur: 30,
  parkingEur: 10,
  mealsEur: 15,
  returnToBase: true,
  bufferPct: 15, // added to driving time when there is no live traffic data
  rushMin: 30, // added to a leg that starts or ends in weekday rush hours
  minSlackH: 2, // margin wanted before every deadline
  // tax (Poland, 2026)
  taxMode: 'ryczalt',
  ryczaltPct: 8.5, // payload up to 2 t
  customPct: 10,
  plnPerEur: 4.25,
  zus: 'preferential',
  // what the driver expects from a whole year: brackets and health tiers depend on it
  yearRevenuePln: 120000,
  yearCostsPln: 70000, // without meals, with social ZUS
  // monthly fixed costs, EUR
  insuranceEur: 100,
  cargoInsuranceEur: 30,
  licenceEur: 25,
  phoneEur: 20,
  claudeEur: 21, // Claude Pro 89 zł with VAT at 4,25 zł/€, rounded up
  internetEur: 24, // a Polish mobile plan with EU roaming, about 100 zł; Starlink Roam 100 GB is about 44 € and needs a dish
  exchangeEur: 125,
  accountingEur: 70,
  leasingEur: 0,
  workDays: 20,
});

const POSITIVE = ['lifetimeKm', 'payloadKg', 'maxLdm', 'avgSpeedKmh', 'maxDriveH', 'plnPerEur', 'workDays'];

export function sanitizeSettings(raw = {}) {
  const out = { ...DEFAULTS };
  for (const [key, def] of Object.entries(DEFAULTS)) {
    const value = raw[key];
    if (value === undefined || value === '') continue;
    if (typeof def === 'boolean') out[key] = Boolean(value);
    else if (key === 'taxMode') out[key] = TAX_MODES.includes(value) ? value : def;
    else if (key === 'zus') out[key] = Object.hasOwn(ZUS_PLN, value) ? value : def;
    else {
      const n = Number(value);
      if (Number.isFinite(n) && (POSITIVE.includes(key) ? n > 0 : n >= 0)) out[key] = n;
    }
  }
  return out;
}
