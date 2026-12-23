import test from 'node:test';
import assert from 'node:assert/strict';
import { SERVICES, CHECKED_AT } from '../js/data/services.js';
import { filterServices, sortServices } from '../js/services-view.js';

const VANS = new Set(['yes', 'listed', 'unknown', 'na']);
const RELIABILITY = new Set(['official', 'third-party', 'unverified']);

test('data: every row is complete and uses known enum values', () => {
  assert.match(CHECKED_AT, /^\d{4}-\d{2}-\d{2}$/);
  for (const s of SERVICES) {
    assert.ok(s.id && s.name && s.price && s.model && s.note, s.id);
    assert.ok(VANS.has(s.vans), `${s.id}: vans=${s.vans}`);
    assert.ok(RELIABILITY.has(s.reliability), `${s.id}: reliability=${s.reliability}`);
    assert.ok(s.priceMonthlyEur === null || s.priceMonthlyEur > 0, s.id);
    assert.match(s.source, /^https:\/\//, `${s.id}: source must be https`);
    assert.ok(s.url === null || /^https:\/\//.test(s.url), `${s.id}: url must be https or null`);
  }
  assert.equal(new Set(SERVICES.map((s) => s.id)).size, SERVICES.length, 'ids are unique');
});

test('data: every row states how automated access stands, and a search link is https or null', () => {
  const STATUS = new Set(['forbidden', 'contract', 'unclear', 'unknown']);
  for (const s of SERVICES) {
    assert.ok(STATUS.has(s.automation?.status), `${s.id}: automation.status`);
    assert.ok(s.automation.note, `${s.id}: automation.note`);
    assert.ok(s.searchUrl === null || /^https:\/\//.test(s.searchUrl), `${s.id}: searchUrl`);
    if (s.searchUrl) assert.ok(s.searchNote, `${s.id}: a search link needs a note on what the visitor must do`);
  }
});

test('data: a ban on bots with no API on any terms is forbidden; with an approval-only API it is contract', () => {
  const byId = Object.fromEntries(SERVICES.map((s) => [s.id, s]));
  // 123cargo bans crawlers and its API cannot search other carriers' loads.
  assert.equal(byId['123cargo'].automation.status, 'forbidden');
  // Cargopedia's terms ban bots outright, but its API v1.20261130 has an approval-only load search,
  // so the row is contract, not forbidden.
  assert.equal(byId.cargopedia.automation.status, 'contract');
  // Uber Freight's own terms were not found (only Uber's general US terms, via a summariser),
  // so the row is not checked rather than forbidden.
  assert.equal(byId['uber-freight'].automation.status, 'unknown');
  // An exchange whose terms ban bots must never read as "allowed".
  assert.notEqual(byId.transporeon.automation.status, 'unclear');
});

test('data: a row with a published monthly price states it in the text too', () => {
  for (const s of SERVICES.filter((x) => x.priceMonthlyEur !== null)) {
    const digits = String(s.priceMonthlyEur).replace('.', ',');
    assert.ok(s.price.includes(digits), `${s.id}: price text does not mention ${digits}`);
  }
});

test('data: an unverified row never carries a sortable price', () => {
  for (const s of SERVICES.filter((x) => x.reliability === 'unverified')) {
    assert.equal(s.priceMonthlyEur, null, s.id);
  }
});

test('sort by price: cheapest first, no-price rows last, input not mutated', () => {
  const input = [...SERVICES];
  const sorted = sortServices(SERVICES, 'price');
  assert.deepEqual(SERVICES, input);
  const priced = sorted.filter((s) => s.priceMonthlyEur !== null);
  for (let i = 1; i < priced.length; i++) {
    assert.ok(priced[i - 1].priceMonthlyEur <= priced[i].priceMonthlyEur);
  }
  const firstUnpriced = sorted.findIndex((s) => s.priceMonthlyEur === null);
  assert.ok(sorted.slice(firstUnpriced).every((s) => s.priceMonthlyEur === null));
});

test('sort by name is alphabetical', () => {
  const names = sortServices(SERVICES, 'name').map((s) => s.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'ru')));
});

test('vans-only filter keeps only yes/listed and really removes rows', () => {
  const vans = filterServices(SERVICES, { vansOnly: true });
  assert.ok(vans.length > 0 && vans.length < SERVICES.length);
  assert.ok(vans.every((s) => s.vans === 'yes' || s.vans === 'listed'));
  assert.equal(filterServices(SERVICES).length, SERVICES.length);
});

test('automated access: what the 2026-12-23 research established is pinned', () => {
  const byId = Object.fromEntries(SERVICES.map((s) => [s.id, s]));
  // TIMOCOM is the one exchange with a documented search API for a carrier.
  assert.equal(byId.timocom.automation.status, 'contract');
  assert.match(byId.timocom.automation.note, /Search API/);
  // Trans.eu has an API, but it cannot search loads: the note must not promise it.
  assert.equal(byId['trans-eu-tfc'].automation.status, 'contract');
  assert.match(byId['trans-eu-tfc'].automation.note, /Метода поиска грузов для перевозчика нет/);
  // The big exchanges are no longer "not checked".
  for (const id of ['trans-eu-tfc', 'trans-eu-tff', 'timocom', '123cargo', 'teleroute', 'transporeon', 'cargopedia']) {
    assert.notEqual(byId[id].automation.status, 'unknown', id);
  }
});
