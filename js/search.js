import { roadKmEstimate } from './geo.js';

/**
 * Maximum PAYLOAD of the vehicle class, in kg. The 3.5 t in "vans up to 3.5 t" is the
 * gross vehicle mass (van plus load), so the load itself is far smaller. 1600 kg is the
 * top of the class (best 3.5 t panel vans publish 1.6 t: Ford Transit up to 1646 kg,
 * Fiat Ducato 1605 kg, Renault Master about 1610 kg); smaller vans carry less and the
 * driver lowers the filter.
 */
export const DEFAULT_MAX_WEIGHT_KG = 1600;

export const SORTS = {
  eurPerKm: (a, b) => b.eurPerKm - a.eurPerKm,
  deadhead: (a, b) => (a.deadheadKm ?? Infinity) - (b.deadheadKm ?? Infinity),
  price: (a, b) => b.priceEur - a.priceEur,
  date: (a, b) => a.pickupDate.localeCompare(b.pickupDate),
};

/**
 * Adds derived numbers to a load. `deadheadKm` is null while the driver
 * position is unknown; `eurPerKm` is then computed over the loaded leg only.
 */
export function enrich(load, driver) {
  const deadheadKm = driver ? roadKmEstimate(driver, load.origin) : null;
  const loadedKm = load.distanceKm ?? roadKmEstimate(load.origin, load.destination);
  const totalKm = (deadheadKm ?? 0) + loadedKm;
  return {
    ...load,
    deadheadKm,
    loadedKm,
    eurPerKm: totalKm > 0 ? load.priceEur / totalKm : 0,
  };
}

/**
 * @param {object[]} loads
 * @param {{lat:number, lon:number}|null} driver
 * @param {object} filters
 *   maxWeightKg, radiusKm (null = off; ignored without a driver position),
 *   fromCountry, toCountry, minPriceEur, vehicle, sort
 */
export function filterAndRank(loads, driver, filters = {}) {
  const {
    maxWeightKg = DEFAULT_MAX_WEIGHT_KG,
    radiusKm = null,
    fromCountry = '',
    toCountry = '',
    minPriceEur = 0,
    vehicle = '',
    sort = 'eurPerKm',
  } = filters;

  const out = [];
  for (const load of loads) {
    if (load.weightKg > maxWeightKg) continue;
    if (fromCountry && load.origin.country !== fromCountry) continue;
    if (toCountry && load.destination.country !== toCountry) continue;
    if (load.priceEur < minPriceEur) continue;
    if (vehicle && !load.vehicleTypes.includes(vehicle)) continue;

    const item = enrich(load, driver);
    if (driver && radiusKm !== null && item.deadheadKm > radiusKm) continue;
    out.push(item);
  }
  // Without a driver position "deadhead" has nothing to sort by: fall back.
  const cmp = SORTS[!driver && sort === 'deadhead' ? 'eurPerKm' : sort] ?? SORTS.eurPerKm;
  return out.sort(cmp);
}
