// Photon (OpenStreetMap-based) geocoder: free, CORS-enabled, no key.
// Swap this module to change the geocoder; keep the returned shape.

const ENDPOINT = 'https://photon.komoot.io/api/';

/** @returns {Promise<{label:string, lat:number, lon:number, country:string}[]>} */
export async function geocode(query, { signal } = {}) {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `${ENDPOINT}?${new URLSearchParams({ q, limit: '5', lang: 'en' })}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Geocoder HTTP ${res.status}`);
  const data = await res.json();
  return (data.features ?? []).map((f) => {
    const p = f.properties ?? {};
    const [lon, lat] = f.geometry.coordinates;
    const label = [p.name, p.city && p.city !== p.name ? p.city : null, p.country]
      .filter(Boolean)
      .join(', ');
    return { label, lat, lon, country: p.countrycode ?? '' };
  });
}
