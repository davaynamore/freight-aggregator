// Pure sorting and filtering for the services table (no DOM, unit-tested).

const VAN_FRIENDLY = new Set(['yes', 'listed']);

export function filterServices(services, { vansOnly = false } = {}) {
  return vansOnly ? services.filter((s) => VAN_FRIENDLY.has(s.vans)) : [...services];
}

/**
 * 'price' sorts by comparable monthly price, cheapest first; services with no
 * published price go last, in their original order. 'name' sorts A-Z.
 */
export function sortServices(services, sort = 'price') {
  const copy = [...services];
  if (sort === 'name') return copy.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return copy.sort((a, b) => {
    const pa = a.priceMonthlyEur;
    const pb = b.priceMonthlyEur;
    if (pa === null && pb === null) return 0;
    if (pa === null) return 1;
    if (pb === null) return -1;
    return pa - pb;
  });
}
