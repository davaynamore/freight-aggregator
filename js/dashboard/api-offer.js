// One offer of the market file (see tools/collect-market.js) in the dashboard's shape.
const COUNTRIES = {
  albania: 'AL', andorra: 'AD', armenia: 'AM', austria: 'AT', belarus: 'BY', belgium: 'BE', bosnia_and_herzegovina: 'BA',
  bulgaria: 'BG', croatia: 'HR', czech_republic: 'CZ', denmark: 'DK', estonia: 'EE', finland: 'FI', france: 'FR', germany: 'DE',
  great_britain: 'GB', greece: 'GR', hungary: 'HU', iceland: 'IS', ireland: 'IE', italy: 'IT', kazakhstan: 'KZ', latvia: 'LV',
  liechtenstein: 'LI', lithuania: 'LT', luxembourg: 'LU', macedonia: 'MK', malta: 'MT', marocco: 'MA', moldavia: 'MD', monaco: 'MC',
  netherlands: 'NL', norway: 'NO', poland: 'PL', portugal: 'PT', romania: 'RO', russia: 'RU', serbia: 'RS', slovakia: 'SK',
  slovenia: 'SI', spain: 'ES', sweden: 'SE', switzerland: 'CH', turkey: 'TR', ukraine: 'UA',
};
const COLD = ['1_cooler', '2_isotherm'];
const hour = (time) => Number(time.slice(11, 13)) + Number(time.slice(14, 16)) / 60;

function visit(spot, type) {
  const op = spot?.operations.find((o) => o.type === type);
  const cc = COUNTRIES[spot?.address.country?.replace(/^\d+_/, '')];
  if (!op || !cc || !spot.at) return null;
  const { postal_code: code, locality } = spot.address;
  return {
    place: { label: [cc, code, locality].filter(Boolean).join(' '), cc, lat: spot.at.latitude, lon: spot.at.longitude },
    date: op.from.slice(0, 10), from: hour(op.from), to: hour(op.to),
  };
}

export function fromApi(o) {
  const load = visit(o.spots.find((s) => s.operations.some((x) => x.type === 'loading')), 'loading');
  const unload = visit(o.spots.findLast((s) => s.operations.some((x) => x.type === 'unloading')), 'unloading');
  if (!load || !unload || !(o.tonnes > 0)) return null;
  return {
    from: load.place, to: unload.place,
    loadDate: load.date, loadFrom: load.from, loadTo: load.to,
    unloadDate: unload.date, unloadFrom: unload.from, unloadTo: unload.to,
    weightKg: Math.round(o.tonnes * 1000), ldm: o.ldm, km: o.distanceM ? Math.round(o.distanceM / 1000) : null,
    pickupNearKm: 0,
    payDays: o.payDays ?? null,
    rating: o.rating ?? null,
    cargo: `${String(o.tonnes).replace('.', ',')} t, ${o.bodies.map((b) => b.replace(/^\d+_/, '')).join(', ')}`,
    fridgeOnly: o.bodies.length > 0 && o.bodies.every((b) => COLD.includes(b)),
    tailLift: o.other.includes('3_lift'),
    adr: o.other.includes('7_adr'),
  };
}
