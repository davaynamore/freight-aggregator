import { el } from '../dom.js';
import { readJson, writeJson } from '../storage.js';
import { DEFAULTS, sanitizeSettings } from './settings.js';
import { addToTrip, carriesTogether, planTrip, timeline } from './route.js';
import { stamp, timingHazards, wallClockHours } from './timing.js';
import { fetchHolidays, fetchRoads } from './roads.js';
import { tripResult } from './economics.js';
import { compareRegimes } from './tax.js';
import { countryHazards, eventHazards, routeCountries, routeSamples, verdict, warningHazards, weatherHazards } from './safety.js';
import { fetchEvents, fetchForecasts } from './safety-sources.js';
import { returnOutlook } from './return.js';
import { selectTrips } from './select.js';
import { allowedOffer, allowedPoint, FILTER_LABELS, FILTERS_KEY, hiddenTrip, sanitizeFilters } from './filters.js';
import { closeRiskTip, isLink, riskTip, RETURN_LEVELS, TIMING_LEVELS } from './risk-tip.js';
import { offerKey, packTrips, restoreTrips } from './state.js';
import { loadData, saveData } from './data-store.js';
import { actualResult, journalEntry } from './journal.js';
import { paymentSummary } from './customer.js';
import { CASH, cumulativeByDay } from './cumulative.js';

// 'fa.costs' is shared with the search page
const KEYS = { settings: 'fa.dash.settings', costs: 'fa.costs', prices: 'fa.dash.prices', trips: 'fa.dash.trips', journal: 'fa.dash.journal', tomtom: 'fa.dash.tomtom' };
const SHARED = ['consumptionL100', 'fuelPriceEur', 'wearEurPerKm'];
const $ = (id) => document.getElementById(id);
const storage = window.localStorage;

const FIELDS = {
  taxMode: ['Налогообложение', { ryczalt: 'Ryczałt (от дохода)', liniowy: 'Liniowy 19%', skala: 'Skala 12/32% (30 000 zł без налога)', custom: 'Свой % от прибыли', none: 'Без налогов' }],
  zus: ['ZUS', { none: 'Ulga na start (0 zł)', preferential: 'Льготный (456,18 zł)', full: 'Полный (1926,76 zł)' }],
  yearRevenuePln: ['Ожидаемый доход в год, zł'], yearCostsPln: ['Расходы в год, zł (с ZUS, без питания)'],
  ryczaltPct: ['Ставка ryczałt, %'], customPct: ['Свой налог, %'], plnPerEur: ['Курс, zł за €'],
  consumptionL100: ['Расход, л/100 км'], fuelPriceEur: ['Топливо, €/л'], wearEurPerKm: ['Износ и сервис, €/км'],
  vehiclePriceEur: ['Цена машины, €'], residualEur: ['Остаточная цена, €'], lifetimeKm: ['Ресурс, км'],
  payloadKg: ['Грузоподъёмность, кг'], maxLdm: ['Место, ldm (0,8 = 2 паллеты)'],
  avgSpeedKmh: ['Средняя скорость, км/ч'], maxDriveH: ['За рулём в сутки, ч'], stopH: ['Погрузка/выгрузка, ч'],
  overnightEur: ['Ночлег, €/ночь'], parkingEur: ['Парковка, €/ночь'], mealsEur: ['Питание, €/сутки с ночёвкой'],
  insuranceEur: ['OC/AC, €/мес'], cargoInsuranceEur: ['Страховка груза, €/мес'], licenceEur: ['Лицензия, €/мес'],
  phoneEur: ['Связь, €/мес'], claudeEur: ['Подписка на Claude, €/мес'], internetEur: ['Интернет в кабине, €/мес'], exchangeEur: ['Подписка на биржу, €/мес'], accountingEur: ['Бухгалтерия, €/мес'],
  leasingEur: ['Лизинг, €/мес'], workDays: ['Рабочих дней в месяце'], returnToBase: ['Считать пустой возврат домой'],
  bufferPct: ['Запас ко времени в пути, %'], rushMin: ['Добавка в часы пик, мин'], minSlackH: ['Нужный запас до срока, ч'],
};

let data = null;
let settings = sanitizeSettings({ ...readJson(storage, KEYS.settings, {}), ...readJson(storage, KEYS.costs, {}) });
let prices = readJson(storage, KEYS.prices, {}) ?? {};
let trips = []; // { key, ids: string[], removed: string[], fees: {}, edited }
let journal = readJson(storage, KEYS.journal, []) ?? [];
let filters = sanitizeFilters(readJson(storage, FILTERS_KEY, {}));
let market; // the exchange regions, filtered like the offers
let selected = 0;
let tomtomKey = readJson(storage, KEYS.tomtom, '') || '';
const roadsCache = new Map(); // route -> {state, roads, live}
const holidayCache = new Map();

