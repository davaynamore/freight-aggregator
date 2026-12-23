import { searchAll } from './providers/index.js';
import { filterAndRank, DEFAULT_MAX_WEIGHT_KG } from './search.js';
import { geocode } from './geocode.js';
import { buildRoute } from './routing.js';
import { t } from './strings.js';
import { el } from './dom.js';
import { SERVICES } from './data/services.js';
import { routeText, searchTargets } from './exchange-links.js';
import { DEFAULT_COSTS, sanitizeCosts, tripEconomics } from './costs.js';
import { buildManualLoad, loadManualLoads, saveManualLoads } from './manual-loads.js';
import { readJson, writeJson } from './storage.js';

const L = window.L;
const $ = (sel) => document.querySelector(sel);

const STORAGE = { driver: 'fa.driver', orsKey: 'fa.orsKey', costs: 'fa.costs' };

const state = {
  loads: [], // providerLoads + manual
  providerLoads: [],
  manual: [],
  costs: DEFAULT_COSTS,
  lastRoute: null, // { id, route } of the route currently drawn
  driver: null, // { lat, lon, label }
  results: [],
  selectedId: null,
  routeToken: 0,
};

const nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const eur = (n) => `${nf.format(n)} €`;
const regionNames = new Intl.DisplayNames(['ru'], { type: 'region' });
const countryName = (code) => {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
};
const fmtDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
const fmtDuration = (s) => {
  const mins = Math.round(s / 60);
  return `${Math.floor(mins / 60)} ч ${String(mins % 60).padStart(2, '0')} мин`;
};

// ---------- map ----------
const map = L.map('map').setView([50, 10], 4);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 18,
  attribution: '© OpenStreetMap contributors',
}).addTo(map);
const markerLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);

// ---------- filters ----------
function readFilters() {
  const f = new FormData($('#filters'));
  const radius = f.get('radius');
  return {
    maxWeightKg: Number(f.get('maxWeight')) || DEFAULT_MAX_WEIGHT_KG,
    radiusKm: radius === '' ? null : Number(radius),
    fromCountry: f.get('from') || '',
    toCountry: f.get('to') || '',
    minPriceEur: Number(f.get('minPrice')) || 0,
    vehicle: f.get('vehicle') || '',
    sort: f.get('sort') || 'profitPerKm',
    costs: state.costs,
  };
}

function fillCountrySelects() {
  const codes = new Set();
  for (const l of state.loads) {
    codes.add(l.origin.country);
    codes.add(l.destination.country);
  }
  const sorted = [...codes].sort((a, b) => countryName(a).localeCompare(countryName(b), 'ru'));
  for (const name of ['from', 'to']) {
    const select = $(`#filters [name="${name}"]`);
    const keep = select.value;
    select.replaceChildren(
      el('option', { value: '', text: t('anyOption') }),
      ...sorted.map((code) => el('option', { value: code, text: countryName(code) })),
    );
    select.value = keep; // stays '' when the chosen country no longer exists
  }
}

// ---------- results ----------
// Both labels are always shown: a missing one is marked, so an unlabelled offer is easy to spot.
function labelChips(load) {
  const chip = (on, name) =>
    el('span', { class: on ? 'chip on' : 'chip off', text: on ? name : t('labelMissing', { name }) });
  return el('span', { class: 'chips' }, [chip(load.safePay === true, 'SafePay'), chip(load.quickPay === true, 'QuickPay')]);
}

