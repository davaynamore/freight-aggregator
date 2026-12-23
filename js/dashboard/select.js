// The "agent" step: pick the most profitable trips, filling spare room with
// loads going the same way. One offer is used in one trip only.
import { addToTrip, planTrip } from './route.js';
import { tripResult } from './economics.js';

export function selectTrips(offers, s, base, { limit = 8, maxLoads = 4, anchors = 120 } = {}) {
  const singles = offers
    .map((offer) => ({ offer, trip: planTrip([offer], s, base) }))
    .filter((x) => x.trip)
    .sort((a, b) => b.offer.priceEur - a.offer.priceEur)
    .slice(0, anchors);

  const built = singles.map(({ trip }) => {
    let best = { trip, result: tripResult(trip, s) };
    while (best.trip.offers.length < maxLoads) {
      let next = null;
      for (const offer of offers) {
        if (best.trip.offers.some((o) => o.id === offer.id)) continue;
        const longer = addToTrip(best.trip, offer, s, base);
        if (!longer) continue;
        const result = tripResult(longer, s);
        if (result.netPerDay > (next ?? best).result.netPerDay) next = { trip: longer, result };
      }
      if (!next) break;
      best = next;
    }
    return best;
  });

  const used = new Set();
  const out = [];
  for (const { trip, result } of built.sort((a, b) => b.result.netPerDay - a.result.netPerDay)) {
    if (result.netEur <= 0 || out.length >= limit) break;
    if (trip.offers.some((o) => used.has(o.id))) continue;
    trip.offers.forEach((o) => used.add(o.id));
    out.push(trip.offers.map((o) => o.id));
  }
  return out;
}
