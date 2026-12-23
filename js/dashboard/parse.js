// Turns one row of the exchange list (cells joined with "|") into an offer.
const PLACE = /^([A-Z]{2}) /;
const DAY = /^(\d\d)\.(\d\d)/;

export function parseRow(row) {
  const cells = row.split('|').map((c) => c.trim());
  const [a, b] = cells.flatMap((c, i) => (PLACE.test(c) ? [i] : []));
  if (b === undefined) return null;
  const pub = cells.map((c) => c.match(/^(\d\d)\.(\d\d)\.(\d{4})$/)).find(Boolean);
  if (!pub) return null;
  const isoDate = (cell) => {
    const m = cell?.match(DAY);
    if (!m) return null;
    const year = Number(pub[3]) + (Number(m[2]) < Number(pub[2]) ? 1 : 0);
    return `${year}-${m[2]}-${m[1]}`;
  };
  const times = (cell) => {
    const found = [...(cell ?? '').matchAll(/(\d\d):(\d\d)/g)].map((m) => Number(m[1]) + Number(m[2]) / 60);
    return found.length ? [found[0], found.at(-1)] : [undefined, undefined];
  };
  const head = cells.slice(a + 1, b);
  const rest = cells.slice(b + 1);
  const info = rest.find((c) => /^[\d,]+ t\b/.test(c)) ?? '';
  const way = rest.find((c) => /\bbus\b/.test(c)) ?? '';
  const num = (m) => (m ? Number(m[1].replace(',', '.')) : null);
  const loadDate = isoDate(head[0]);
  const weight = num(info.match(/^([\d,]+) t/));
  if (!loadDate || weight === null) return null;
  const types = info.toLowerCase();
  const place = (i) => ({ label: cells[i], cc: cells[i].slice(0, 2) });
  const [loadFrom, loadTo] = times(head[0]);
  const [unloadFrom, unloadTo] = times(rest[0]);
  return {
    loadFrom, loadTo, unloadFrom, unloadTo,
    from: place(a),
    to: place(b),
    loadDate,
    unloadDate: isoDate(rest[0]) ?? loadDate,
    weightKg: Math.round(weight * 1000),
    ldm: num(info.match(/([\d,]+) ldm/)),
    km: num(way.match(/^(\d+) km/)),
    pickupNearKm: Number(head.find((c) => /^\d+$/.test(c)) ?? 0),
    cargo: info,
    fridgeOnly: /chłodnia|izoterma/.test(types) && !/standard|firanka|skrzynia|sztywna/.test(types),
    tailLift: way.includes('Winda'),
    adr: /\bADR\b/.test(row),
  };
}