function renderResults() {
  state.results = filterAndRank(state.loads, state.driver, readFilters());
  const list = $('#results');
  list.replaceChildren();
  markerLayer.clearLayers();

  // No loads at all (no source connected) is a different message from "filters hid everything".
  $('#results-count').textContent = !state.loads.length
    ? t('noSources')
    : state.results.length
      ? t('found', { count: state.results.length })
      : t('nothing');

  if (state.driver) {
    L.marker([state.driver.lat, state.driver.lon], { title: state.driver.label })
      // A DOM node, not a string: Leaflet renders a string tooltip as HTML.
      .bindTooltip(el('span', { text: state.driver.label }))
      .addTo(markerLayer);
  }

  for (const r of state.results) {
    const selected = r.id === state.selectedId;
    const top = el('span', { class: 'top' }, [
      el('span', { text: `${r.origin.city} ${r.origin.country} → ${r.destination.city} ${r.destination.country}` }),
      el('span', { class: 'price', text: eur(r.priceEur) }),
    ]);
    const parts = [
      fmtDate(r.pickupDate),
      `${nf.format(r.weightKg)} кг`,
      `${nf.format(r.loadedKm)} км`,
      `${nf2.format(r.eurPerKm)} ${t('perKm')}`,
    ];
    if (r.deadheadKm !== null) {
      parts.push(`${nf.format(r.deadheadKm)} км ${t('deadhead')} (${eur(r.econ.deadheadCostEur)})`);
    }
    const note = r.cargo || (r.source === 'manual' ? t('manualCargo') : '');
    const meta = el('span', { class: 'meta', text: [parts.join(' · '), note].filter(Boolean).join(' · ') });
    const e = r.econ;
    const econ = el('span', { class: 'econ' }, [
      t('econLine', {
        income: eur(e.incomeEur),
        incomeKm: nf2.format(e.incomePerKm),
        cost: eur(e.costEur),
        costKm: nf2.format(e.costPerKm),
      }),
      ' · ',
      el('span', {
        class: e.profitEur >= 0 ? 'profit' : 'profit loss',
        text: t('econProfit', { profit: eur(e.profitEur), profitKm: nf2.format(e.profitPerKm) }),
      }),
    ]);
    const btn = el(
      'button',
      { class: 'load', type: 'button', 'aria-pressed': String(selected), onclick: () => selectLoad(r.id) },
      [top, el('br'), labelChips(r), meta, el('br'), econ],
    );
    const item = el('li', { class: 'item' }, btn);
    if (r.source === 'manual') {
      const route = `${r.origin.city} → ${r.destination.city}`;
      item.append(
        el('button', {
          class: 'del',
          type: 'button',
          text: '✕',
          title: t('deleteLoad', { route }),
          'aria-label': t('deleteLoad', { route }),
          onclick: () => deleteManual(r.id),
        }),
      );
    }
    list.append(item);

    L.circleMarker([r.origin.lat, r.origin.lon], {
      radius: selected ? 9 : 6,
      color: selected ? '#0b6bcb' : '#137a3f',
      fillOpacity: 0.8,
    })
      .bindTooltip(el('span', { text: `${r.origin.city} → ${r.destination.city}: ${eur(r.priceEur)}` }))
      .on('click', () => selectLoad(r.id))
      .addTo(markerLayer);
  }

  // Without a start point the empty run is silently zero, which understates every cost: say so.
  const warning = $('#deadhead-warning');
  warning.hidden = Boolean(state.driver) || !state.loads.length;
  warning.textContent = warning.hidden ? '' : t('noDriverWarning');

  if (state.selectedId && !state.results.some((r) => r.id === state.selectedId)) clearSelection();
}

function clearSelection() {
  state.selectedId = null;
  state.routeToken++;
  state.lastRoute = null;
  routeLayer.clearLayers();
  $('#route-summary').hidden = true;
  updateExchangePanel(null);
}

// ---------- search on the exchanges ----------
function updateExchangePanel(load) {
  const text = load ? routeText(load.origin, load.destination) : '';
  $('#ex-route').textContent = text || t(state.loads.length ? 'pickLoad' : 'noLoadsToPick');
  $('#ex-route').dataset.route = text;
  $('#ex-copy').disabled = !text;
  $('#ex-copy-status').textContent = '';
}

