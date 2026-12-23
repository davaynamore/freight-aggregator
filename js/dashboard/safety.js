// Turns public warnings and forecasts into hazards on a planned trip. Pure functions.
// Rule: anything that could not be checked is "unknown", never "ok".
import { haversineKm } from '../geo.js';

const SAMPLE_KM = 100;
const EVENT_KM = 150;
const EVENT_MAX_AGE_DAYS = 10;
const TRANSIT_FROM_PL = {
  FR: ['DE'], NL: ['DE'], BE: ['DE'], LU: ['DE'], DK: ['DE'], ES: ['DE', 'FR'], PT: ['DE', 'FR', 'ES'],
  IT: ['CZ', 'AT'], HR: ['CZ', 'AT', 'SI'], SI: ['CZ', 'AT'], AT: ['CZ'], SK: ['CZ'],
  HU: ['CZ', 'SK'], RO: ['SK', 'HU'], BG: ['SK', 'HU', 'RO'], GR: ['SK', 'HU', 'RS', 'MK'],
  EE: ['LT', 'LV'], LV: ['LT'], FI: ['LT', 'LV', 'EE'],
};
const isoDay = (hour) => new Date(hour * 3600000).toISOString().slice(0, 10);

/** The point a share `f` of the way along a line of [lat, lon] pairs. */
function along(path) {
  const gaps = path.slice(1).map((p, i) => haversineKm({ lat: path[i][0], lon: path[i][1] }, { lat: p[0], lon: p[1] }));
  const total = gaps.reduce((a, b) => a + b, 0);
  return {
    total,
    at(f) {
      let left = f * total;
      let i = 0;
      while (i < gaps.length - 1 && left > gaps[i]) left -= gaps[i++];
      const share = gaps[i] ? Math.min(1, left / gaps[i]) : 0;
      return { lat: path[i][0] + (path[i + 1][0] - path[i][0]) * share, lon: path[i][1] + (path[i + 1][1] - path[i][1]) * share };
    },
  };
}

/** Points every ~100 km along the road (straight legs until it is known), each with the day the van is there. */
export function routeSamples(trip) {
  return trip.legs.flatMap((leg) => {
    const line = along(leg.path?.length > 1 ? leg.path : [[leg.from.lat, leg.from.lon], [leg.to.lat, leg.to.lon]]);
    const steps = Math.max(1, Math.ceil((leg.path ? line.total : leg.km) / SAMPLE_KM));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const f = i / steps;
      return {
        ...line.at(f),
        date: isoDay(leg.departH + (leg.arriveH - leg.departH) * f),
        where: `${leg.from.label} → ${leg.to.label}`,
      };
    });
  });
}

export function routeCountries(trip) {
  const all = trip.legs.flatMap(({ from, to }) => [from.cc, to.cc, ...(TRANSIT_FROM_PL[from.cc] ?? []), ...(TRANSIT_FROM_PL[to.cc] ?? [])]);
  return [...new Set(all)];
}

const WEATHER = [
  ['danger', 'freezing-rain', 'Ледяной дождь', (d) => [56, 57, 66, 67].includes(d.code)],
  ['danger', 'snow', 'Сильный снегопад', (d) => d.snowCm >= 20],
  ['caution', 'snow', 'Снегопад', (d) => d.snowCm >= 5 && d.snowCm < 20],
  ['caution', 'ice', 'Возможен гололёд', (d) => d.tMin <= 0 && d.rainMm > 0.5 && ![56, 57, 66, 67].includes(d.code)],
  ['danger', 'wind', 'Штормовые порывы ветра', (d) => d.gustKmh >= 100],
  ['caution', 'wind', 'Сильный боковой ветер', (d) => d.gustKmh >= 75 && d.gustKmh < 100],
  ['danger', 'rain', 'Очень сильный дождь, риск затопления', (d) => d.rainMm >= 60],
  ['caution', 'rain', 'Сильный дождь', (d) => d.rainMm >= 30 && d.rainMm < 60],
  ['caution', 'fire-weather', 'Жара, сушь и ветер: пожароопасная погода', (d) => d.tMax >= 32 && d.rainMm < 1 && d.gustKmh >= 40],
];

