// Will there be a load home from where the trip ends? Counts what the exchange
// offers in that region. Offer dates are ignored: loads for later days are not
// posted yet, so this measures how often the region has work, not a booking.
import { roadKmEstimate } from '../geo.js';

export const RADIUS_KM = 100;
const ENOUGH = 5;
const NEAR_HOME_KM = 150;
const HOMEWARD = 0.67; // the load must cover at least a third of the way home
const COMPLETE = 0.9;

/** A market point is [fromLabel, toLabel, loadDate, kg, fromLat, fromLon, toLat, toLon]. */
export function regionLoads(point, market, base) {
  const home = roadKmEstimate(point, base);
  const near = market.points.filter((p) => roadKmEstimate({ lat: p[4], lon: p[5] }, point) <= RADIUS_KM);
  return { near, homeward: near.filter((p) => roadKmEstimate({ lat: p[6], lon: p[7] }, base) < home * HOMEWARD) };
}

const hazard = (level, text, advice, extra) => ({ level, kind: 'return', text, advice, source: 'грузы на бирже', ...extra });

/** @returns {{level: string, count: number|null, hazards: object[]}} count of loads starting in the region */
export function returnOutlook(plan, market, base, s) {
  const last = plan.stops.findLast((st) => st.type === 'delivery').point;
  const km = roadKmEstimate(last, base);
  const cost = km * ((s.consumptionL100 / 100) * s.fuelPriceEur + s.wearEurPerKm);
  const where = `${last.label}: пустыми до дома ~${Math.round(km)} км ≈ ${Math.round(cost)} € топлива и износа`;
  const skipped = market?.excluded?.includes(last.cc);
  const found = market && !skipped ? regionLoads(last, market, base) : null;
  const count = found ? found.near.length : null;
  const out = (h) => ({ level: h.level === 'info' ? 'ok' : h.level, count, hazards: [h] });

  if (!found) {
    const text = skipped ? `Грузы из ${last.cc} не считаются: страна вне расчёта (таможня)` : 'Грузы в регионе не проверены';
    return out(hazard('unknown', text, 'Считайте, что назад поедете пустыми.', { where }));
  }

  const { homeward } = found;
  const text = `Заявок в ${RADIUS_KM} км: ${count}, из них в сторону дома: ${homeward.length}`;
  const extra = { where, url: `evidence.html?back=1&lat=${last.lat}&lon=${last.lon}` };
  if (km <= NEAR_HOME_KM) return out(hazard('info', text, 'Выгрузка рядом с домом: пустой пробег небольшой.', extra));
  if (count >= ENOUGH && homeward.length) return out(hazard('info', text, 'Всё равно договоритесь об обратном грузе до выезда.', extra));
  if (market.collected < market.total * COMPLETE) {
    return out(hazard('unknown', `${text}. Список биржи собран не полностью`, 'Малое число здесь не значит, что грузов нет. Проверьте на бирже.', extra));
  }
  if (!count) return out(hazard('danger', text, 'Берите, только если цена окупает пустую дорогу назад.', extra));
  return out(hazard('caution', text, 'Найдите обратный груз до того, как брать этот заказ.', extra));
}
