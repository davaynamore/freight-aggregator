import test from 'node:test';
import assert from 'node:assert/strict';
import { routeSamples, routeCountries, weatherHazards, eventHazards, countryHazards, warningHazards, verdict } from '../js/dashboard/safety.js';
import { planTrip } from '../js/dashboard/route.js';
import { DEFAULTS } from '../js/dashboard/settings.js';

const BASE = { lat: 51.1, lon: 17.0, cc: 'PL', label: 'PL Wrocław' };
const offer = { id: 'a', from: BASE, to: { lat: 48.9, lon: 2.4, cc: 'FR', label: 'FR Paris' }, loadDate: '2026-12-28', unloadDate: '2026-12-30', weightKg: 100, ldm: 0.4, priceEur: 900 };
const day = (over) => ({ tMin: 5, tMax: 8, rainMm: 0, snowCm: 0, gustKmh: 20, code: 1, ...over });
const point = { lat: 51, lon: 15, date: '2026-12-28', where: 'x' };
const kinds = (list) => list.map((h) => `${h.level}:${h.kind}`);

test('samples cover the whole route with a date for every point', () => {
  const trip = planTrip([offer], DEFAULTS, BASE);
  const pts = routeSamples(trip);
  assert.ok(pts.length > 10);
  assert.ok(pts.every((p) => /^\d{4}-\d\d-\d\d$/.test(p.date)));
  assert.equal(pts[0].date <= '2026-12-28', true);
  assert.ok(pts.at(-1).date >= '2026-12-30');
});

test('countries include the ones only driven through', () => {
  const trip = planTrip([offer], DEFAULTS, BASE);
  assert.deepEqual(routeCountries(trip).sort(), ['DE', 'FR', 'PL']);
});

test('weather: thresholds', () => {
  const run = (d) => kinds(weatherHazards([point], [{ '2026-12-28': day(d) }]));
  assert.deepEqual(run({}), []);
  assert.deepEqual(run({ code: 66 }), ['danger:freezing-rain']);
  assert.deepEqual(run({ tMin: -2, rainMm: 3 }), ['caution:ice']);
  assert.deepEqual(run({ snowCm: 25 }), ['danger:snow']);
  assert.deepEqual(run({ gustKmh: 80 }), ['caution:wind']);
  assert.deepEqual(run({ rainMm: 70 }), ['danger:rain']);
  assert.deepEqual(run({ tMax: 36, gustKmh: 45 }), ['caution:fire-weather']);
});

test('weather: a date without a forecast is reported, never treated as fine', () => {
  assert.deepEqual(kinds(weatherHazards([point], [{}])), ['unknown:no-forecast']);
  assert.deepEqual(kinds(weatherHazards([point], null)), ['unknown:no-forecast']);
});

test('disasters count only near the route and while current', () => {
  const ev = { type: 'WF', level: 'Red', lat: 51.2, lon: 15.2, name: 'Fire', url: '', until: '2026-12-27' };
  assert.deepEqual(kinds(eventHazards([point], [ev])), ['danger:WF']);
  assert.deepEqual(eventHazards([point], [{ ...ev, lat: 40 }]), []);
  assert.deepEqual(eventHazards([point], [{ ...ev, until: '2026-11-01' }]), []);
  assert.deepEqual(kinds(eventHazards([point], null)), ['unknown:no-events']);
});

test('travel warnings: full is danger, partial is caution, missing data is unknown', () => {
  const adv = { PL: { full: false, partial: false }, UA: { full: true }, EG: { partial: true } };
  assert.deepEqual(kinds(countryHazards(['PL', 'UA', 'EG'], adv)), ['danger:conflict', 'caution:conflict']);
  assert.deepEqual(kinds(countryHazards(['XX'], adv)), ['unknown:no-advisory']);
  assert.deepEqual(kinds(countryHazards(['PL'], null)), ['unknown:no-advisory']);
});