function roadsOf(plan) {
  const key = `${tomtomKey ? 'live' : 'free'};${plan.legs.map((l) => `${l.from.lat},${l.from.lon},${l.to.lat},${l.to.lon},${tomtomKey ? Math.round(l.departH) : ''}`).join(';')}`;
  if (roadsCache.has(key)) return roadsCache.get(key);
  roadsCache.set(key, { state: 'pending' });
  fetchRoads(plan, tomtomKey)
    .then(({ roads, live }) => roadsCache.set(key, { state: 'done', roads, live }))
    .catch((error) => roadsCache.set(key, { state: 'failed', message: error.message }))
    .then(render);
  return roadsCache.get(key);
}

function holidaysOf(plan) {
  const countries = [...new Set(plan.legs.flatMap((l) => [l.from.cc, l.to.cc]))].sort();
  const years = [...new Set(plan.legs.flatMap((l) => [l.departH, l.arriveH + 24]).map((h) => new Date(h * 3600000).getUTCFullYear()))];
  const key = `${countries}|${years}`;
  if (!holidayCache.has(key)) {
    holidayCache.set(key, { state: 'pending' });
    fetchHolidays(countries, years).then((holidays) => {
      holidayCache.set(key, { state: 'done', holidays });
      render();
    });
  }
  return holidayCache.get(key);
}

function timingOf(plan, road) {
  const holidays = holidaysOf(plan);
  if (road.state === 'pending' || holidays.state === 'pending') return { level: 'pending', hazards: [] };
  const hazards = timingHazards(plan, settings, { now: wallClockHours(), holidays: holidays.holidays });
  if (road.state === 'failed') {
    hazards.push({ level: 'unknown', kind: 'no-roads', text: 'Дороги не проверены, расстояния по прямой', advice: `Сервис маршрутов не ответил (${road.message}). Проверьте маршрут вручную.`, source: 'маршрут', url: 'https://map.project-osrm.org/' });
  }
  return { level: verdict(hazards), hazards };
}
const timingTip = (timing) => riskTip(timing.level, timing.hazards, { labels: TIMING_LEVELS, about: 'Срок' });
let events = null; // promise of the disaster list
const safetyCache = new Map(); // route signature -> {level, hazards} or 'pending'

function safetyOf(plan, road) {
  if (road.state === 'pending') return { level: 'pending', hazards: [] }; // wait for the road's shape
  const points = routeSamples(plan);
  const key = points.map((p) => `${p.lat.toFixed(1)},${p.lon.toFixed(1)},${p.date}`).join(';');
  if (safetyCache.has(key)) return safetyCache.get(key);
  safetyCache.set(key, { level: 'pending', hazards: [] });
  events ??= fetchEvents().catch(() => null);
  Promise.all([fetchForecasts(points).catch(() => null), events]).then(([forecasts, list]) => {
    const countries = routeCountries(plan);
    const unread = countries.filter((cc) => data.safety?.failed?.includes(cc));
    const stale = !data.safety || Date.now() - Date.parse(data.safety.checkedAt) > 24 * 3600000;
    const hazards = [
      ...countryHazards(countries, data.safety?.advisories),
      ...weatherHazards(points, forecasts),
      ...eventHazards(points, list),
      ...warningHazards(points, countries, data.safety?.warnings),
      ...(unread.length ? [{ level: 'unknown', kind: 'unread', text: `Официальные предупреждения не получены: ${unread.join(', ')}`, source: 'MeteoAlarm', url: 'https://meteoalarm.org/en/live/', advice: 'Проверьте эти страны на карте предупреждений вручную.' }] : []),
      ...(stale ? [{ level: 'unknown', kind: 'stale', text: 'Сведения МИД и предупреждения старше суток: обновите данные', source: 'дашборд', advice: 'Выполните node tools/build-dashboard.mjs перед тем, как брать груз.' }] : []),
    ];
    safetyCache.set(key, { level: verdict(hazards), hazards });
    render();
  });
  return safetyCache.get(key);
}

