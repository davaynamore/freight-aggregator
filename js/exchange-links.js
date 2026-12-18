// Pure helpers for the "search on the exchanges" panel (no DOM, unit-tested).
//
// No exchange here accepts a pre-filled route in a URL that works without an
// account (checked 2026-12-19, see js/data/services.js), so the panel opens each
// exchange's own search page and hands the driver the route as text to paste.

const place = (p) => [p?.city, p?.country].filter(Boolean).join(', ');

/** "Hamburg, DE → Köln, DE"; an empty side is shown as "…". */
export function routeText(from, to) {
  return `${place(from) || '…'} → ${place(to) || '…'}`;
}

/** Services that have a verified search or catalog page, in the given order. */
export function searchTargets(services) {
  return services
    .filter((s) => typeof s.searchUrl === 'string' && s.searchUrl.startsWith('https://'))
    .map((s) => ({ id: s.id, name: s.name, url: s.searchUrl, note: s.searchNote }));
}
