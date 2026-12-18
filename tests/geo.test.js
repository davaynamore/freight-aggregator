import test from 'node:test';
import assert from 'node:assert/strict';
import { haversineKm, roadKmEstimate, ROAD_FACTOR } from '../js/geo.js';

const berlin = { lat: 52.52, lon: 13.405 };
const paris = { lat: 48.857, lon: 2.352 };

test('haversine: Berlin-Paris is about 878 km (known reference)', () => {
  const km = haversineKm(berlin, paris);
  assert.ok(km > 870 && km < 886, `got ${km}`);
});

test('haversine: zero for identical points and symmetric', () => {
  assert.equal(haversineKm(berlin, berlin), 0);
  assert.equal(haversineKm(berlin, paris), haversineKm(paris, berlin));
});

test('roadKmEstimate scales the straight line by ROAD_FACTOR', () => {
  assert.ok(Math.abs(roadKmEstimate(berlin, paris) - haversineKm(berlin, paris) * ROAD_FACTOR) < 1e-9);
});
