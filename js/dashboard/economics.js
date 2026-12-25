import { roadKmEstimate } from '../geo.js';
import { ZUS_PLN } from './settings.js';
import { healthFixedPln, taxEur } from './tax.js';
import { estimateRoadFees } from './tolls.js';

export function monthlyFixedEur(s) {
  const pln = ZUS_PLN[s.zus] + healthFixedPln(s);
  return (
    s.insuranceEur + s.cargoInsuranceEur + s.licenceEur + s.phoneEur + s.claudeEur + s.internetEur +
    s.exchangeEur + s.accountingEur + s.leasingEur + pln / s.plnPerEur
  );
}

/** The smallest income that leaves nothing negative after costs and tax. */
function breakEven(cost, meals, s) {
  const net = (revenue) => revenue - cost - taxEur({ revenue, deductible: cost - meals }, s).total;
  let low = cost;
  let high = cost * 2 + 1;
  while (net(high) < 0 && high < 1e9) high *= 2;
  if (net(high) < 0) return Infinity; // a tax rate of 100% or more
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (net(mid) < 0) low = mid;
    else high = mid;
  }
  return high;
}

/** Income, net and tax are null until every load has a price. @param overrides {{tollsEur?:number, vignetteEur?:number, ferryEur?:number}} */
export function tripResult(trip, s, overrides = {}) {
  const fees = { ...estimateRoadFees(trip), ...overrides };
  const amortPerKm = Math.max(0, s.vehiclePriceEur - s.residualEur) / s.lifetimeKm;
  const lines = [
    { key: 'fuel', label: 'Топливо', eur: (trip.km * s.consumptionL100 * s.fuelPriceEur) / 100 },
    { key: 'wear', label: 'Шины, масло, ремонт', eur: trip.km * s.wearEurPerKm },
    { key: 'amort', label: 'Амортизация', eur: trip.km * amortPerKm },
    { key: 'tolls', label: 'Платные дороги', eur: fees.tollsEur },
    { key: 'vignette', label: 'Виньетки', eur: fees.vignetteEur },
    { key: 'ferry', label: 'Паромы', eur: fees.ferryEur },
    { key: 'overnight', label: 'Ночлег', eur: trip.nights * s.overnightEur },
    { key: 'parking', label: 'Парковка', eur: trip.nights * s.parkingEur },
    { key: 'meals', label: 'Питание в дороге', eur: trip.nights * s.mealsEur },
    { key: 'fixed', label: 'Доля постоянных расходов (ZUS, здоровье, страховки, биржа)', eur: (monthlyFixedEur(s) / s.workDays) * trip.days },
  ];
  const costEur = lines.reduce((n, l) => n + l.eur, 0);
  const meals = lines.find((l) => l.key === 'meals').eur;
  const breakEvenEur = breakEven(costEur, meals, s);
  // what one kilometre with a customer's load has to bring
  const paidKm = trip.offers.reduce((n, o) => n + roadKmEstimate(o.from, o.to), 0);
  const minRate = paidKm > 0 ? breakEvenEur / paidKm : Infinity;
  const shared = { lines, costEur, breakEvenEur, minRate, days: trip.days };
  if (!trip.offers.every((o) => o.priceEur > 0)) {
    return { ...shared, revenueEur: null, tax: null, taxEur: null, netEur: null, netPerDay: null };
  }
  const revenueEur = trip.offers.reduce((n, o) => n + o.priceEur, 0);
  const tax = taxEur({ revenue: revenueEur, deductible: costEur - meals }, s);
  const netEur = revenueEur - costEur - tax.total;
  return { ...shared, revenueEur, tax, taxEur: tax.total, netEur, netPerDay: netEur / trip.days };
}
