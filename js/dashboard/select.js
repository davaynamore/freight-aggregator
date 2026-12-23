// The "agent" step: pick the trips that need the lowest rate per paid kilometre
// to lose nothing, filling spare room with loads going the same way. The exchange
// hides prices, so they play no part here. One offer is used in one trip only.
import { addToTrip, planTrip } from './route.js';
import { tripResult } from './economics.js';

export function selectTrips(offers, s, base, { limit = 8, maxLoads = 4, anchors = 120 } = {}) {
  const singles = offers
    .map((offer) => ({ offer, trip: planTrip([offer], s, base) }))
    .filter((x) => x.trip)
    .map((x) => ({ ...x, result: tripResult(x.trip, s) }))
    .filter((x) => Number.isFinite(x.result.minRate))
    .sort((a, b) => a.result.minRate - b.result.minRate)
    .slice(0, anchors);

  const built = singles.map(({ trip, result }) => {
    let best = { trip, result };
    while (best.trip.offers.length < maxLoads) {
      let next = null;
      for (const offer of offers) {
        if (best.trip.offers.some((o) => o.id === offer.id)) continue;
        const longer = addToTrip(best.trip, offer, s, base);
        if (!longer) continue;
        const result = tripResult(longer, s);
        if (result.minRate < (next ?? best).result.minRate) next = { trip: longer, result };
      }
      if (!next) break;
      best = next;
    }
    return best;
  });

  const used = new Set();
  const out = [];
  for (const { trip } of built.sort((a, b) => a.result.minRate - b.result.minRate)) {
    if (out.length >= limit) break;
    if (trip.offers.some((o) => used.has(o.id))) continue;
    trip.offers.forEach((o) => used.add(o.id));
    out.push(trip.offers.map((o) => o.id));
  }
  return out;
}