const eur = (x) => `${Math.round(x).toLocaleString('ru-RU')} €`;
const pln = (x) => `${Math.round(x * settings.plnPerEur).toLocaleString('ru-RU')} zł`;
const priceKey = offerKey;
const offerById = (id) => {
  const o = data.offers.find((x) => x.id === id);
  const own = prices[priceKey(o)];
  // the only prices are the ones the driver typed in
  return { ...o, priceEur: own > 0 ? own : null };
};
const calc = (ids, fees) => {
  const estimate = planTrip(ids.map(offerById), settings, data.base);
  if (!estimate) return null;
  const road = roadsOf(estimate);
  const plan = road.state === 'done' ? timeline(estimate.stops, settings, data.base, road.roads) : estimate;
  return { plan, estimate, road, result: tripResult(plan, settings, fees) };
};
const backOf = (plan) => returnOutlook(plan, market, data.base, settings);
// the badge shows the number of loads itself, its colour says whether that is enough
const backTip = (back) => {
  const labels = back.count === null || back.level === 'unknown' ? RETURN_LEVELS : { ...RETURN_LEVELS, [back.level]: `${back.count} ${plural(back.count)}` };
  return riskTip(back.level, back.hazards, { labels, about: 'Заявки в регионе выгрузки' });
};
const plural = (n) => {
  const last = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  if (!teen && last === 1) return 'заявка';
  return !teen && last >= 2 && last <= 4 ? 'заявки' : 'заявок';
};
const needs = (o) => [o.fridgeOnly && 'нужна термобудка', o.tailLift && 'нужен гидроборт', o.adr && 'опасный груз ADR'].filter(Boolean).join(', ');
const rate = (x) => `${x.toFixed(2).replace('.', ',')} €/км`;
// priced trips first by what they earn a day, the rest by the rate they need
const order = (a, b) =>
  (a?.netPerDay ?? null) !== null || (b?.netPerDay ?? null) !== null
    ? (b?.netPerDay ?? -Infinity) - (a?.netPerDay ?? -Infinity)
    : (a?.minRate ?? Infinity) - (b?.minRate ?? Infinity);

const isBad = (row) => row.safety?.level === 'danger' || row.timing?.level === 'danger' || row.back?.level === 'danger';

const tripKey = (ids) => ids.map((id) => offerKey(data.offers.find((o) => o.id === id))).sort().join('&');

/** Payment term and rating, as short as the table allows. */
function payment(offers) {
  const pay = paymentSummary(offers);
  return el('span', { class: pay.level === 'caution' ? 'pay pay-long' : 'pay', text: pay.days === null ? 'оплата ?' : `${pay.days} дн. · ★${pay.rating.toLocaleString('ru-RU')}` });
}

/** Takes the last added load off the trip, or puts it back. */
function takeOff(trip, id = trip.ids.at(-1)) {
  trip.ids = trip.ids.filter((x) => x !== id);
  trip.removed.push(id);
  trip.edited = true;
  render();
}
function putBack(trip) {
  trip.ids.push(trip.removed.pop());
  // every load is back and no fee was typed: nothing left to remember
  trip.edited = trip.removed.length > 0 || Object.keys(trip.fees).length > 0 || tripKey(trip.ids) !== trip.key;
  render();
}

function loadsCell(index, plan) {
  const trip = trips[index];
  const count = plan.offers.length;
  // one button is both the mark and the action, so the row stays low enough for a tablet
  const action = (mark, style, verb, load, onclick) =>
    el('button', { type: 'button', class: 'combo-action', 'aria-label': `${mark}. ${verb} ${load.from.label} → ${load.to.label}`, onclick: () => { selected = index; onclick(); } }, [
      el('span', { class: style, text: mark }),
      el('span', { text: verb.startsWith('Снять') ? 'снять ✕' : 'вернуть ↺' }),
    ]);
  const children = [];
  if (count > 1) {
    const together = carriesTogether(plan);
    children.push(action(`${count} ${together ? 'догруз' : 'подряд'}`, together ? 'risk combo' : 'risk risk-info', 'Снять груз', plan.offers.at(-1), () => takeOff(trip)));
  }
  if (trip.removed.length) children.push(action(String(count), '', 'Вернуть груз', offerById(trip.removed.at(-1)), () => putBack(trip)));
  return el('td', { class: 'loads-cell' }, children.length ? children : [el('span', { text: String(count) })]);
}

/** What a row is sorted by: its full set of loads, so it stays put when one is taken off. */
function ranked(trip) {
  const row = calc([...trip.ids, ...trip.removed], trip.fees);
  return row && { ...row, safety: safetyOf(row.plan, row.road), timing: timingOf(row.plan, row.road), back: backOf(row.plan) };
}

