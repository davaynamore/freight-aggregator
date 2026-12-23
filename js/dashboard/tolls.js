// Rough estimates for a van up to 3.5 t, NOT checked against toll operators.
// The dashboard lets the driver replace them with the real figure.
const PER_KM = { PL: 0.02, FR: 0.1, IT: 0.08, ES: 0.05, PT: 0.09, HR: 0.07, GR: 0.07 };
const VIGNETTE = { AT: 12.8, CZ: 13, SK: 12, HU: 18, SI: 16, CH: 42, RO: 4, BG: 8 };
const TRANSIT_FROM_PL = {
  IT: ['CZ', 'AT'], HR: ['CZ', 'AT', 'SI'], SI: ['CZ', 'AT'], AT: ['CZ'], SK: ['CZ'],
  HU: ['CZ', 'SK'], RO: ['SK', 'HU'], BG: ['SK', 'HU', 'RO'], CH: [],
};
const FERRY = { SE: 90, NO: 90, FI: 90, GB: 90, IE: 120 };

export function estimateRoadFees(trip) {
  let tollsEur = 0;
  const visited = new Set();
  let ferryEur = 0;
  for (const { from, to, km } of trip.legs) {
    tollsEur += (km * ((PER_KM[from.cc] ?? 0) + (PER_KM[to.cc] ?? 0))) / 2;
    for (const cc of [from.cc, to.cc, ...(TRANSIT_FROM_PL[from.cc] ?? []), ...(TRANSIT_FROM_PL[to.cc] ?? [])]) {
      visited.add(cc);
    }
    if ((FERRY[from.cc] ?? 0) !== (FERRY[to.cc] ?? 0)) ferryEur += Math.max(FERRY[from.cc] ?? 0, FERRY[to.cc] ?? 0);
  }
  const vignetteEur = [...visited].reduce((n, cc) => n + (VIGNETTE[cc] ?? 0), 0);
  return { tollsEur, vignetteEur, ferryEur };
}
