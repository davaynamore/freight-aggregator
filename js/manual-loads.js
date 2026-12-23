// Loads the driver typed in after finding them on an exchange. Stored in the
// browser only; nothing is read from any exchange.

import { readJson, writeJson } from './storage.js';

export const MANUAL_KEY = 'fa.manualLoads';

const isPlace = (p) =>
  Boolean(p) &&
  typeof p.city === 'string' &&
  p.city.trim() !== '' &&
  typeof p.country === 'string' &&
  p.country.trim() !== '' &&
  Number.isFinite(p.lat) &&
  Number.isFinite(p.lon);

const isMoney = (n) => Number.isFinite(n) && n >= 0;

/**
 * Validates the form values and returns the Load, or the name of the first bad field.
 * A manual load does not know its body type, so it matches every body-type filter.
 * @returns {{load: object} | {error: 'origin'|'destination'|'weight'|'price'|'date'|'tolls'|'deadheadTolls'|'fees'}}
 */
export function buildManualLoad(input, id) {
  if (!isPlace(input.origin)) return { error: 'origin' };
  if (!isPlace(input.destination)) return { error: 'destination' };
  if (!(Number.isFinite(input.weightKg) && input.weightKg > 0)) return { error: 'weight' };
  if (!(Number.isFinite(input.priceEur) && input.priceEur > 0)) return { error: 'price' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.pickupDate ?? '')) return { error: 'date' };
  const tollsEur = input.tollsEur ?? 0;
  const feesEur = input.feesEur ?? 0;
  const deadheadTollsEur = input.deadheadTollsEur ?? 0;
  if (!isMoney(tollsEur)) return { error: 'tolls' };
  if (!isMoney(deadheadTollsEur)) return { error: 'deadheadTolls' };
  if (!isMoney(feesEur)) return { error: 'fees' };
  return {
    load: {
      id,
      source: 'manual',
      origin: { ...input.origin },
      destination: { ...input.destination },
      pickupDate: input.pickupDate,
      weightKg: input.weightKg,
      vehicleTypes: ['van', 'box', 'curtain'],
      cargo: (input.cargo ?? '').trim(),
      priceEur: input.priceEur,
      tollsEur,
      deadheadTollsEur,
      feesEur,
      // Payment-guarantee labels the exchange shows on the offer. Typed in, never verified.
      safePay: input.safePay === true,
      quickPay: input.quickPay === true,
    },
  };
}

/** Stored data is untrusted (hand-edited, older version): keep only what still validates. */
export function loadManualLoads(storage) {
  const raw = readJson(storage, MANUAL_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((l) => {
    if (!l || typeof l.id !== 'string') return [];
    const built = buildManualLoad(
      {
        origin: l.origin,
        destination: l.destination,
        weightKg: l.weightKg,
        priceEur: l.priceEur,
        pickupDate: l.pickupDate,
        cargo: typeof l.cargo === 'string' ? l.cargo : '',
        tollsEur: l.tollsEur,
        deadheadTollsEur: l.deadheadTollsEur,
        feesEur: l.feesEur,
        safePay: l.safePay,
        quickPay: l.quickPay,
      },
      l.id,
    );
    return built.load ? [built.load] : [];
  });
}

export function saveManualLoads(storage, loads) {
  return writeJson(storage, MANUAL_KEY, loads);
}
