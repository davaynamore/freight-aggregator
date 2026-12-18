// Road routing through several waypoints.
// Default: public OSRM demo server (no key, car profile, fair-use only).
// Optional: OpenRouteService with the user's own key (kept in the browser only).
// Both return the same shape; add a provider by returning it too.

const TIMEOUT_MS = 15000;

async function fetchJson(url, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    if (!res.ok) throw new Error(`Routing HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const toLatLng = (coords) => coords.map(([lon, lat]) => [lat, lon]);

async function osrmRoute(points) {
  const path = points.map((p) => `${p.lon},${p.lat}`).join(';');
  const data = await fetchJson(
    `https://router.project-osrm.org/route/v1/driving/${path}?overview=full&geometries=geojson`,
  );
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || !route) throw new Error(`OSRM: ${data.code ?? 'no route'}`);
  return {
    provider: 'OSRM',
    latLngs: toLatLng(route.geometry.coordinates),
    distanceKm: route.distance / 1000,
    durationS: route.duration,
    legs: route.legs.map((l) => ({ distanceKm: l.distance / 1000, durationS: l.duration })),
  };
}

async function orsRoute(points, key) {
  const data = await fetchJson('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
    method: 'POST',
    headers: { Authorization: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ coordinates: points.map((p) => [p.lon, p.lat]) }),
  });
  const feature = data.features?.[0];
  if (!feature) throw new Error('ORS: no route');
  const { summary, segments } = feature.properties;
  return {
    provider: 'OpenRouteService',
    latLngs: toLatLng(feature.geometry.coordinates),
    distanceKm: summary.distance / 1000,
    durationS: summary.duration,
    legs: segments.map((s) => ({ distanceKm: s.distance / 1000, durationS: s.duration })),
  };
}

/** @param {{lat:number, lon:number}[]} points at least two waypoints */
export function buildRoute(points, { orsKey = '' } = {}) {
  return orsKey ? orsRoute(points, orsKey) : osrmRoute(points);
}
