import { roadKmEstimate } from '../geo.js';

// Provider contract (every load source implements it):
//   { id: string, name: string, search(): Promise<Load[]> }
// Load shape:
//   { id, source, origin:{city,country,lat,lon}, destination:{...}, pickupDate:'YYYY-MM-DD',
//     weightKg, vehicleTypes:string[], cargo, priceEur, distanceKm? }

const CITIES = {
  Berlin: ['DE', 52.52, 13.405],
  Hamburg: ['DE', 53.551, 9.994],
  München: ['DE', 48.137, 11.575],
  Frankfurt: ['DE', 50.11, 8.682],
  Köln: ['DE', 50.938, 6.96],
  Warszawa: ['PL', 52.23, 21.012],
  Wrocław: ['PL', 51.108, 17.039],
  Gdańsk: ['PL', 54.352, 18.646],
  Katowice: ['PL', 50.259, 19.022],
  Praha: ['CZ', 50.075, 14.437],
  Wien: ['AT', 48.208, 16.373],
  Bratislava: ['SK', 48.149, 17.107],
  Budapest: ['HU', 47.498, 19.04],
  Ljubljana: ['SI', 46.057, 14.506],
  București: ['RO', 44.427, 26.103],
  Paris: ['FR', 48.857, 2.352],
  Lyon: ['FR', 45.764, 4.836],
  Amsterdam: ['NL', 52.37, 4.896],
  Rotterdam: ['NL', 51.922, 4.479],
  Bruxelles: ['BE', 50.85, 4.352],
  Zürich: ['CH', 47.377, 8.541],
  Milano: ['IT', 45.464, 9.19],
  Torino: ['IT', 45.07, 7.686],
  Roma: ['IT', 41.903, 12.496],
  Barcelona: ['ES', 41.385, 2.173],
  Madrid: ['ES', 40.417, -3.704],
  Valencia: ['ES', 39.47, -0.376],
  Lisboa: ['PT', 38.722, -9.139],
  København: ['DK', 55.676, 12.568],
  Stockholm: ['SE', 59.329, 18.069],
};

