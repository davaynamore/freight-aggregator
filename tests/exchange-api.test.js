import test from 'node:test';
import assert from 'node:assert/strict';
import { EXCHANGE_API, EXCHANGE_API_CHECKED_AT } from '../js/data/exchange-api.js';
import { SERVICES } from '../js/data/services.js';

const REQUIRED_IDS = [
  'trans-eu', 'timocom', 'teleroute', '123cargo', 'wtransnet', 'transporeon', 'cargopedia',
  'uber-freight', 'sennder', 'clicktrans', 'box24', 'truckscanner', 'pamyra', 'shiply',
  'courier-exchange', 'e-kurier', 'auftragsbank', 'lardi-trans', 'della', 'qtms', 'spedity',
  'cargoboard', 'lkw-walter', 'eurosender',
];

const TERNARY = new Set(['yes', 'no', 'unknown']);
const ACCESS = new Set(['forbidden', 'consent', 'silent', 'unknown']);
const EVIDENCE = new Set(['П', 'В', '—']);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Cells every record must fill, per section. 'modules' is a list, the rest are strings.
const CELLS = {
  api: ['exists', 'carrierSearch', 'modules', 'docsUrl', 'version', 'evidence'],
  access: ['who', 'process', 'fee', 'minRequirements', 'sandbox', 'evidence'],
  tech: ['auth', 'rateLimits', 'format', 'vanFilter', 'regions', 'evidence'],
  terms: ['automatedAccess', 'clause', 'quote', 'termsUrl', 'termsDate', 'aiProcessing', 'resale', 'evidence'],
  data: ['freshness', 'vanOffers', 'ratesVisible', 'price', 'evidence'],
  precedents: ['note', 'evidence'],
};

// A cell is either text or a gap written as a string that starts with "[—]".
// Anything that merely looks empty (null, '', whitespace, a bare dash) is not allowed.
function isFilledCell(v) {
  if (typeof v !== 'string') return false;
  const t = v.trim();
  if (t === '') return false;
  if (/^[—–-]+$/.test(t)) return false;
  return true;
}

// Returns the paths of every required cell that is missing or only looks empty.
function badCells(rec) {
  const bad = [];
  for (const [section, keys] of Object.entries(CELLS)) {
    const sec = rec[section];
    if (!sec || typeof sec !== 'object') { bad.push(section); continue; }
    for (const k of keys) {
      const v = sec[k];
      if (k === 'modules') {
        if (!Array.isArray(v) || v.length === 0 || !v.every(isFilledCell)) bad.push(`${section}.${k}`);
      } else if (k === 'evidence') {
        // The one cell where a bare dash is a value: "looked for and not found".
        if (!EVIDENCE.has(v)) bad.push(`${section}.${k}`);
      } else if (!isFilledCell(v)) {
        bad.push(`${section}.${k}`);
      }
    }
  }
  for (const k of ['id', 'name', 'group', 'verifiedAt', 'suitabilityWhy', 'note']) {
    if (!isFilledCell(rec[k])) bad.push(k);
  }
  return bad;
}

const byId = Object.fromEntries(EXCHANGE_API.map((r) => [r.id, r]));

test('exchange-api: the checked date is a date and ids are unique', () => {
  assert.match(EXCHANGE_API_CHECKED_AT, DATE);
  assert.equal(new Set(EXCHANGE_API.map((r) => r.id)).size, EXCHANGE_API.length, 'ids are unique');
  assert.ok(Object.isFrozen(EXCHANGE_API));
});

test('exchange-api: all 24 mandatory exchanges are present', () => {
  for (const id of REQUIRED_IDS) assert.ok(byId[id], `missing record: ${id}`);
  assert.equal(REQUIRED_IDS.length, 24);
});

test('exchange-api: every record has the key sections and only known enum values', () => {
  for (const r of EXCHANGE_API) {
    for (const section of Object.keys(CELLS)) {
      assert.equal(typeof r[section], 'object', `${r.id}: ${section}`);
    }
    assert.ok(TERNARY.has(r.api.exists), `${r.id}: api.exists=${r.api.exists}`);
    assert.ok(TERNARY.has(r.api.carrierSearch), `${r.id}: api.carrierSearch=${r.api.carrierSearch}`);
    assert.ok(ACCESS.has(r.terms.automatedAccess), `${r.id}: terms.automatedAccess=${r.terms.automatedAccess}`);
    for (const section of Object.keys(CELLS)) {
      assert.ok(EVIDENCE.has(r[section].evidence), `${r.id}: ${section}.evidence=${r[section].evidence}`);
    }
    assert.match(r.verifiedAt, DATE, `${r.id}: verifiedAt`);
    assert.ok(Array.isArray(r.sources), `${r.id}: sources is a list`);
    assert.ok(r.serviceId === null || typeof r.serviceId === 'string', `${r.id}: serviceId`);
    // A search method cannot exist where the API itself is stated not to.
    if (r.api.exists === 'no') assert.notEqual(r.api.carrierSearch, 'yes', r.id);
  }
});