function renderExchangeLinks() {
  $('#ex-links').replaceChildren(
    ...searchTargets(SERVICES).map((tgt) =>
      el('li', {}, [
        el('a', { href: tgt.url, target: '_blank', rel: 'noopener noreferrer', text: tgt.name }),
        el('span', { class: 'note', text: tgt.note }),
      ]),
    ),
  );
}

$('#ex-copy').addEventListener('click', async () => {
  const text = $('#ex-route').dataset.route;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    $('#ex-copy-status').textContent = 'Скопировано';
  } catch {
    $('#ex-copy-status').textContent = 'Не удалось скопировать: выделите маршрут вручную';
  }
});

// ---------- route summary (real route distance, so exact figures) ----------
/** Income, cost and profit lines (totals and per driven km) plus the cost breakdown. */
function economicsLines(econ) {
  const deadhead = econ.deadheadKm > 0
    ? [el('p', { class: 'sum-deadhead', text: t('sumDeadhead', { km: nf.format(econ.deadheadKm), cost: eur(econ.deadheadCostEur) }) })]
    : [];
  return [
    ...deadhead,
    el('p', { class: 'sum-income', text: t('sumIncome', { value: eur(econ.incomeEur), perKm: nf2.format(econ.incomePerKm) }) }),
    el('p', { class: 'sum-cost', text: t('sumCost', { value: eur(econ.costEur), perKm: nf2.format(econ.costPerKm) }) }),
    el('p', {
      class: econ.profitEur >= 0 ? 'sum-profit profit' : 'sum-profit profit loss',
      text: t('sumProfit', { value: eur(econ.profitEur), perKm: nf2.format(econ.profitPerKm) }),
    }),
    el('p', {
      class: 'note',
      text: t('costBreakdown', {
        liters: nf.format(econ.fuelL),
        fuel: eur(econ.fuelEur),
        tolls: eur(econ.tollsEur + econ.deadheadTollsEur), // with the load and on the way to pickup
        fees: eur(econ.feesEur),
        wear: eur(econ.wearEur),
      }),
    }),
  ];
}

function renderSummary(load, route) {
  const summary = $('#route-summary');
  // With a driver position the route has two legs and the first one is the empty run.
  const deadheadKm = state.driver && route.legs.length === 2 ? route.legs[0].distanceKm : 0;
  const econ = tripEconomics(
    {
      totalKm: route.distanceKm,
      deadheadKm,
      priceEur: load.priceEur,
      tollsEur: load.tollsEur,
      deadheadTollsEur: load.deadheadTollsEur,
      feesEur: load.feesEur,
    },
    state.costs,
  );
  const lines = [el('p', { text: t('routeTotal', { km: nf.format(route.distanceKm), time: fmtDuration(route.durationS) }) })];
  if (state.driver && route.legs.length === 2) {
    const [pickup, loaded] = route.legs;
    lines.push(
      el('p', { text: t('routeLegPickup', { km: nf.format(pickup.distanceKm), time: fmtDuration(pickup.durationS) }) }),
      el('p', { text: t('routeLegLoaded', { km: nf.format(loaded.distanceKm), time: fmtDuration(loaded.durationS) }) }),
    );
  }
  lines.push(
    ...economicsLines(econ),
    el('p', { class: 'note', text: `${t('routeProvider', { provider: route.provider })}. ${t('routeNote')}` }),
  );
  summary.replaceChildren(...lines);
}

