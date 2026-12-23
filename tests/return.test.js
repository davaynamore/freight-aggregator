import test from 'node:test';
import assert from 'node:assert/strict';
import { regionLoads, returnOutlook } from '../js/dashboard/return.js';
import { DEFAULTS } from '../js/dashboard/settings.js';

const BASE = { lat: 51.1, lon: 17.0, cc: 'PL', label: 'base' };
const FAR = { lat: 43.6, lon: 1.4, cc: 'FR', label: 'Toulouse' };
const plan = (point) => ({ stops: [{ type: 'pickup', point: BASE }, { type: 'delivery', point }] });
const load = (from, to) => ['a', 'b', '2027-01-05', 100, from.lat, from.lon, to.lat, to.lon];
const market = (points, over = {}) => ({ taken: '2026-12-23T00:00:00Z', total: 100, collected: 100, points, ...over });
const level = (point, m) => returnOutlook(plan(point), m, BASE, DEFAULTS).level;

test('only loads that start nearby and lead towards home count', () => {
  const home = load(FAR, BASE);
  const away = load(FAR, { lat: 40.4, lon: -3.7 });
  const elsewhere = load({ lat: 48.8, lon: 2.3 }, BASE);
  const found = regionLoads(FAR, market([home, away, elsewhere]), BASE);
  assert.equal(found.near.length, 2);
  assert.deepEqual(found.homeward, [home]);
});

test('no loads in the region is a danger, a few is a caution, enough is ok', () => {
  assert.equal(level(FAR, market([])), 'danger');
  assert.equal(level(FAR, market([load(FAR, BASE)])), 'caution');
  assert.equal(level(FAR, market(Array(5).fill(load(FAR, BASE)))), 'ok');
});

test('the number of loads in the region is reported', () => {
  const m = market([load(FAR, BASE), load(FAR, { lat: 40.4, lon: -3.7 })]);
  assert.equal(returnOutlook(plan(FAR), m, BASE, DEFAULTS).count, 2);
  assert.equal(returnOutlook(plan(FAR), undefined, BASE, DEFAULTS).count, null);
});

test('plenty of loads that all lead away from home is still a caution', () => {
  assert.equal(level(FAR, market(Array(9).fill(load(FAR, { lat: 40.4, lon: -3.7 })))), 'caution');
});

test('delivering close to home is not a risk, whatever the count', () => {
  assert.equal(level({ lat: 51.5, lon: 17.2 }, market([])), 'ok');
});

test('missing or partial data is never read as "no loads"', () => {
  assert.equal(level(FAR, undefined), 'unknown');
  assert.equal(level(FAR, market([], { collected: 40 })), 'unknown');
});

test('the warning names the empty distance and links to the data behind it', () => {
  const [hazard] = returnOutlook(plan(FAR), market([]), BASE, DEFAULTS).hazards;
  assert.match(hazard.where, /км/);
  assert.match(hazard.url, /^evidence\.html\?back=1&lat=43\.6&lon=1\.4$/);
});

test('a country left out of the market is not checked, never zero', () => {
  const md = { lat: 47, lon: 28.9, cc: 'MD', label: 'Chisinau' };
  const result = returnOutlook(plan(md), market([], { excluded: ['MD'] }), BASE, DEFAULTS);
  assert.equal(result.level, 'unknown');
  assert.equal(result.count, null);
});
