import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FILTERS, sanitizeFilters, allowedOffer, allowedPoint, hiddenTrip } from '../js/dashboard/filters.js';

const all = { ...DEFAULT_FILTERS, fridge: false, lift: false, adr: false };

test('loads that need a fridge body or a tail lift are hidden by default', () => {
  assert.equal(allowedOffer({ fridgeOnly: true }, DEFAULT_FILTERS), false);
  assert.equal(allowedOffer({ tailLift: true }, DEFAULT_FILTERS), false);
  assert.equal(allowedOffer({}, DEFAULT_FILTERS), true);
  assert.equal(allowedOffer({ fridgeOnly: true, tailLift: true }, all), true);
});

test('market points obey the same filters', () => {
  const point = (flags) => ['a', 'b', 'd', 1, 0, 0, 0, 0, flags];
  assert.equal(allowedPoint(point('f'), DEFAULT_FILTERS), false);
  assert.equal(allowedPoint(point('l'), DEFAULT_FILTERS), false);
  assert.equal(allowedPoint(point(''), DEFAULT_FILTERS), true);
  assert.equal(allowedPoint(point('fl'), all), true);
});

test('risky trips are shown unless the user hides that risk', () => {
  const row = { safety: { level: 'danger' }, timing: { level: 'ok' }, back: { level: 'danger' } };
  assert.equal(hiddenTrip(row, DEFAULT_FILTERS), false);
  assert.equal(hiddenTrip(row, { ...DEFAULT_FILTERS, danger: true }), true);
  assert.equal(hiddenTrip(row, { ...DEFAULT_FILTERS, late: true }), false);
  assert.equal(hiddenTrip(row, { ...DEFAULT_FILTERS, empty: true }), true);
});

test('stored filters are cleaned', () => {
  assert.deepEqual(sanitizeFilters(null), DEFAULT_FILTERS);
  assert.deepEqual(sanitizeFilters({ fridge: false, lift: 'x', junk: true }), { ...DEFAULT_FILTERS, fridge: false });
});