// ---------- route ----------
async function selectLoad(id) {
  state.selectedId = id;
  renderResults();
  const load = state.results.find((r) => r.id === id);
  if (!load) return;
  updateExchangePanel(load);

  const token = ++state.routeToken;
  state.lastRoute = null;
  const points = [...(state.driver ? [state.driver] : []), load.origin, load.destination];
  const summary = $('#route-summary');
  summary.hidden = false;
  summary.replaceChildren(el('p', { text: t('routeBuilding') }));
  routeLayer.clearLayers();

  const orsKey = $('#ors-key').value.trim();
  try {
    const route = await buildRoute(points, { orsKey });
    if (token !== state.routeToken) return; // user clicked another load meanwhile
    L.polyline(route.latLngs, { color: '#0b6bcb', weight: 5, opacity: 0.85 }).addTo(routeLayer);
    map.fitBounds(L.latLngBounds(route.latLngs), { padding: [40, 40] });

    state.lastRoute = { id: load.id, route };
    renderSummary(load, route);
  } catch (err) {
    if (token !== state.routeToken) return;
    const latLngs = points.map((p) => [p.lat, p.lon]);
    L.polyline(latLngs, { color: '#9a3412', weight: 3, dashArray: '6 8' }).addTo(routeLayer);
    map.fitBounds(L.latLngBounds(latLngs), { padding: [40, 40] });
    // No route: still show the money, from the approximate road distance of the list.
    summary.replaceChildren(
      el('p', { class: 'warn', text: t('routeFailed', { reason: err.message }) }),
      ...economicsLines(load.econ),
    );
  }
}

// ---------- driver position ----------
function setDriver(pos) {
  state.driver = pos;
  localStorage.setItem(STORAGE.driver, JSON.stringify(pos));
  $('#driver-current').textContent = t('position', { label: pos.label });
  $('#driver-suggest').hidden = true;
  map.setView([pos.lat, pos.lon], Math.max(map.getZoom(), 6));
  if (state.selectedId) selectLoad(state.selectedId);
  else renderResults();
}

function restoreDriver() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.driver) ?? 'null');
    if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lon)) {
      state.driver = { lat: saved.lat, lon: saved.lon, label: String(saved.label ?? '') };
      $('#driver-current').textContent = t('position', { label: state.driver.label });
      return;
    }
  } catch {
    /* corrupted storage: fall through to "no position" */
  }
  $('#driver-current').textContent = t('noPosition');
}

let geocodeAbort = null;
$('#driver-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = $('#driver-q').value;
  const box = $('#driver-suggest');
  geocodeAbort?.abort();
  geocodeAbort = new AbortController();
  box.hidden = false;
  box.replaceChildren(el('li', { class: 'muted', text: t('searching') }));
  try {
    const found = await geocode(q, { signal: geocodeAbort.signal });
    if (!found.length) {
      box.replaceChildren(el('li', { class: 'muted', text: t('notFound') }));
      return;
    }
    box.replaceChildren(
      ...found.map((f) =>
        el('li', {}, el('button', { type: 'button', text: f.label, onclick: () => setDriver(f) })),
      ),
    );
  } catch (err) {
    if (err.name !== 'AbortError') box.replaceChildren(el('li', { class: 'muted', text: err.message }));
  }
});

$('#driver-geo').addEventListener('click', () => {
  if (!navigator.geolocation) {
    $('#driver-current').textContent = t('geoUnsupported');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (p) =>
      setDriver({
        lat: p.coords.latitude,
        lon: p.coords.longitude,
        label: `${p.coords.latitude.toFixed(3)}, ${p.coords.longitude.toFixed(3)}`,
      }),
    (err) => ($('#driver-current').textContent = t('geoFailed', { reason: err.message })),
    { enableHighAccuracy: false, timeout: 10000 },
  );
});

// ---------- manual loads ----------
function refreshLoads() {
  state.loads = [...state.providerLoads, ...state.manual];
  fillCountrySelects();
  renderResults();
}

function deleteManual(id) {
  state.manual = state.manual.filter((l) => l.id !== id);
  saveManualLoads(localStorage, state.manual);
  if (state.selectedId === id) clearSelection();
  refreshLoads();
}

