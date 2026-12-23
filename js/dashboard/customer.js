// When the money arrives and who pays it. The limits are a choice, not a rule
// of the exchange: more than 45 days or a rating under 4.5 deserves a look.
const LONG_DAYS = 45;
const LOW_RATE = 4.5;

export function paymentSummary(offers) {
  const known = offers.every((o) => o.payDays >= 0 && o.payDays !== null && o.rating > 0);
  if (!known) return { days: null, rating: null, level: 'unknown' };
  const days = Math.max(...offers.map((o) => o.payDays));
  const rating = Math.min(...offers.map((o) => o.rating));
  return { days, rating, level: days > LONG_DAYS || rating < LOW_RATE ? 'caution' : 'ok' };
}
