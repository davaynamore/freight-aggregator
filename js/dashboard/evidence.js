// Shows the very data behind a weather or official warning. Everything from the
// address bar or a file goes into the page as text, never as markup.
import { el } from '../dom.js';
import { readJson } from '../storage.js';
import { allowedPoint, FILTERS_KEY, sanitizeFilters } from './filters.js';
import { RADIUS_KM, regionLoads } from './return.js';

const params = new URLSearchParams(location.search);
const show = (title, ...nodes) => {
  document.getElementById('title').textContent = title;
  document.getElementById('content').replaceChildren(...nodes);
};
const p = (text) => el('p', { text });
const external = (url, text) => el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text });

async function weather() {
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));
  const date = params.get('d') ?? '';
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error('bad address');
  const url = `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
    latitude: String(lat), longitude: String(lon), start_date: date, end_date: date, timezone: 'UTC',
    hourly: 'temperature_2m,precipitation,snowfall,wind_gusts_10m,weather_code',
  })}`;
  const head = [
    p(`Точка ${lat}, ${lon} · ${date} · время UTC`),
    p(`Почему метка: ${params.get('t') ?? ''}. Значения за сутки при проверке: ${params.get('v') || 'нет данных'}.`),
    p('Ниже прогноз Open-Meteo на этот день, запрошенный только что: он мог измениться после проверки.'),
  ];
  const links = [
    el('p', {}, [external(url, 'Исходный ответ Open-Meteo (JSON)')]),
    el('p', {}, [external(`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=9/${lat}/${lon}`, 'Эта точка на карте')]),
  ];
  const res = await fetch(url);
  if (!res.ok) {
    show('Прогноз недоступен', ...head, p(`Open-Meteo ответил ${res.status}. Возможно, дата ещё за пределами прогноза.`), ...links);
    return;
  }
  const { hourly: h } = await res.json();
  const row = (cells, tag = 'td') => el('tr', {}, cells.map((c) => el(tag, { text: String(c ?? '—') })));
  const table = el('table', {}, [
    el('thead', {}, [row(['Час', 'Температура, °C', 'Осадки, мм', 'Снег, см', 'Порывы, км/ч', 'Код погоды'], 'th')]),
    el('tbody', {}, h.time.map((time, i) => {
      const tr = row([time.slice(11), h.temperature_2m[i], h.precipitation[i], h.snowfall[i], h.wind_gusts_10m[i], h.weather_code[i]]);
      if (h.temperature_2m[i] <= 0 && h.precipitation[i] > 0) tr.className = 'selected';
      return tr;
    })),
  ]);
  show('Прогноз на участке маршрута', ...head, el('div', { class: 'table-wrap' }, [table]), p('Выделены часы с осадками при нуле и ниже.'), ...links);
}

async function official() {
  const res = await fetch('stats/transeu/dashboard.json', { cache: 'no-store' });
  const { safety } = await res.json();
  const w = safety?.warnings?.find((x) => x.id === params.get('w'));
  if (!w) {
    show('Предупреждение не найдено', p('Данные обновились, и этого предупреждения в них больше нет.'));
    return;
  }
  show(`${w.cc}: ${w.event}`,
    p(`${w.area} · с ${w.from} по ${w.to}`),
    p(w.sender ?? ''),
    p(w.description ?? ''),
    p(w.instruction ?? ''),
    el('p', {}, [external(`https://feeds.meteoalarm.org/api/v1/warnings/feeds-${w.feed}/${encodeURIComponent(w.id)}`, 'Оригинал предупреждения в MeteoAlarm (JSON)')]),
  );
}

async function backhaul() {
  const res = await fetch('stats/transeu/dashboard.json', { cache: 'no-store' });
  const { market, base } = await res.json();
  const point = { lat: Number(params.get('lat')), lon: Number(params.get('lon')) };
  if (!market || !Number.isFinite(point.lat) || !Number.isFinite(point.lon)) throw new Error('no data');
  const filters = sanitizeFilters(readJson(window.localStorage, FILTERS_KEY, {}));
  const { near, homeward } = regionLoads(point, { ...market, points: market.points.filter((x) => allowedPoint(x, filters)) }, base);
  const row = (cells, tag = 'td') => el('tr', {}, cells.map((c) => el(tag, { text: String(c) })));
  const rows = [...homeward, ...near.filter((x) => !homeward.includes(x))].map((x) => {
    const tr = row([x[0], x[1], x[2], `${x[3]} кг`]);
    if (homeward.includes(x)) tr.className = 'selected';
    return tr;
  });
  show(`Грузы из этого региона (радиус ${RADIUS_KM} км)`,
    p(`Точка ${point.lat}, ${point.lon}. Всего ${near.length}, в сторону дома ${homeward.length} (выделены).`),
    p(`Список биржи от ${market.taken.slice(0, 10)}: собрано ${market.collected} из ${market.total}. Это один день, учтены ваши фильтры.`),
    el('div', { class: 'table-wrap' }, [el('table', {}, [el('thead', {}, [row(['Загрузка', 'Выгрузка', 'Дата', 'Вес'], 'th')]), el('tbody', {}, rows)])]),
    el('p', {}, [external('https://platform.trans.eu/exchange/offers', 'Проверить на бирже Trans.eu')]),
  );
}

try {
  await (params.has('back') ? backhaul() : params.has('w') ? official() : weather());
} catch {
  show('Не удалось загрузить данные', p('Проверьте соединение и откройте ссылку из дашборда ещё раз.'));
}