// [from, to, weightKg, rateEurPerKm, vehicleTypes, pickupInDays, cargo]
const ROWS = [
  ['Berlin', 'Warszawa', 1200, 1.25, ['van', 'box'], 0, 'Электроника, паллеты'],
  ['Hamburg', 'Köln', 800, 1.4, ['van'], 0, 'Запчасти'],
  ['München', 'Milano', 2400, 1.2, ['box', 'curtain'], 1, 'Мебельная фурнитура'],
  ['Frankfurt', 'Paris', 1800, 1.3, ['box'], 1, 'Промышленное оборудование'],
  ['Warszawa', 'Praha', 950, 1.35, ['van', 'box'], 0, 'Одежда, коробки'],
  ['Wrocław', 'Berlin', 2800, 1.15, ['curtain', 'box'], 2, 'Строительные материалы'],
  ['Gdańsk', 'Hamburg', 600, 1.5, ['van'], 1, 'Срочные документы и образцы'],
  ['Katowice', 'Wien', 3100, 1.1, ['curtain'], 2, 'Металлоизделия'],
  ['Praha', 'München', 1500, 1.3, ['box', 'van'], 1, 'Автокомпоненты'],
  ['Wien', 'Budapest', 700, 1.45, ['van'], 0, 'Медицинские расходники'],
  ['Bratislava', 'Praha', 2200, 1.2, ['box', 'curtain'], 3, 'Бытовая техника'],
  ['Budapest', 'București', 1900, 1.1, ['box'], 2, 'Продукты питания (сухие)'],
  ['Ljubljana', 'Milano', 1100, 1.35, ['van', 'box'], 1, 'Спортивные товары'],
  ['Paris', 'Lyon', 2600, 1.25, ['box', 'curtain'], 0, 'Оборудование для кафе'],
  ['Lyon', 'Barcelona', 1700, 1.2, ['box'], 2, 'Косметика'],
  ['Paris', 'Bruxelles', 900, 1.5, ['van'], 0, 'Экспресс-посылки'],
  ['Bruxelles', 'Amsterdam', 1300, 1.4, ['van', 'box'], 1, 'Цветочная упаковка'],
  ['Amsterdam', 'Hamburg', 2000, 1.3, ['box', 'curtain'], 1, 'Оборудование, паллеты'],
  ['Rotterdam', 'Köln', 3300, 1.1, ['curtain'], 0, 'Тара и упаковка'],
  ['Köln', 'Zürich', 1400, 1.3, ['box'], 2, 'Часовые компоненты'],
  ['Zürich', 'Torino', 800, 1.4, ['van'], 3, 'Лабораторное оборудование'],
  ['Milano', 'Roma', 2900, 1.05, ['curtain', 'box'], 1, 'Плитка'],
  ['Torino', 'Lyon', 1250, 1.3, ['van', 'box'], 2, 'Автозапчасти'],
  ['Roma', 'Milano', 1600, 1.0, ['box'], 4, 'Продукты питания'],
  ['Barcelona', 'Valencia', 2100, 1.15, ['box', 'curtain'], 0, 'Керамика'],
  ['Valencia', 'Madrid', 1000, 1.3, ['van'], 1, 'Фрукты (ящики)'],
  ['Madrid', 'Lisboa', 2500, 1.1, ['box'], 2, 'Текстиль'],
  ['Madrid', 'Barcelona', 700, 1.35, ['van', 'box'], 3, 'Мелкая бытовая техника'],
  ['Lisboa', 'Madrid', 1800, 1.0, ['box', 'curtain'], 4, 'Консервы'],
  ['København', 'Hamburg', 1100, 1.4, ['van', 'box'], 1, 'Мебель, разобранная'],
  ['Stockholm', 'København', 2300, 1.2, ['box'], 3, 'Электроинструмент'],
  ['Hamburg', 'Berlin', 3400, 1.0, ['curtain'], 0, 'Стройматериалы (тяжёлые)'],
  ['Berlin', 'Praha', 1000, 1.45, ['van'], 1, 'Срочные запчасти'],
  ['München', 'Wien', 2700, 1.15, ['box', 'curtain'], 2, 'Мебель'],
  ['Warszawa', 'Gdańsk', 1500, 1.35, ['van', 'box'], 0, 'Товары интернет-магазина'],
  ['Katowice', 'Warszawa', 2000, 1.2, ['box'], 1, 'Автокомпоненты'],
  ['Frankfurt', 'München', 600, 1.5, ['van'], 0, 'Документы и образцы'],
  ['București', 'Budapest', 1400, 1.15, ['box', 'van'], 3, 'Текстиль'],
];

const city = (name) => {
  const entry = CITIES[name];
  if (!entry) throw new Error(`Unknown demo city: ${name}`);
  const [country, lat, lon] = entry;
  return { city: name, country, lat, lon };
};

const isoDay = (base, plusDays) => {
  const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + plusDays));
  return d.toISOString().slice(0, 10);
};

/** Deterministic for a given `today`, so tests can pin it. */
export function buildDemoLoads(today = new Date()) {
  return ROWS.map(([from, to, weightKg, rate, vehicleTypes, inDays, cargo], i) => {
    const origin = city(from);
    const destination = city(to);
    const km = roadKmEstimate(origin, destination);
    return {
      id: `demo-${i + 1}`,
      source: 'demo',
      origin,
      destination,
      pickupDate: isoDay(today, inDays),
      weightKg,
      vehicleTypes,
      cargo,
      distanceKm: Math.round(km),
      priceEur: Math.max(60, Math.round((km * rate) / 10) * 10),
    };
  });
}

export const demoProvider = {
  id: 'demo',
  name: 'Демо-данные',
  async search() {
    return buildDemoLoads();
  },
};
