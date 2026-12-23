// Simplified per-trip share of Polish taxes. It ignores the tax-free amount, the
// yearly thresholds and the minimum health contribution of liniowy/skala.
export function taxEur({ revenue, deductible }, s) {
  const profit = Math.max(0, revenue - deductible);
  const make = (incomeTax, health = 0) => ({ incomeTax, health, total: incomeTax + health });
  switch (s.taxMode) {
    case 'ryczalt': // health is a flat monthly amount, counted with the fixed costs
      return make((revenue * s.ryczaltPct) / 100);
    case 'liniowy':
      return make(profit * 0.19, profit * 0.049);
    case 'skala':
      return make((profit * s.skalaPct) / 100, profit * 0.09);
    case 'custom':
      return make((profit * s.customPct) / 100);
    default:
      return make(0);
  }
}