function renderTrips() {
  const rows = trips
    .map((trip, index) => ({ index, ...calc(trip.ids, trip.fees) }))
    .map((row) => ({ ...row, safety: row.plan && safetyOf(row.plan, row.road), timing: row.plan && timingOf(row.plan, row.road), back: row.plan && backOf(row.plan) }))
    .map((row) => {
      const trip = trips[row.index];
      return { ...row, rank: (trip.removed.length && ranked(trip)) || row };
    })
    // dangerous or late trips go to the bottom however profitable they are
    .sort((a, b) => isBad(a.rank) - isBad(b.rank) || order(a.rank.result, b.rank.result));
  const shown = rows.filter((row) => !hiddenTrip(row, filters));
  $('hidden-count').textContent = shown.length < rows.length ? `скрыто рейсов: ${rows.length - shown.length}` : '';
  if (shown.length && !shown.some((row) => row.index === selected)) selected = shown[0].index;
  if (!shown.length) selected = -1;
  $('trips').replaceChildren(
    ...shown.map(({ index, plan, result, safety, timing, back, rank }) => {
      const pick = (lines) =>
        el('button', {
          class: 'link',
          type: 'button',
          'aria-pressed': String(index === selected),
          onclick: () => {
            selected = index;
            render();
            $('detail-title').focus();
          },
        }, lines.map((line) => el('span', { class: 'leg', text: line })));
      if (!plan) {
        return el('tr', {}, [el('td', { colspan: '12' }, [pick([`Рейс ${index + 1} не укладывается в текущие параметры`])])]);
      }
      const cells = [Math.round(plan.km), plan.days];
      const priced = result.netEur !== null;
      const money = [eur(result.costEur), priced ? eur(result.taxEur) : '—'];
      const net = (r) => (r.netEur !== null ? eur(r.netEur) : `от ${eur(r.breakEvenEur)}`);
      return el('tr', { class: index === selected ? 'selected' : '' }, [
        el('td', {}, [pick(plan.offers.map((o, i) => `${i ? '+ ' : ''}${o.from.label} → ${o.to.label}`))]),
        loadsCell(index, plan),
        ...cells.map((c) => el('td', { text: String(c) })),
        el('td', {}, [priced ? eur(result.revenueEur) : 'цена?', payment(plan.offers)]),
        ...money.map((c) => el('td', { text: c })),
        // after a load was taken off, show what the full trip would have earned
        el('td', {}, [net(result), ...(rank.plan === plan ? [] : [el('span', { class: 'was', text: `было ${net(rank.result)}` })])]),
        el('td', { text: priced ? eur(result.netPerDay) : result.minRate.toFixed(2).replace('.', ',') }),
        el('td', {}, [riskTip(safety.level, safety.hazards)]),
        el('td', {}, [timingTip(timing)]),
        el('td', {}, [backTip(back)]),
      ]);
    }),
  );
}

// the exchange gives weight and loading metres only; the van figures are for a Doblo Maxi with a low roof
const FIT_CHECK = 'Догрузка проверена только по весу и длине. До согласия спросите у заказчиков длину, ширину и высоту каждого груза и можно ли ставить друг на друга. Doblo Maxi (низкая крыша): пол 2,17 м, между арками 1,23 м, высота 1,30 м, задние двери 1,23 × 1,25 м. Проверьте и порядок: груз у дверей не должен мешать выгрузить первый.';

function loadCard(offer, canRemove) {
  const input = el('input', { type: 'number', min: '1', step: 'any', value: String(offer.priceEur ?? ''), placeholder: 'от заказчика', 'aria-label': `Цена груза ${offer.from.label} → ${offer.to.label}, €` });
  input.addEventListener('change', () => {
    const value = Number(input.value);
    if (value > 0) prices[priceKey(offer)] = value;
    else delete prices[priceKey(offer)];
    writeJson(storage, KEYS.prices, prices);
    render();
  });
  const children = [
    el('strong', { text: `${offer.from.label} → ${offer.to.label}` }),
    el('div', { class: 'muted', text: `${offer.loadDate} – ${offer.unloadDate} · ${offer.weightKg} кг · ${offer.ldm} ldm${offer.assumedLdm ? ' (длина не указана: с другими грузами не совмещается)' : ''}` }),
    el('div', { class: 'muted', text: offer.cargo }),
    el('div', {}, [payment([offer])]),
    ...(needs(offer) ? [el('div', { class: 'needs', text: needs(offer) })] : []),
    el('div', {}, ['Цена, € ', input]),
  ];
  if (canRemove) {
    children.push(el('button', { type: 'button', text: 'Убрать из рейса', onclick: () => takeOff(trips[selected], offer.id) }));
  }
  return el('li', {}, children);
}

