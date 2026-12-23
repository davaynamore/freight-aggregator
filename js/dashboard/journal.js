// Trips really taken: what was expected against what came out. Pure functions.
import { taxEur } from './tax.js';

const lineEur = (result, key) => result.lines.find((l) => l.key === key)?.eur ?? 0;

export const journalEntry = ({ label, takenAt, payDays, plan, result }) => ({
  id: `${takenAt}|${label}`, label, takenAt, payDays,
  estimate: {
    km: plan.km, revenueEur: result.revenueEur, costEur: result.costEur, taxEur: result.taxEur, netEur: result.netEur, breakEvenEur: result.breakEvenEur,
    fuelEur: lineEur(result, 'fuel'), mealsEur: lineEur(result, 'meals'),
  },
  actual: {},
});

/** Null until the money really received is known. */
export function actualResult({ estimate, actual }, s) {
  const { revenueEur, fuelL, km, extraEur } = actual;
  if (!(revenueEur > 0)) return null;
  const fuelEur = fuelL > 0 ? fuelL * s.fuelPriceEur : estimate.fuelEur;
  const costEur = estimate.costEur - estimate.fuelEur + fuelEur + (extraEur > 0 ? extraEur : 0);
  const tax = taxEur({ revenue: revenueEur, deductible: costEur - estimate.mealsEur }, s).total;
  const netEur = revenueEur - costEur - tax;
  return { revenueEur, costEur, taxEur: tax, netEur, diffEur: estimate.netEur === null ? null : netEur - estimate.netEur, consumption: fuelL > 0 && km > 0 ? (fuelL / km) * 100 : null };
}