const ADVICE = {
  'freezing-rain': 'Дорога и кузов покрываются льдом. Перенесите выезд или переждите на стоянке: цепи и зимние шины тут почти не помогают.',
  ice: 'Зимние шины, большая дистанция, осторожно на мостах, в лесу и ранним утром. Заложите запас времени.',
  snow: 'Возможны заносы и перекрытия. Проверьте шины и цепи, возьмите тёплые вещи, воду и полный бак.',
  wind: 'Высокий кузов сносит, особенно порожний. Снизьте скорость на мостах и открытых участках, паромы могут отменяться.',
  rain: 'Не въезжайте в воду на дороге, выбирайте объезд низин и участков у рек. Проверьте, не подтоплены ли адреса погрузки и выгрузки.',
  'fire-weather': 'Следите за дымом и сводками пожарных, не паркуйтесь на сухой траве, держите воду и огнетушитель.',
  'no-forecast': 'Прогноза на эти даты ещё нет (он даётся на 16 дней). Проверьте ещё раз ближе к выезду.',
  WF: 'Дороги рядом могут перекрыть, видимость в дыму резко падает. Узнайте объезд и не въезжайте в задымление.',
  FL: 'Дороги и мосты могут быть закрыты. Проверьте сводки дорожной службы и доступность адресов до выезда.',
  EQ: 'Возможны повреждения дорог и мостов и повторные толчки. Уточните проходимость маршрута.',
  TC: 'Переждите шторм на защищённой стоянке, паромы и мосты могут быть закрыты.',
  'no-events': 'Откройте карту GDACS вручную и проверьте регионы по пути.',
  conflict: 'Прочитайте, какие регионы названы опасными, проверьте, идёт ли маршрут через них, и действует ли там ваша страховка машины и груза.',
  'no-advisory': 'Проверьте эту страну вручную на сайте МИД до того, как брать груз.',
  official: 'Откройте карту предупреждений и проверьте, проходит ли маршрут через названные регионы.',
};
const GDACS_URL = 'https://www.gdacs.org/';
const METEOALARM_URL = 'https://meteoalarm.org/en/live/';
const SLUG = {
  AT: 'austria', BE: 'belgium', BG: 'bulgaria', CH: 'switzerland', CZ: 'czechia', DE: 'germany', DK: 'denmark',
  EE: 'estonia', ES: 'spain', FI: 'finland', FR: 'france', GR: 'greece', HR: 'croatia', HU: 'hungary',
  IE: 'ireland', IT: 'italy', LT: 'lithuania', LU: 'luxembourg', LV: 'latvia', MD: 'moldova', MK: 'north-macedonia',
  NL: 'netherlands', PL: 'poland', PT: 'portugal', RO: 'romania', RS: 'serbia', SE: 'sweden', SI: 'slovenia',
  SK: 'slovakia', UA: 'ukraine',
};
export const adviceSlug = (cc) => SLUG[cc];
const adviceUrl = (cc) => `https://www.gov.uk/foreign-travel-advice/${SLUG[cc] ? `${SLUG[cc]}/warnings-and-insurance` : ''}`;

const forecastUrl = (p, text, detail) =>
  `evidence.html?${new URLSearchParams({ lat: p.lat.toFixed(2), lon: p.lon.toFixed(2), d: p.date, t: text, v: detail })}`;

const num = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const dayValues = (d) => `мин. ${num(d.tMin)} °C, макс. ${num(d.tMax)} °C, осадки ${num(d.rainMm)} мм, снег ${num(d.snowCm)} см, порывы ${num(d.gustKmh)} км/ч`;

const hazard = (level, kind, text, source, extra = {}) => ({ level, kind, text, source, advice: ADVICE[kind], ...extra });
const advisory = (level, kind, cc, text) => hazard(level, kind, text, 'МИД Великобритании', { url: adviceUrl(cc) });