function renderDetail() {
  const trip = trips[selected];
  const current = trip && calc(trip.ids, trip.fees);
  $('detail').hidden = !trip;
  if (!trip) return;
  $('net').classList.toggle('loss', !current || (current.result.netEur !== null && current.result.netEur <= 0));
  if (!current) {
    $('net').textContent = 'Рейс не укладывается в вес, место или даты при этих параметрах.';
    for (const id of ['lines', 'stops', 'extra', 'hazards', 'take', 'cumulative']) $(id).replaceChildren();
    $('cumulative-note').textContent = '';
    $('safety').textContent = '';
    $('timing').textContent = '';
    $('back').textContent = '';
    $('loads').replaceChildren(...trip.ids.map((id) => loadCard(offerById(id), trip.ids.length > 1)));
    return;
  }
  const { plan, estimate, road, result } = current;
  $('timing').replaceChildren('Срок: ', timingTip(timingOf(plan, road)));
  $('back').replaceChildren('Заявки в регионе выгрузки: ', backTip(backOf(plan)));
  const priced = result.netEur !== null;
  const known = plan.offers.filter((o) => o.priceEur).length;
  $('net').textContent = priced
    ? `Чистыми водителю: ${eur(result.netEur)} (≈ ${pln(result.netEur)}) · ${eur(result.netPerDay)} в день`
    : `Чтобы не уйти в минус, берите не дешевле ${eur(result.breakEvenEur)} (≈ ${pln(result.breakEvenEur)}) за рейс: это ${rate(result.minRate)} пути с грузом. Цена указана у ${known} из ${plan.offers.length}.`;
  const safety = safetyOf(plan, road);
  $('safety').replaceChildren('Безопасность: ', riskTip(safety.level, safety.hazards));
  renderTake(plan, result);
  const order = ['danger', 'caution', 'unknown', 'info'];
  $('hazards').replaceChildren(
    ...[...safety.hazards]
      .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))
      .map((h) =>
        el('li', {}, [
          riskTip(h.level, [h]),
          ` ${h.text}`,
          el('span', { class: 'muted', text: ` — ${[h.date, h.where, h.source].filter(Boolean).join(' · ')}` }),
          ...(isLink(h.url) ? [' ', el('a', { href: h.url, target: '_blank', rel: 'noopener noreferrer', text: 'источник' })] : []),
        ])),
  );
  const row = (label, value) => el('tr', {}, [el('td', { text: label }), el('td', { text: value })]);
  $('lines').replaceChildren(
    row('Доход за грузы', priced ? eur(result.revenueEur) : 'цена не указана'),
    ...result.lines.map((l) => row(l.label, `− ${eur(l.eur)}`)),
    ...(priced
      ? [row('Подоходный налог', `− ${eur(result.tax.incomeTax)}`), row('Взнос на здоровье с прибыли', `− ${eur(result.tax.health)}`), row('Чистыми', eur(result.netEur))]
      : [row('Расходы всего', eur(result.costEur)), row('Минимальная цена с налогами', eur(result.breakEvenEur))]),
  );
  $('loads').replaceChildren(
    ...(carriesTogether(plan) ? [el('li', { class: 'needs', text: FIT_CHECK })] : []),
    ...plan.offers.map((o) => loadCard(o, plan.offers.length > 1)),
    ...(trip.removed.length ? [el('li', {}, [el('button', { type: 'button', text: 'Вернуть снятый груз', onclick: () => putBack(trip) })])] : []),
  );
  $('stops').replaceChildren(
    el('li', { text: `Выезд ${stamp(plan.start)}: ${data.base.label}` }),
    ...plan.schedule.map((s) => el('li', { text: `${s.type === 'pickup' ? 'погрузка' : 'выгрузка'}: ${s.point.label} · приезд ${stamp(s.arriveH + s.tz)}, срок ${stamp(s.deadlineH + s.tz)}` })),
    ...(settings.returnToBase ? [el('li', { text: `Возврат порожним: ${data.base.label}` })] : []),
  );

  renderCumulative(plan, result);
  const now = tripResult(estimate, settings, trip.fees);
  const extras = data.offers
    .filter((o) => !o.warned && allowedOffer(o, filters) && !trip.ids.includes(o.id))
    .flatMap((o) => {
      const offer = offerById(o.id);
      const longer = addToTrip(estimate, offer, settings, data.base);
      if (!longer) return [];
      const next = tripResult(longer, settings, trip.fees);
      // with both prices the gain is known, otherwise what the load has to pay
      const gain = now.netEur !== null && next.netEur !== null ? next.netEur - now.netEur : null;
      if (gain !== null && gain <= 0) return [];
      return [{ offer, gain, needs: next.breakEvenEur - now.breakEvenEur, km: longer.km - estimate.km }];
    })
    .sort((a, b) => (b.gain ?? -Infinity) - (a.gain ?? -Infinity) || a.needs - b.needs)
    .slice(0, 6);
  $('extra').replaceChildren(
    ...(extras.length
      ? extras.map(({ offer, gain, needs: extra, km }) =>
          el('li', {}, [
            el('strong', { text: `${offer.returnOnly ? 'Обратный: ' : ''}${offer.from.label} → ${offer.to.label}` }),
            el('div', { class: 'muted', text: `${offer.loadDate} · ${offer.weightKg} кг · ${offer.ldm} ldm · крюк ${Math.round(km)} км` }),
            el('div', { text: gain !== null ? `+ ${eur(gain)} чистыми при вашей цене ${eur(offer.priceEur)}` : `Окупается, если за него платят не меньше ${eur(Math.max(0, extra))}` }),
            el('button', { type: 'button', text: 'Добавить в рейс', onclick: () => { trip.ids.push(offer.id); trip.removed = trip.removed.filter((id) => id !== offer.id); trip.edited = true; render(); } }),
          ]))
      : [el('li', { text: 'Подходящих догрузок нет.' })]),
  );
}