test('official warnings: only for the days and countries of the route', () => {
  const w = { cc: 'PL', red: true, event: 'Flood', area: 'Dolny Śląsk', from: '2026-12-27', to: '2026-12-29' };
  assert.deepEqual(kinds(warningHazards([point], ['PL'], [w])), ['caution:official']);
  assert.deepEqual(warningHazards([point], ['DE'], [w]), []);
  assert.deepEqual(warningHazards([{ ...point, date: '2027-01-05' }], ['PL'], [w]), []);
});

test('verdict: the worst wins, and unknown is worse than fine', () => {
  assert.equal(verdict([]), 'ok');
  assert.equal(verdict([{ level: 'unknown' }]), 'unknown');
  assert.equal(verdict([{ level: 'unknown' }, { level: 'caution' }]), 'caution');
  assert.equal(verdict([{ level: 'caution' }, { level: 'danger' }]), 'danger');
});

test('the UK advice used for Germany maps to the same levels', async () => {
  const { fromUkStatus } = await import('../js/dashboard/safety-sources.js');
  assert.deepEqual(fromUkStatus([]), { full: false, partial: false, parts: false });
  assert.deepEqual(fromUkStatus(['avoid_all_travel_to_whole_country']), { full: true, partial: false, parts: false });
  assert.deepEqual(fromUkStatus(['avoid_all_travel_to_parts']), { full: true, partial: false, parts: true });
  assert.deepEqual(fromUkStatus(['avoid_all_but_essential_travel_to_parts']), { full: false, partial: true, parts: false });
});

test('every hazard says what to do and links to its source', () => {
  const list = [
    ...weatherHazards([point], [{ '2026-12-28': day({ tMin: -2, rainMm: 3 }) }]),
    ...weatherHazards([point], null),
    ...eventHazards([point], [{ type: 'FL', level: 'Orange', lat: 51, lon: 15, name: 'Flood', url: 'https://www.gdacs.org/report.aspx?eventid=1', until: '2026-12-27' }]),
    ...countryHazards(['UA', 'DE'], { UA: { full: true }, DE: { partial: true } }),
    ...warningHazards([point], ['PL'], [{ cc: 'PL', red: true, event: 'Flood', area: 'A', from: '2026-12-27', to: '2026-12-29' }]),
  ];
  assert.equal(list.length, 6);
  for (const h of list) {
    assert.ok(h.advice?.length > 20, h.kind);
    assert.ok(/^(https:\/\/|evidence\.html\?)/.test(h.url ?? ''), h.kind);
  }
  assert.match(list.find((h) => h.text.startsWith('DE')).url, /gov\.uk.*germany/);
});

test('the same danger on several days is listed once', async () => {
  const { groupHazards } = await import('../js/dashboard/safety.js');
  const ice = (date) => ({ level: 'caution', kind: 'ice', text: 'Ice', where: 'A → B', date });
  const out = groupHazards([ice('2026-12-29'), ice('2026-12-28'), { level: 'danger', kind: 'snow', text: 'Snow', date: '2026-12-28' }]);
  assert.deepEqual(out.map((h) => [h.level, h.dates]), [['danger', ['2026-12-28']], ['caution', ['2026-12-28', '2026-12-29']]]);
});

test('the link leads to the very data that raised the warning', () => {
  const [ice] = weatherHazards([point], [{ '2026-12-28': day({ tMin: -2, rainMm: 3 }) }]);
  const query = new URLSearchParams(ice.url.split('?')[1]);
  assert.deepEqual([query.get('lat'), query.get('lon'), query.get('d')], ['51.00', '15.00', '2026-12-28']);
  assert.match(query.get('v'), /-2 °C.*осадки 3 мм/);
  const [ua] = countryHazards(['UA'], { UA: { full: true, parts: true } });
  assert.equal(ua.url, 'https://www.gov.uk/foreign-travel-advice/ukraine/warnings-and-insurance');
  const [w] = warningHazards([point], ['PL'], [{ id: 'abc', cc: 'PL', event: 'Flood', area: 'A', from: '2026-12-27', to: '2026-12-29' }]);
  assert.equal(w.url, 'evidence.html?w=abc');
});