test('exchange-api: a record with a read (П) or secondary (В) claim cites a dated https source', () => {
  for (const r of EXCHANGE_API) {
    const claimed = Object.keys(CELLS).some((s) => r[s].evidence === 'П' || r[s].evidence === 'В');
    for (const s of r.sources) {
      assert.match(s.url, /^https?:\/\//, `${r.id}: source url`);
      assert.match(s.readAt, DATE, `${r.id}: source readAt`);
      assert.ok(s.label === 'П' || s.label === 'В', `${r.id}: source label ${s.label}`);
    }
    if (claimed) {
      const ok = r.sources.filter((s) => /^https:\/\//.test(s.url) && DATE.test(s.readAt));
      assert.ok(ok.length >= 1, `${r.id}: needs at least one https source with a read date`);
    }
  }
});

test('exchange-api: an empty cell is a string starting with "[—]", never null, empty or a bare dash', () => {
  for (const r of EXCHANGE_API) assert.deepEqual(badCells(r), [], r.id);
});

test('exchange-api: CONTROL the empty-cell check is red on a corrupted copy and green on a known-good record', () => {
  // The known-good record is built here, not taken from the data, so a gap in the data
  // cannot turn the control itself red.
  const base = {
    id: 'x', name: 'X', group: 'g', verifiedAt: '2026-12-23', suitabilityWhy: 'w', note: 'n',
  };
  for (const [section, keys] of Object.entries(CELLS)) {
    base[section] = {};
    for (const k of keys) base[section][k] = k === 'modules' ? ['m'] : k === 'evidence' ? '—' : 'filled';
  }
  const clean = structuredClone(base);
  assert.deepEqual(badCells(clean), [], 'precondition: the known-good record passes');

  const broken = structuredClone(base);
  broken.api.version = '';
  broken.terms.quote = null;
  broken.tech.auth = '—';
  broken.access.sandbox = '   ';
  broken.data.price = undefined;
  broken.api.modules = [];
  // The mutation must have landed before the verdict is read.
  assert.equal(broken.api.version, '');
  assert.equal(broken.terms.quote, null);
  assert.deepEqual(
    badCells(broken).sort(),
    ['access.sandbox', 'api.modules', 'api.version', 'data.price', 'tech.auth', 'terms.quote'],
  );

  // A declared gap is a legitimate cell.
  const gap = structuredClone(base);
  gap.api.version = '[—] где искал: страница документации; не найдено';
  assert.deepEqual(badCells(gap), []);

  // Removing a whole section is caught too.
  const noSection = structuredClone(base);
  delete noSection.terms;
  assert.deepEqual(badCells(noSection), ['terms']);
});

test('exchange-api: suitability is an integer 0..3 with a reason, and follows the record', () => {
  for (const r of EXCHANGE_API) {
    assert.ok(Number.isInteger(r.suitability) && r.suitability >= 0 && r.suitability <= 3, `${r.id}: suitability`);
    assert.ok(typeof r.suitabilityWhy === 'string' && r.suitabilityWhy.trim().length > 0, `${r.id}: suitabilityWhy`);
    const search = r.api.carrierSearch === 'yes';
    // 2 and 3 need a search method; nothing else can earn them.
    if (r.suitability >= 2) assert.ok(search, `${r.id}: suitability ${r.suitability} without a carrier search API`);
    // 3 additionally needs access without a contract or approval: it cannot sit beside a consent requirement.
    if (r.suitability === 3) assert.notEqual(r.terms.automatedAccess, 'consent', r.id);
    // 0 means forbidden and no search method; and that combination always gets 0.
    const banned = r.terms.automatedAccess === 'forbidden' && !search;
    assert.equal(r.suitability === 0, banned, `${r.id}: suitability 0 iff automation is forbidden and no search API`);
  }
});

test('exchange-api: the one search API that Trans.eu lacks is not claimed, TIMOCOM and Cargopedia are', () => {
  assert.equal(byId['trans-eu'].api.carrierSearch, 'no');
  assert.equal(byId['trans-eu'].terms.automatedAccess, 'consent');
  assert.equal(byId.timocom.api.carrierSearch, 'yes');
  assert.equal(byId.cargopedia.api.carrierSearch, 'yes');
  assert.equal(byId['123cargo'].api.carrierSearch, 'no');
  assert.match(byId['trans-eu'].terms.quote, /Zautomatyzowane przetwarzanie/);
  assert.match(byId['trans-eu'].terms.clause, /VI/);
});

// The rules that tie a research record (exchange-api.js) to its services.js row.
// Returns one message per rule the pair breaks; an empty list means the pair is consistent.
// The main test and its CONTROL both call this function, so disabling a rule here reddens the CONTROL.
function servicesContradictions(record, row) {
  const out = [];
  const status = row.automation.status;
  const terms = record.terms.automatedAccess;
  // The text bans automation: the table must not call it "unknown" or "unclear".
  // The last two rules below already imply this one; it stays for the clearer message.
  if (terms === 'forbidden' && (status === 'unknown' || status === 'unclear')) {
    out.push(`terms forbid, services says ${status}`);
  }
  // The table says forbidden: either the terms read forbid it, or a quoted clause backs it.
  if (status === 'forbidden') {
    const quoted = isFilledCell(record.terms.quote) && !record.terms.quote.startsWith('[—]');
    if (!(terms === 'forbidden' || (terms === 'unknown' && quoted))) {
      out.push(`services says forbidden without a forbidding clause (terms=${terms})`);
    }
  }
  // "By arrangement" needs an API that exists or a consent clause.
  if (status === 'contract' && !(record.api.exists === 'yes' || terms === 'consent')) {
    out.push('contract without an API or a consent clause');
  }
  // A consent clause is an arrangement. With four statuses the other rules already imply this one
  // (consent fails the forbidden, unclear and unknown rules); it stays for the clearer message.
  if (terms === 'consent' && status !== 'contract') out.push(`terms need consent, services says ${status}`);
  // "Terms do not address it" is a reading of the text; "unknown" means it was not read.
  if (status === 'unclear' && terms !== 'silent') out.push(`services says unclear, terms=${terms}`);
  if (status === 'unknown' && terms !== 'unknown') out.push(`services says unknown, terms=${terms}`);
  return out;
}

test('exchange-api vs services: a linked row exists and the two statements do not contradict each other', () => {
  const rows = Object.fromEntries(SERVICES.map((s) => [s.id, s]));
  const linked = EXCHANGE_API.filter((r) => r.serviceId !== null);
  assert.ok(linked.length >= 10, 'the services table and the research overlap');
  assert.equal(new Set(linked.map((r) => r.serviceId)).size, linked.length, 'a services row is linked once');
  for (const r of linked) {
    const row = rows[r.serviceId];
    assert.ok(row, `${r.id}: services.js has no row ${r.serviceId}`);
    assert.deepEqual(servicesContradictions(r, row), [], r.id);
  }
});

test('exchange-api vs services: CONTROL the consistency check goes red on a contradicting pair', () => {
  // Made-up pairs, each breaking at least one rule of servicesContradictions.
  const pair = (terms, status, apiExists = 'no', quote = '[—] not read') => [
    { terms: { automatedAccess: terms, quote }, api: { exists: apiExists } },
    { automation: { status } },
  ];
  const broken = [
    pair('forbidden', 'unknown'),
    pair('forbidden', 'unclear'),
    pair('silent', 'forbidden'),
    pair('silent', 'contract'),
    pair('consent', 'unknown'),
    pair('unknown', 'unclear'),
    pair('silent', 'unknown'),
  ];
  for (const [record, row] of broken) {
    assert.notDeepEqual(servicesContradictions(record, row), [],
      `${record.terms.automatedAccess}/${row.automation.status} must be reported`);
  }
  // Consistent made-up pairs are not reported, so the check is not red on everything.
  for (const [record, row] of [
    pair('forbidden', 'forbidden'),
    pair('forbidden', 'contract', 'yes'),
    pair('consent', 'contract'),
    pair('silent', 'unclear'),
    pair('unknown', 'unknown'),
    pair('unknown', 'forbidden', 'no', 'a quoted clause'),
  ]) {
    assert.deepEqual(servicesContradictions(record, row), []);
  }
  // And the real Cargopedia pair, whose terms forbid bots while the table says contract, is consistent.
  const cargopediaRow = SERVICES.find((s) => s.id === 'cargopedia');
  assert.equal(byId.cargopedia.terms.automatedAccess, 'forbidden');
  assert.deepEqual(servicesContradictions(byId.cargopedia, cargopediaRow), []);
});