const cashOnRoad = (result) => result.lines.filter((l) => CASH.includes(l.key)).reduce((n, l) => n + l.eur, 0);

const REGIMES = { ryczalt: 'Ryczałt', liniowy: 'Liniowy 19%', skala: 'Skala 12/32%' };

let cashOnly = false;

function renderCumulative(plan, result) {
  const c = cumulativeByDay(plan, result, { cashOnly });
  const first = Math.floor(plan.start / 24);
  const date = (day) => stamp((first + day) * 24).slice(0, 5);
  const signed = (x) => `${x < 0 ? '−' : x > 0 ? '+' : ''}${eur(Math.abs(x))}`;
  const row = (cells, tag = 'td') => el('tr', {}, cells.map((v) => el(tag, { text: v })));
  const withPay = c.paid.known;
  $('cumulative').replaceChildren(
    row(['День', 'Расходы за день', 'Доход (по разгрузке)', 'Накоплено по разгрузке', ...(withPay ? ['Накоплено по оплате'] : [])], 'th'),
    ...c.rows.map((r) => row([`${r.day + 1} · ${date(r.day)}`, r.costEur + r.taxEur > 0 ? `− ${eur(r.costEur + r.taxEur)}` : '—', r.revenueEur ? `+ ${eur(r.revenueEur)}` : '—', signed(r.cumEur), ...(withPay ? [signed(r.cumPaidEur)] : [])])),
  );
  const parts = [];
  if (!c.priced) parts.push('Цена указана не у всех грузов, поэтому показаны только расходы.');
  else {
    parts.push(c.breakEvenDay === null ? 'За время выезда результат не выходит из минуса.' : `В плюс выезд выходит на ${c.breakEvenDay + 1}-й день.`);
    if (c.lowestEur < 0) parts.push(`Больше всего своих денег в деле: ${eur(-c.lowestEur)}.`);
    parts.push(withPay
      ? `По условиям оплаты последние деньги придут на ${c.paid.lastDay + 1}-й день после выезда${c.paid.lastDay >= plan.days ? ', то есть уже после возвращения' : ''}.`
      : 'Срок оплаты указан не у всех грузов, колонка «по оплате» не показана.');
  }
  $('cumulative-note').textContent = parts.join(' ');
}

function renderRegimes() {
  const zl = (x) => `${Math.round(x).toLocaleString('ru-RU')} zł`;
  const list = compareRegimes(settings);
  const row = (cells, tag = 'td') => el('tr', {}, cells.map((c) => el(tag, { text: c })));
  $('regimes').replaceChildren(
    row(['Режим за год', 'Подоходный налог', 'Здоровье', 'Всего', 'Дороже лучшего на'], 'th'),
    ...list.map((r, i) => {
      const tr = row([`${REGIMES[r.mode]}${r.mode === settings.taxMode ? ' (выбран)' : ''}`, zl(r.incomeTax), zl(r.health), zl(r.total), i ? zl(r.total - list[0].total) : 'выгоднее всех']);
      if (!i) tr.className = 'selected';
      return tr;
    }),
  );
}

