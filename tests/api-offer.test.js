import test from 'node:test';
import assert from 'node:assert/strict';
import { fromApi } from '../js/dashboard/api-offer.js';

const spot = (type, country, from, to) => ({
  address: { locality: 'Brno', postal_code: '621 00', country },
  at: { latitude: 49.2, longitude: 16.5 },
  operations: [{ type, from, to }],
});
const raw = (over = {}) => ({
  distanceM: 666000, tonnes: 0.5, ldm: null, bodies: ['9_curtainsider'], loading: [], other: [], temperature: null,
  spots: [
    spot('loading', '14_czech_republic', '2026-12-29T07:00:00+01:00', '2026-12-29T14:00:00+01:00'),
    spot('unloading', '21_germany', '2026-12-30T08:30:00+01:00', '2026-12-30T16:00:00+01:00'),
  ],
  ...over,
});

test('an exchange offer is read with its places, windows and load', () => {
  const o = fromApi(raw());
  assert.deepEqual(o.from, { label: 'CZ 621 00 Brno', cc: 'CZ', lat: 49.2, lon: 16.5 });
  assert.equal(o.to.cc, 'DE');
  assert.deepEqual([o.loadDate, o.unloadDate, o.loadFrom, o.loadTo, o.unloadFrom], ['2026-12-29', '2026-12-30', 7, 14, 8.5]);
  assert.deepEqual([o.weightKg, o.ldm, o.km], [500, null, 666]);
  assert.deepEqual([o.fridgeOnly, o.tailLift, o.adr], [false, false, false]);
});

test('special equipment is flagged only when the load cannot do without it', () => {
  assert.equal(fromApi(raw({ bodies: ['1_cooler', '2_isotherm'] })).fridgeOnly, true);
  assert.equal(fromApi(raw({ bodies: ['1_cooler', '8_standard_tent'] })).fridgeOnly, false);
  const o = fromApi(raw({ other: ['3_lift', '7_adr'] }));
  assert.deepEqual([o.tailLift, o.adr], [true, true]);
});

test('an offer with an unknown country or no places is skipped', () => {
  assert.equal(fromApi(raw({ spots: [] })), null);
  assert.equal(fromApi(raw({ spots: [spot('loading', '999_nowhere', 'x', 'y'), spot('unloading', '21_germany', 'x', 'y')] })), null);
});
