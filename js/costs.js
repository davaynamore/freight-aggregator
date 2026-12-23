// Trip economics: income, cost and profit, each also per driven kilometre.
// Pure functions (no DOM, no storage) so they are unit-tested.

import { DEFAULTS } from './dashboard/settings.js';

/**
 * Starting values, all editable by the driver, shared with the dashboard. They are
 * assumptions, not data. Each driver should enter their own.
 */
export const DEFAULT_COSTS = Object.freeze({
  consumptionL100: DEFAULTS.consumptionL100,
  fuelPriceEur: DEFAULTS.fuelPriceEur,
  wearEurPerKm: DEFAULTS.wearEurPerKm,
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
 * @param {{totalKm:number, deadheadKm?:number, priceEur:number, tollsEur?:number,
 *   deadheadTollsEur?:number, feesEur?:number}} trip
 *   totalKm is EVERYTHING driven: the empty run to pickup (deadheadKm, a part of totalKm)
 *   plus the loaded leg. tollsEur: toll roads with the load. deadheadTollsEur: toll roads
 *   on the way to pickup. feesEur: vignettes, ferries, parking and similar fixed fees.
 * @param {{consumptionL100:number, fuelPriceEur:number, wearEurPerKm:number}} costs
 */
export function tripEconomics(
  { totalKm, deadheadKm = 0, priceEur, tollsEur = 0, deadheadTollsEur = 0, feesEur = 0 },
  costs = DEFAULT_COSTS,
) {
  const km = totalKm > 0 ? totalKm : 0;
  const emptyKm = deadheadKm > 0 ? Math.min(deadheadKm, km) : 0;
  const runningEurPerKm = (costs.consumptionL100 / 100) * costs.fuelPriceEur + costs.wearEurPerKm;
  const deadheadCostEur = emptyKm * runningEurPerKm + deadheadTollsEur;
  const fuelL = (km * costs.consumptionL100) / 100;
  const fuelEur = fuelL * costs.fuelPriceEur;
  const wearEur = km * costs.wearEurPerKm;
  const costEur = fuelEur + wearEur + tollsEur + deadheadTollsEur + feesEur;
  const profitEur = priceEur - costEur;
  const perKm = (x) => (km > 0 ? x / km : 0);
  return {
    totalKm: km,
    fuelL,
    fuelEur,
    wearEur,
    tollsEur,
    deadheadTollsEur,
    feesEur,
    deadheadKm: emptyKm,
    deadheadCostEur,
    costEur,
    costPerKm: perKm(costEur),
    incomeEur: priceEur,
    incomePerKm: perKm(priceEur),
    profitEur,
    profitPerKm: perKm(profitEur),
  };
}
