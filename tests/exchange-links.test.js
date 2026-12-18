import test from 'node:test';
import assert from 'node:assert/strict';
import { routeText, searchTargets } from '../js/exchange-links.js';
import { SERVICES } from '../js/data/services.js';

test('routeText joins city and country on both sides', () => {
  assert.equal(
    routeText({ city: 'Hamburg', country: 'DE' }, { city: 'Köln', country: 'DE' }),
    'Hamburg, DE → Köln, DE',
  );
});

test('routeText shows an ellipsis for a missing side instead of "undefined"', () => {
  assert.equal(routeText(null, { city: 'Köln', country: 'DE' }), '… → Köln, DE');
  assert.equal(routeText({ city: 'Hamburg' }, undefined), 'Hamburg → …');
  assert.ok(!routeText({}, {}).includes('undefined'));
});

test('searchTargets keeps only rows with an https search page, in input order', () => {
  const rows = [
    { id: 'a', name: 'A', searchUrl: 'https://a.example/search', searchNote: 'n' },
    { id: 'b', name: 'B', searchUrl: null, searchNote: '' },
    { id: 'c', name: 'C', searchUrl: 'http://c.example', searchNote: '' },
    { id: 'd', name: 'D', searchUrl: 'https://d.example', searchNote: 'x' },
  ];
  assert.deepEqual(searchTargets(rows).map((t) => t.id), ['a', 'd']);
});

test('the real data exposes the exchanges whose search page was opened without login', () => {
  const ids = searchTargets(SERVICES).map((t) => t.id).sort();
  assert.deepEqual(ids, ['auftragsbank', 'cargopedia', 'trans-eu-tfc']);
});
