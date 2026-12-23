import test from 'node:test';
import assert from 'node:assert/strict';
import { buildManualLoad, loadManualLoads, saveManualLoads, MANUAL_KEY } from '../js/manual-loads.js';

const berlin = { city: 'Berlin', country: 'DE', lat: 52.52, lon: 13.405 };
const praha = { city: 'Praha', country: 'CZ', lat: 50.075, lon: 14.437 };
const valid = { origin: berlin, destination: praha, weightKg: 900, priceEur: 700, pickupDate: '2026-12-20' };

const fakeStorage = (initial = {}) => {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};

test('buildManualLoad: a valid form becomes a load that matches every body type', () => {
  const { load, error } = buildManualLoad({ ...valid, cargo: '  паллеты ', tollsEur: 25, feesEur: 11 }, 'm1');
  assert.equal(error, undefined);
  assert.equal(load.id, 'm1');
  assert.equal(load.source, 'manual');
  assert.equal(load.cargo, 'паллеты');
  assert.deepEqual([load.tollsEur, load.feesEur], [25, 11]);
  assert.deepEqual(load.vehicleTypes, ['van', 'box', 'curtain']);
});

test('buildManualLoad: each bad field is named, and tolls/fees default to 0', () => {
  const bad = (patch) => buildManualLoad({ ...valid, ...patch }, 'x').error;
  assert.equal(bad({ origin: null }), 'origin');
  assert.equal(bad({ origin: { ...berlin, country: '' } }), 'origin');
  assert.equal(bad({ destination: { ...praha, lat: NaN } }), 'destination');
  assert.equal(bad({ weightKg: 0 }), 'weight');
  assert.equal(bad({ weightKg: NaN }), 'weight');
  assert.equal(bad({ priceEur: -5 }), 'price');
  assert.equal(bad({ pickupDate: '20.12.2026' }), 'date');
  assert.equal(bad({ tollsEur: -1 }), 'tolls');
  assert.equal(bad({ deadheadTollsEur: -3 }), 'deadheadTolls');
  assert.equal(bad({ feesEur: NaN }), 'fees');
  const ok = buildManualLoad(valid, 'x').load;
  assert.deepEqual([ok.tollsEur, ok.deadheadTollsEur, ok.feesEur], [0, 0, 0]);
});

test('save then load round-trips through storage', () => {
  const s = fakeStorage();
  const a = buildManualLoad({ ...valid, tollsEur: 12, deadheadTollsEur: 7 }, 'a').load;
  assert.equal(a.deadheadTollsEur, 7);
  const b = buildManualLoad({ ...valid, priceEur: 300 }, 'b').load;
  assert.equal(saveManualLoads(s, [a, b]), true);
  assert.ok(s.data[MANUAL_KEY]);
  assert.deepEqual(loadManualLoads(s), [a, b]);
});

test('loadManualLoads: corrupted, wrong-shaped or partly invalid storage degrades safely', () => {
  assert.deepEqual(loadManualLoads(fakeStorage()), []);
  assert.deepEqual(loadManualLoads(fakeStorage({ [MANUAL_KEY]: '{not json' })), []);
  assert.deepEqual(loadManualLoads(fakeStorage({ [MANUAL_KEY]: '{"a":1}' })), []);
  const good = buildManualLoad(valid, 'good').load;
  const mixed = [good, { id: 'bad', origin: null }, null, 5, { ...good, id: 7 }, { ...good, id: 'neg', weightKg: -1 }];
  assert.deepEqual(loadManualLoads(fakeStorage({ [MANUAL_KEY]: JSON.stringify(mixed) })), [good]);
  assert.deepEqual(loadManualLoads(null), []);
});

test('saveManualLoads reports a failing storage instead of throwing', () => {
  const full = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  assert.equal(saveManualLoads(full, []), false);
});

test('payment labels: default to off, are kept when set, and survive storage', () => {
  const plain = buildManualLoad(valid, 'a').load;
  assert.deepEqual([plain.safePay, plain.quickPay], [false, false]);
  const labelled = buildManualLoad({ ...valid, safePay: true, quickPay: true }, 'b').load;
  assert.deepEqual([labelled.safePay, labelled.quickPay], [true, true]);
  assert.equal(buildManualLoad({ ...valid, safePay: 'true' }, 'c').load.safePay, false); // not a boolean
  const storage = fakeStorage();
  saveManualLoads(storage, [labelled, plain]);
  const back = loadManualLoads(storage);
  assert.deepEqual(back.map((l) => [l.safePay, l.quickPay]), [[true, true], [false, false]]);
});
