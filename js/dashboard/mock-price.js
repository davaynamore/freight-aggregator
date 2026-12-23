// The exchange hides prices for this account, so these are INVENTED figures:
// 0.45-0.85 EUR per km, a little more for heavier loads, never below 40 EUR.
// The same offer always gets the same price.
export function mockPriceEur({ from, to, loadDate, weightKg, km }) {
  let h = 2166136261;
  for (const ch of `${from.label}|${to.label}|${loadDate}|${weightKg}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rate = 0.45 + ((h >>> 0) % 401) / 1000;
  return Math.max(40, Math.round((km ?? 100) * rate * (1 + weightKg / 3000)));
}