function renderTake(plan, result) {
  const pay = paymentSummary(plan.offers);
  const wait = pay.days === null ? 'а срок оплаты неизвестен' : `а деньги по условиям заявки придут через ${pay.days} дн`;
  $('take').replaceChildren(
    el('span', { text: `В дороге понадобится около ${eur(cashOnRoad(result))} своих денег, ${wait}. ` }),
    el('button', { type: 'button', text: 'Взял этот рейс', onclick: () => {
      const label = plan.offers.map((o) => `${o.from.label} → ${o.to.label}`).join(' + ');
      journal.unshift(journalEntry({ label, takenAt: new Date().toISOString(), payDays: pay.days, plan, result }));
      saveJournal();
    } }),
  );
}

const ACTUAL = { revenueEur: 'Получено, €', fuelL: 'Топливо, л', km: 'Пробег, км', extraEur: 'Расходы сверх расчёта, €' };

function saveJournal() {
  if (!writeJson(storage, KEYS.journal, journal)) $('status').textContent = 'Журнал не сохранился: хранилище браузера заполнено или закрыто.';
  renderJournal();
}

function renderJournal() {
  $('journal').replaceChildren(
    ...(journal.length
      ? journal.map((entry) => {
          const real = actualResult(entry, settings);
          const inputs = Object.entries(ACTUAL).map(([key, label]) => {
            const input = el('input', { type: 'number', min: '0', step: 'any', value: String(entry.actual[key] ?? '') });
            input.addEventListener('change', () => {
              if (input.value === '') delete entry.actual[key];
              else entry.actual[key] = Number(input.value);
              saveJournal();
            });
            return el('label', {}, [label, input]);
          });
          return el('li', {}, [
            el('strong', { text: entry.label }),
            el('div', { class: 'muted', text: `Взят ${entry.takenAt.slice(0, 10)} · ${entry.estimate.netEur === null ? `минимальная цена ${eur(entry.estimate.breakEvenEur)}` : `ожидали чистыми ${eur(entry.estimate.netEur)}`} при ${Math.round(entry.estimate.km)} км` }),
            el('div', { class: 'grid' }, inputs),
            el('div', { text: real
              ? `На деле чистыми ${eur(real.netEur)}${real.diffEur === null ? '' : ` (${real.diffEur >= 0 ? '+' : ''}${eur(real.diffEur)} к расчёту)`}${real.consumption ? ` · расход ${real.consumption.toFixed(1)} л/100 км` : ''}`
              : 'Впишите полученную сумму, чтобы сравнить с расчётом.' }),
            el('button', { type: 'button', text: 'Удалить запись', onclick: () => {
              if (!window.confirm(`Удалить запись «${entry.label}» из журнала?`)) return;
              journal = journal.filter((x) => x !== entry);
              saveJournal();
            } }),
          ]);
        })
      : [el('li', { text: 'Пока пусто. Откройте рейс и нажмите «Взял этот рейс».' })]),
  );
}
$('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(journal, null, 2)], { type: 'application/json' }));
  el('a', { href: url, download: 'journal.json' }).click();
  URL.revokeObjectURL(url);
});

function render() {
  closeRiskTip();
  writeJson(storage, KEYS.trips, packTrips(trips, data.offers, readJson(storage, KEYS.trips, {}) ?? {}));
  renderTrips();
  renderDetail();
  for (const input of $('fees').elements) input.value = trips[selected]?.fees[input.name] ?? '';
}

function buildSettingsForm() {
  $('settings').replaceChildren(
    ...Object.entries(FIELDS).map(([key, [label, options]]) => {
      let input;
      if (options) {
        input = el('select', { name: key }, Object.entries(options).map(([value, text]) => el('option', { value, text })));
        input.value = settings[key];
      } else if (typeof DEFAULTS[key] === 'boolean') {
        input = el('input', { name: key, type: 'checkbox' });
        input.checked = settings[key];
      } else {
        input = el('input', { name: key, type: 'number', min: '0', step: 'any', value: String(settings[key]) });
      }
      return el('label', {}, [label, input]);
    }),
  );
}

