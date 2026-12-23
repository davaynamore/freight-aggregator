import test from 'node:test';
import assert from 'node:assert/strict';
import { planTrip, timeline, legKey } from '../js/dashboard/route.js';
import { timingHazards } from '../js/dashboard/timing.js';
import { parseTomTom } from '../js/dashboard/roads.js';
import { parseRow } from '../js/dashboard/parse.js';
import { DEFAULTS } from '../js/dashboard/settings.js';
import { verdict } from '../js/dashboard/safety.js';

const BASE = { lat: 51.1, lon: 17.0, cc: 'PL', label: 'base' };
const TO = { lat: 52.4, lon: 16.9, cc: 'PL', label: 'to' };
const offer = (over) => ({ id: 'a', from: BASE, to: TO, loadDate: '2026-12-28', unloadDate: '2026-12-28', loadFrom: 8, loadTo: 9, unloadFrom: 14, unloadTo: 17, weightKg: 100, ldm: 0.4, priceEur: 300, ...over });
const NOW = Date.parse('2026-12-23T00:00:00Z') / 3600000;

test('parseRow keeps the times of both windows', () => {
  const o = parseRow('PL 62-080 Jankowice | 23.12, 16:00 - 17:00 | 152 | NL 2988 Ridderkerk | 24.12, 08:30 | 0,84 t, standard | bus | 23.12.2026');
  assert.deepEqual([o.loadFrom, o.loadTo, o.unloadFrom, o.unloadTo], [16, 17, 8.5, 8.5]);
});

test('a delivery that cannot be reached by its hour is not planned', () => {
  assert.ok(planTrip([offer({})], DEFAULTS, BASE));
  assert.equal(planTrip([offer({ unloadFrom: 9, unloadTo: 10 })], DEFAULTS, BASE), null);
});

test('slack is what remains before the deadline, and real road data changes it', () => {
  const plan = planTrip([offer({})], DEFAULTS, BASE);
  assert.ok(plan.minSlackH > 0);
  const jam = new Map([[legKey(BASE, TO), { km: 200, hours: 9.5, traffic: true, delayH: 2 }]]);
  const slow = timeline(plan.stops, DEFAULTS, BASE, jam);
  assert.ok(slow.minSlackH < 0);
  const late = timingHazards(slow, DEFAULTS, { now: NOW, holidays: {} });
  assert.equal(verdict(late), 'danger');
  assert.ok(late.some((h) => h.kind === 'late'));
  assert.ok(late.some((h) => h.kind === 'jam'));
});

test('tight margin, missed departure and holidays are warned about', () => {
  const plan = planTrip([offer({ unloadTo: 14 })], { ...DEFAULTS, bufferPct: 0, rushMin: 0 }, BASE);
  const kinds = (ctx) => timingHazards(plan, { ...DEFAULTS, minSlackH: 12 }, ctx).map((h) => h.kind);
  assert.ok(kinds({ now: NOW, holidays: {} }).includes('tight'));
  assert.ok(kinds({ now: NOW + 24 * 30, holidays: {} }).includes('departed'));
  assert.ok(kinds({ now: NOW, holidays: { PL: [{ date: '2026-12-29', name: 'X' }] } }).includes('holiday'));
});

test('holidays that were not received are not treated as none', () => {
  const plan = planTrip([offer({})], DEFAULTS, BASE);
  assert.equal(verdict(timingHazards(plan, DEFAULTS, { now: NOW, holidays: null })), 'unknown');
});

test('parseTomTom reads distance, time and delay', () => {
  const body = { routes: [{ summary: { lengthInMeters: 150000, travelTimeInSeconds: 7200, trafficDelayInSeconds: 900 } }] };
  assert.deepEqual(parseTomTom(body), { km: 150, hours: 2, delayH: 0.25, traffic: true });
  assert.throws(() => parseTomTom({}));
});
