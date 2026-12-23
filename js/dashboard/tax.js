// Polish taxes of a one-person business, rules of 2026, figures from accounting
// sites rather than the acts themselves. A trip carries its share of the year the
// driver expects. Not modelled: VAT, joint filing, reliefs, other income.
import { ZUS_SOCIAL_PLN } from './settings.js';

const HEALTH_MIN_PLN = 432.54; // liniowy and skala, a month
const RYCZALT_HEALTH = [[60000, 498.35], [300000, 830.58], [Infinity, 1495.04]]; // by yearly revenue
const LINEAR_DEDUCTION_MAX = 14100; // health that may be deducted under liniowy, a year
const SCALE = { limit: 120000, low: 0.12, high: 0.32, relief: 3600 }; // relief = 30 000 zł tax free

const social = (s) => ZUS_SOCIAL_PLN[s.zus] * 12;

/** The part of the health contribution that is paid whatever the income, a month. */
export function healthFixedPln(s) {
  if (s.taxMode === 'liniowy' || s.taxMode === 'skala') return HEALTH_MIN_PLN;
  if (s.taxMode !== 'ryczalt') return 0;
  return RYCZALT_HEALTH.find(([limit]) => s.yearRevenuePln - social(s) <= limit)[1];
}

/** @returns {{incomeTax:number, health:number, total:number}} a year, zł. Costs include social ZUS. */
export function annualTax(s) {
  const revenue = s.yearRevenuePln;
  const income = Math.max(0, revenue - s.yearCostsPln);
  const make = (incomeTax, health) => ({ incomeTax, health, total: incomeTax + health });
  switch (s.taxMode) {
    case 'ryczalt': {
      const health = healthFixedPln(s) * 12;
      // social contributions and half of the health ones are taken off the revenue
      return make((Math.max(0, revenue - social(s) - health / 2) * s.ryczaltPct) / 100, health);
    }
    case 'liniowy': {
      const health = Math.max(income * 0.049, HEALTH_MIN_PLN * 12);
      return make(Math.max(0, income - Math.min(health, LINEAR_DEDUCTION_MAX)) * 0.19, health);
    }
    case 'skala': {
      const tax = Math.min(income, SCALE.limit) * SCALE.low + Math.max(0, income - SCALE.limit) * SCALE.high;
      return make(Math.max(0, tax - SCALE.relief), Math.max(income * 0.09, HEALTH_MIN_PLN * 12));
    }
    case 'custom':
      return make((income * s.customPct) / 100, 0);
    default:
      return make(0, 0);
  }
}

/** The three legal regimes for the same year, cheapest first. */
export const compareRegimes = (s) =>
  ['ryczalt', 'liniowy', 'skala']
    .map((mode) => ({ mode, ...annualTax({ ...s, taxMode: mode }) }))
    .sort((a, b) => a.total - b.total);

/** Tax of one trip. The fixed health contribution is not here: it is a monthly cost. */
export function taxEur({ revenue, deductible }, s) {
  const profit = Math.max(0, revenue - deductible);
  const make = (incomeTax, health = 0) => ({ incomeTax, health, total: incomeTax + health });
  const year = annualTax(s);
  if (s.taxMode === 'ryczalt') {
    const share = s.yearRevenuePln > 0 ? year.incomeTax / s.yearRevenuePln : s.ryczaltPct / 100;
    return make(revenue * share);
  }
  if (s.taxMode === 'custom') return make((profit * s.customPct) / 100);
  const income = s.yearRevenuePln - s.yearCostsPln;
  if (s.taxMode === 'none' || income <= 0) return make(0);
  const aboveMinimum = year.health - healthFixedPln(s) * 12;
  return make((profit * year.incomeTax) / income, (profit * aboveMinimum) / income);
}