$('settings').addEventListener('submit', (e) => e.preventDefault());
$('settings').addEventListener('change', () => {
  const raw = {};
  for (const input of $('settings').elements) raw[input.name] = input.type === 'checkbox' ? input.checked : input.value;
  settings = sanitizeSettings(raw);
  writeJson(storage, KEYS.settings, settings);
  writeJson(storage, KEYS.costs, Object.fromEntries(SHARED.map((k) => [k, settings[k]])));
  renderJournal();
  renderRegimes();
  if (data) render();
});
$('reset').addEventListener('click', () => {
  settings = { ...DEFAULTS };
  writeJson(storage, KEYS.settings, settings);
  writeJson(storage, KEYS.costs, Object.fromEntries(SHARED.map((k) => [k, settings[k]])));
  buildSettingsForm();
  renderRegimes();
  if (data) render();
});
$('cumulative-cash').addEventListener('change', (e) => {
  cashOnly = e.target.checked;
  render();
});
$('fees').addEventListener('submit', (e) => e.preventDefault());
$('fees').addEventListener('change', (e) => {
  const { name, value } = e.target;
  if (value === '' || !(Number(value) >= 0)) delete trips[selected].fees[name];
  else trips[selected].fees[name] = Number(value);
  trips[selected].edited = true;
  render();
});

/** Trips and regions as the filters see them. */
function applyFilters() {
  market = data.market && { ...data.market, points: data.market.points.filter((p) => allowedPoint(p, filters)) };
  // the build picks trips for a plain van; other equipment means picking again here
  const ids = filters.fridge && filters.lift && filters.adr
    ? data.trips
    : [
        ...selectTrips(data.offers.filter((o) => !o.warned && !o.returnOnly && allowedOffer(o, filters)), settings, data.base),
        ...data.trips.filter((t) => data.offers.find((o) => o.id === t[0])?.warned),
      ];
  const picked = ids.map((list) => ({ key: tripKey(list), ids: list }));
  trips = restoreTrips(picked, readJson(storage, KEYS.trips, {}) ?? {}, data.offers);
  selected = 0;
}

function buildFilters() {
  $('filters').replaceChildren(
    el('span', { text: 'Скрыть:' }),
    ...Object.entries(FILTER_LABELS).map(([key, label]) => {
      const input = el('input', { type: 'checkbox', name: key });
      input.checked = filters[key];
      return el('label', {}, [input, label]);
    }),
    el('span', { id: 'hidden-count', role: 'status' }),
  );
}
$('filters').addEventListener('submit', (e) => e.preventDefault());
$('filters').addEventListener('change', (e) => {
  filters = sanitizeFilters({ ...filters, [e.target.name]: e.target.checked });
  writeJson(storage, FILTERS_KEY, filters);
  if (!data) return;
  if (['fridge', 'lift', 'adr'].includes(e.target.name)) applyFilters();
  render();
});

function show(json) {
  if (!Array.isArray(json?.offers) || !Array.isArray(json.trips) || !json.base) throw new Error('bad file');
  data = json;
  safetyCache.clear();
  events = null;
  applyFilters();
  const regions = json.market ? `по регионам ${json.market.collected}/${json.market.total}` : 'регионы не собраны';
  $('status').textContent = `Срез ${json.snapshot} · грузов ${json.offers.filter((o) => !o.returnOnly).length} · ${regions} · база ${json.base.label}`;
  $('import').hidden = true;
  render();
}

$('import').querySelector('input').addEventListener('change', async (e) => {
  try {
    const json = JSON.parse(await e.target.files[0].text());
    show(json);
    if (!saveData(storage, json)) $('status').textContent += ' · файл не сохранился в браузере, после перезагрузки выберите его снова';
    else $('import').hidden = false;
  } catch {
    $('status').textContent = 'Не удалось прочитать файл: нужен dashboard.json.';
  }
});

$('tomtom').value = tomtomKey;
$('tomtom').addEventListener('change', () => {
  tomtomKey = $('tomtom').value.trim();
  writeJson(storage, KEYS.tomtom, tomtomKey);
  roadsCache.clear();
  if (data) render();
});

buildSettingsForm();
buildFilters();
renderJournal();
renderRegimes();
const loaded = await loadData(fetch.bind(window), storage);
if (loaded) {
  show(loaded.data);
  if (loaded.from === 'browser') {
    $('status').textContent += ' · сохранённая копия';
    $('import').hidden = false; // the way to bring a newer file
  }
} else {
  $('status').textContent = 'Данных нет. Соберите их командой node tools/update.mjs или откройте файл.';
  $('import').hidden = false;
}
