// Reads the exchange list the way the Trans.eu page itself does, instead of
// scrolling it. Run by the agent with Playwright (browser_run_code_unsafe) on a
// logged-in search tab; the result is left in window.__market.
// The session headers stay in memory. Companies and people are not kept.
async (page) => {
  const listRequest = (r) => r.url().includes('/freight-offers?') && r.method() === 'GET';
  const [first] = await Promise.all([page.waitForRequest(listRequest, { timeout: 60000 }), page.reload()]);
  const headers = await first.allHeaders();
  for (const name of Object.keys(headers)) {
    // conditional headers would get an empty 304 instead of the list
    if (name.startsWith(':') || name.startsWith('if-') || ['host', 'content-length'].includes(name)) delete headers[name];
  }
  const url = new URL(first.url());
  url.searchParams.delete('pagination');

  const keep = (o) => ({
    id: o.id,
    published: o.publish_date,
    payDays: o.freight.period?.days ?? null,
    rating: o.rating_summary?.rate ?? null,
    distanceM: o.freight.route?.distance ?? null,
    tonnes: o.freight.capacity,
    ldm: o.freight.loading_meters,
    bodies: o.freight.requirements.required_truck_bodies ?? [],
    loading: o.freight.requirements.required_ways_of_loading ?? [],
    other: o.freight.requirements.other_requirements ?? [],
    temperature: o.freight.requirements.temperature ?? null,
    spots: o.freight.spots.map((s) => ({
      address: s.place.address,
      at: s.place.coordinates,
      operations: s.operations.map((op) => ({ type: op.type, from: op.local_timespan.begin, to: op.local_timespan.end })),
    })),
  });

  const offers = new Map();
  let total = 0;
  let after = null;
  let requests = 0;
  const started = Date.now();
  while (requests < 1000) {
    if (after) url.searchParams.set('pagination', JSON.stringify({ search_after: { id: after } }));
    const res = await page.request.get(url.toString(), { headers });
    if (!res.ok()) throw new Error(`HTTP ${res.status()} after ${requests} requests`);
    const body = await res.json();
    requests++;
    total = body.total;
    const list = body._embedded?.['freight-offers'] ?? [];
    for (const o of list) offers.set(o.id, keep(o));
    const next = list.at(-1)?.index;
    if (!next || next === after) break;
    after = next;
    await page.waitForTimeout(150); // no faster than a person scrolling quickly
  }
  const market = { taken: new Date().toISOString(), total, offers: [...offers.values()] };
  await page.evaluate((m) => { window.__market = m; }, market);
  return { total, collected: market.offers.length, requests, seconds: Math.round((Date.now() - started) / 1000) };
}
