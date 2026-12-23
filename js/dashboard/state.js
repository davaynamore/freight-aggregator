// What the driver changed by hand. Offers are renumbered on every rebuild, so
// trips and prices are remembered by what the load is, not by its id.
export const offerKey = (o) => [o.from.label, o.to.label, o.loadDate, o.weightKg].join('|');

/** Adds the edited trips to the saved ones and forgets those put back as picked. */
export function packTrips(trips, offers, saved) {
  const byId = new Map(offers.map((o) => [o.id, offerKey(o)]));
  const out = { ...saved };
  for (const trip of trips) {
    if (!trip.edited) delete out[trip.key];
    else out[trip.key] = { ids: trip.ids.map((id) => byId.get(id)), removed: trip.removed.map((id) => byId.get(id)), fees: trip.fees };
  }
  return out;
}

/** @param picked {{key:string, ids:string[]}[]} the trips as picked from the current data */
export function restoreTrips(picked, saved, offers) {
  const byKey = new Map(offers.map((o) => [offerKey(o), o.id]));
  return picked.map(({ key, ids }) => {
    const own = saved[key];
    const found = own && [own.ids, own.removed].map((list) => list.map((k) => byKey.get(k)));
    if (!found || !found.flat().every(Boolean)) return { key, ids: [...ids], removed: [], fees: {}, edited: false };
    return { key, ids: found[0], removed: found[1], fees: { ...own.fees }, edited: true };
  });
}