/** One entry per danger and stretch, with all its days, worst first. */
export function groupHazards(hazards) {
  const order = ['danger', 'caution', 'unknown', 'info'];
  const groups = new Map();
  for (const h of hazards) {
    const key = [h.level, h.kind, h.text, h.where].join('|');
    const g = groups.get(key) ?? { ...h, dates: [] };
    if (h.date && !g.dates.includes(h.date)) g.dates.push(h.date);
    groups.set(key, g);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, dates: g.dates.sort() }))
    .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}

/** @param forecasts one {date: day} map per point, or null when the request failed. */
export function weatherHazards(points, forecasts) {
  const found = new Map();
  let missing = null;
  points.forEach((p, i) => {
    const day = forecasts?.[i]?.[p.date];
    if (!day) {
      missing ??= p;
      return;
    }
    for (const [level, kind, text, test] of WEATHER) {
      const key = `${level}|${kind}|${p.date}`;
      if (test(day) && !found.has(key)) found.set(key, hazard(level, kind, text, 'Open-Meteo', { date: p.date, where: p.where, detail: dayValues(day), url: forecastUrl(p, text, dayValues(day)) }));
    }
  });
  if (missing) found.set('unknown', hazard('unknown', 'no-forecast', 'Нет прогноза погоды на часть пути', 'Open-Meteo', { date: missing.date, where: missing.where, url: forecastUrl(missing, 'Нет прогноза', '') }));
  return [...found.values()];
}

const EVENT_NAMES = { WF: 'Лесной пожар', FL: 'Наводнение', EQ: 'Землетрясение', TC: 'Шторм' };

export function eventHazards(points, events) {
  if (!events) return [hazard('unknown', 'no-events', 'Список стихийных бедствий не получен', 'GDACS', { url: GDACS_URL })];
  const first = points.map((p) => p.date).sort()[0];
  return events.flatMap((ev) => {
    if ((Date.parse(first) - Date.parse(ev.until)) / 86400000 > EVENT_MAX_AGE_DAYS) return [];
    if (ev.type === 'EQ' && ev.level !== 'Red') return [];
    const near = points.find((p) => haversineKm(p, ev) <= EVENT_KM);
    if (!near) return [];
    return [hazard(ev.level === 'Red' ? 'danger' : 'caution', ev.type, `${EVENT_NAMES[ev.type] ?? ev.type}: ${ev.name}`, 'GDACS', { where: near.where, url: ev.url || GDACS_URL })];
  });
}

export function countryHazards(countries, advisories) {
  return countries.flatMap((cc) => {
    const a = advisories?.[cc];
    if (!a) return [advisory('unknown', 'no-advisory', cc, `Нет сведений о безопасности для ${cc}`)];
    if (a.full) return [advisory('danger', 'conflict', cc, `${cc}: МИД предостерегает от любых поездок${a.parts ? ' в часть регионов' : ''}`)];
    if (a.partial) return [advisory('caution', 'conflict', cc, `${cc}: МИД не советует поездки без крайней необходимости`)];
    return [];
  });
}

/** Official weather warnings carry region names but no coordinates, so they never exceed "caution". */
export function warningHazards(points, countries, warnings) {
  const dates = new Set(points.map((p) => p.date));
  const groups = new Map();
  for (const w of warnings ?? []) {
    if (!countries.includes(w.cc) || ![...dates].some((d) => d >= w.from && d <= w.to)) continue;
    const key = `${w.cc}|${w.event}`;
    const g = groups.get(key) ?? { w, areas: new Set() };
    g.areas.add(w.area);
    groups.set(key, g);
  }
  return [...groups.values()].map(({ w, areas }) =>
    hazard(w.red ? 'caution' : 'info', 'official', `${w.cc}: ${w.event} (${[...areas].slice(0, 4).join(', ')}${areas.size > 4 ? ` и ещё ${areas.size - 4}` : ''})`, 'MeteoAlarm', { date: w.from, url: w.id ? `evidence.html?w=${encodeURIComponent(w.id)}` : METEOALARM_URL }),
  );
}

export function verdict(hazards) {
  return ['danger', 'caution', 'unknown'].find((level) => hazards.some((h) => h.level === level)) ?? 'ok';
}
