// Register real load sources here. Each one implements
//   { id: string, name: string, search(): Promise<Load[]> }
// Load shape:
//   { id, source, origin:{city,country,lat,lon}, destination:{...}, pickupDate:'YYYY-MM-DD',
//     weightKg, vehicleTypes:string[], cargo, priceEur, distanceKm? }
// A source that needs a secret key must go through a backend proxy:
// GitHub Pages is static, anything in this bundle is readable by every visitor.
//
// No source is connected yet, so the app shows an empty list. Do not put sample
// data here: sample loads for tests live in tests/fixtures/sample-loads.js.
export const providers = [];

/** Queries every provider; one failing source never hides the others. */
export async function searchAll(list = providers) {
  const settled = await Promise.allSettled(list.map((p) => p.search()));
  const loads = [];
  const errors = [];
  settled.forEach((res, i) => {
    if (res.status === 'fulfilled') loads.push(...res.value);
    else errors.push({ provider: list[i].id, error: res.reason });
  });
  return { loads, errors };
}
