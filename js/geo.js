// Pure geometry helpers. No DOM, no network: safe to unit-test under node.

/** Typical ratio of road distance to straight-line distance in Europe. */
export const ROAD_FACTOR = 1.25;

const EARTH_RADIUS_KM = 6371;
const toRad = (deg) => (deg * Math.PI) / 180;

/** Great-circle distance between two {lat, lon} points, in km. */
export function haversineKm(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Rough road distance used for ranking before a real route is requested. */
export function roadKmEstimate(a, b) {
  return haversineKm(a, b) * ROAD_FACTOR;
}
