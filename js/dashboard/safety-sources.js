import { adviceSlug } from './safety.js';
// Public sources, no keys. Open-Meteo and GDACS are read by the browser; country
// advice and MeteoAlarm are collected by tools/build-dashboard.mjs.
const getJson = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

// Open-Meteo answers 429 to bursts: one request at a time, with a pause and retries.
let queue = Promise.resolve();
const politely = (url) => {
  const run = async () => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await getJson(url);
      } catch (error) {
        if (attempt === 4) throw error;
        await new Promise((r) => setTimeout(r, attempt * 4000));
      }
    }
  };
  const result = queue.then(run);
  queue = result.catch(() => {});
  return result;
};

/** 16 days, free for non-commercial use: https://open-meteo.com/ */
export async function fetchForecasts(points) {
  const query = new URLSearchParams({
    latitude: points.map((p) => p.lat.toFixed(2)).join(','),
    longitude: points.map((p) => p.lon.toFixed(2)).join(','),
    daily: 'temperature_2m_min,temperature_2m_max,precipitation_sum,snowfall_sum,wind_gusts_10m_max,weather_code',
    forecast_days: '16',
    timezone: 'UTC',
  });
  const body = await politely(`https://api.open-meteo.com/v1/forecast?${query}`);
  return [].concat(body).map(({ daily: d }) =>
    Object.fromEntries(
      d.time.flatMap((date, i) => {
        const day = {
          tMin: d.temperature_2m_min[i], tMax: d.temperature_2m_max[i], rainMm: d.precipitation_sum[i],
          snowCm: d.snowfall_sum[i], gustKmh: d.wind_gusts_10m_max[i], code: d.weather_code[i],
        };
        return Object.values(day).some((v) => v === null) ? [] : [[date, day]];
      }),
    ),
  );
}

export async function fetchEvents() {
  const body = await getJson('https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=FL;WF;EQ;TC&alertlevel=Orange;Red');
  return body.features.map(({ geometry, properties: p }) => ({
    type: p.eventtype, level: p.alertlevel, lon: geometry.coordinates[0], lat: geometry.coordinates[1],
    name: p.name, url: p.url?.report ?? '', until: p.todate.slice(0, 10),
  }));
}

/** "Avoid all travel", even to some regions only, counts as danger. */
export function fromUkStatus(status) {
  const full = status.some((s) => s.startsWith('avoid_all_travel'));
  return {
    full,
    partial: !full && status.some((s) => s.startsWith('avoid_')),
    parts: full && !status.includes('avoid_all_travel_to_whole_country'),
  };
}

/** UK Foreign Office, one page per country. A country that cannot be read is left out. */
export async function fetchAdvisories(countries) {
  const byCountry = {};
  for (const cc of countries) {
    if (!adviceSlug(cc)) continue;
    const page = await getJson(`https://www.gov.uk/api/content/foreign-travel-advice/${adviceSlug(cc)}`).catch(() => null);
    if (page) byCountry[cc] = fromUkStatus(page.details?.alert_status ?? []);
  }
  return byCountry;
}

const FEEDS = {
  AT: 'austria', BE: 'belgium', BG: 'bulgaria', CZ: 'czechia', DE: 'germany', DK: 'denmark', EE: 'estonia',
  ES: 'spain', FI: 'finland', FR: 'france', GR: 'greece', HR: 'croatia', HU: 'hungary', IE: 'ireland',
  IT: 'italy', LT: 'lithuania', LU: 'luxembourg', LV: 'latvia', NL: 'netherlands', PL: 'poland',
  PT: 'portugal', RO: 'romania', SE: 'sweden', SI: 'slovenia', SK: 'slovakia',
};

/** Orange and red warnings only. Returns the countries that could not be read. */
export async function fetchWarnings(countries) {
  const warnings = [];
  const failed = [];
  for (const cc of countries) {
    if (!FEEDS[cc]) { failed.push(cc); continue; }
    try {
      const body = await getJson(`https://feeds.meteoalarm.org/api/v1/warnings/feeds-${FEEDS[cc]}`);
      for (const { alert, uuid } of body.warnings) {
        const info = alert.info.find((i) => i.language?.startsWith('en')) ?? alert.info[0];
        const level = info.parameter?.find((p) => p.valueName === 'awareness_level')?.value ?? '';
        if (!/orange|red/.test(level) || /marine|coastal/i.test(info.event)) continue;
        for (const area of info.area ?? []) {
          warnings.push({ id: uuid, feed: FEEDS[cc], sender: info.senderName, description: info.description, instruction: info.instruction, cc, red: level.includes('red'), event: info.event, area: area.areaDesc, from: (info.onset ?? info.effective).slice(0, 10), to: info.expires.slice(0, 10) });
        }
      }
    } catch {
      failed.push(cc);
    }
  }
  return { warnings, failed };
}