const newId = () => `manual-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const asPlace = (g) => ({
  city: g.label.split(',')[0].trim(),
  country: g.country.toUpperCase(),
  lat: g.lat,
  lon: g.lon,
});

$('#add-load').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const f = new FormData(form);
  const status = $('#add-status');
  status.textContent = t('adding');
  try {
    const [from, to] = await Promise.all([geocode(String(f.get('from'))), geocode(String(f.get('to')))]);
    const missing = [!from.length && t('whichFrom'), !to.length && t('whichTo')].filter(Boolean);
    if (missing.length) {
      status.textContent = t('addNotFound', { which: missing.join(', ') });
      return;
    }
    const built = buildManualLoad(
      {
        origin: asPlace(from[0]),
        destination: asPlace(to[0]),
        weightKg: Number(f.get('weight')),
        priceEur: Number(f.get('price')),
        pickupDate: String(f.get('date')),
        cargo: String(f.get('cargo') ?? ''),
        tollsEur: Number(f.get('tolls') || 0),
        deadheadTollsEur: Number(f.get('deadheadTolls') || 0),
        feesEur: Number(f.get('fees') || 0),
        safePay: f.get('safePay') !== null,
        quickPay: f.get('quickPay') !== null,
      },
      newId(),
    );
    if (built.error) {
      status.textContent = t('addFailed', { reason: t(`addError.${built.error}`) });
      return;
    }
    state.manual.push(built.load);
    saveManualLoads(localStorage, state.manual);
    refreshLoads();
    const names = { from: from[0].label, to: to[0].label };
    for (const name of ['from', 'to', 'weight', 'price', 'cargo']) form.elements[name].value = '';
    if (state.results.some((r) => r.id === built.load.id)) {
      status.textContent = t('added', names);
      selectLoad(built.load.id);
    } else {
      status.textContent = t('addedHidden', names);
    }
  } catch (err) {
    status.textContent = t('addFailed', { reason: err.message });
  }
});

// ---------- vehicle costs ----------
function fillCostInputs() {
  const form = $('#costs-form');
  form.elements.consumption.value = state.costs.consumptionL100;
  form.elements.fuelPrice.value = state.costs.fuelPriceEur;
  form.elements.wear.value = state.costs.wearEurPerKm;
}

$('#costs-form').addEventListener('input', (e) => {
  const form = e.currentTarget;
  state.costs = sanitizeCosts({
    consumptionL100: form.elements.consumption.value,
    fuelPriceEur: form.elements.fuelPrice.value,
    wearEurPerKm: form.elements.wear.value,
  });
  writeJson(localStorage, STORAGE.costs, state.costs);
  renderResults();
  const shown = state.lastRoute;
  const load = shown && state.results.find((r) => r.id === shown.id);
  if (load) renderSummary(load, shown.route);
});

// ---------- wiring ----------
$('#filters').addEventListener('input', renderResults);
$('#ors-key').value = localStorage.getItem(STORAGE.orsKey) ?? '';
$('#ors-key').addEventListener('change', (e) =>
  localStorage.setItem(STORAGE.orsKey, e.target.value.trim()),
);

(async function init() {
  restoreDriver();
  // One source of truth for the payload limit: the field's default and ceiling come from search.js.
  const weightInput = $('#filters [name="maxWeight"]');
  weightInput.max = weightInput.value = String(DEFAULT_MAX_WEIGHT_KG);
  $('#add-load').elements.weight.max = String(DEFAULT_MAX_WEIGHT_KG);
  $('#add-load').elements.date.value = new Date().toLocaleDateString('sv-SE'); // local YYYY-MM-DD
  state.costs = sanitizeCosts(readJson(localStorage, STORAGE.costs, {}));
  fillCostInputs();
  state.manual = loadManualLoads(localStorage);
  renderExchangeLinks();
  const { loads, errors } = await searchAll();
  state.providerLoads = loads;
  refreshLoads();
  updateExchangePanel(null);
  if (errors.length) {
    $('#results-count').textContent +=` ${errors.map((e) => t('loadFailed', { provider: e.provider })).join(' ')}`;
  }
})();
