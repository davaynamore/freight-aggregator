// Trip economics: income, cost and profit, each also per driven kilometre.
// Pure functions (no DOM, no storage) so they are unit-tested.

/**
 * Starting values, all editable by the driver. They are assumptions, not data:
 * 10 l/100 km for a loaded 3.5 t diesel van, 1.70 EUR/l, and 0.10 EUR/km for tyres,
 * oil and servicing. Each driver should enter their own.
 */
export const DEFAULT_COSTS = Object.freeze({
  consumptionL100: 10,
  fuelPriceEur: 1.7,
  wearEurPerKm: 0.1,
});

const nonNegative = (value, fallback) => {
  if (value === '' || value == null) return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** A blank, negative or non-numeric field falls back to the default instead of poisoning the maths. */
export function sanitizeCosts(raw = {}) {
  return {
    consumptionL100: nonNegative(raw.consumptionL100, DEFAULT_COSTS.consumptionL100),
    fuelPriceEur: nonNegative(raw.fuelPriceEur, DEFAULT_COSTS.fuelPriceEur),
    wearEurPerKm: nonNegative(raw.wearEurPerKm, DEFAULT_COSTS.wearEurPerKm),
  };
}

/**
 * @param {{totalKm:number, priceEur:number, tollsEur?:number, feesEur?:number}} trip
 *   totalKm is EVERYTHING driven: the empty run to pickup plus the loaded leg.
 *   tollsEur: toll roads. feesEur: vignettes, ferries, parking and similar fixed fees.
 * @param {{consumptionL100:number, fuelPriceEur:number, wearEurPerKm:number}} costs
 */
export function tripEconomics({ totalKm, priceEur, tollsEur = 0, feesEur = 0 }, costs = DEFAULT_COSTS) {
  const km = totalKm > 0 ? totalKm : 0;
  const fuelL = (km * costs.consumptionL100) / 100;
  const fuelEur = fuelL * costs.fuelPriceEur;
  const wearEur = km * costs.wearEurPerKm;
  const costEur = fuelEur + wearEur + tollsEur + feesEur;
  const profitEur = priceEur - costEur;
  const perKm = (x) => (km > 0 ? x / km : 0);
  return {
    totalKm: km,
    fuelL,
    fuelEur,
    wearEur,
    tollsEur,
    feesEur,
    costEur,
    costPerKm: perKm(costEur),
    incomeEur: priceEur,
    incomePerKm: perKm(priceEur),
    profitEur,
    profitPerKm: perKm(profitEur),
  };
}
