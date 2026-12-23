import { ZUS_PLN } from './settings.js';
import { taxEur } from './tax.js';
import { estimateRoadFees } from './tolls.js';

export function monthlyFixedEur(s) {
  const pln = ZUS_PLN[s.zus] + (s.taxMode === 'ryczalt' ? s.healthRyczaltPln : 0);
  return (
    s.insuranceEur + s.cargoInsuranceEur + s.licenceEur + s.phoneEur +
    s.exchangeEur + s.accountingEur + s.leasingEur + pln / s.plnPerEur
  );
}

/** @param overrides {{tollsEur?:number, vignetteEur?:number, ferryEur?:number}} */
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
    { key: 'fixed', label: 'Доля постоянных расходов (ZUS, страховки, биржа)', eur: (monthlyFixedEur(s) / s.workDays) * trip.days },
  ];
  const revenueEur = trip.offers.reduce((n, o) => n + o.priceEur, 0);
  const costEur = lines.reduce((n, l) => n + l.eur, 0);
  const meals = lines.find((l) => l.key === 'meals').eur;
  const tax = taxEur({ revenue: revenueEur, deductible: costEur - meals }, s);
  const netEur = revenueEur - costEur - tax.total;
  return { lines, revenueEur, costEur, tax, taxEur: tax.total, netEur, netPerDay: netEur / trip.days, days: trip.days };
}
