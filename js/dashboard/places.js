// Finds "PL 62-080 Jankowice" in a GeoNames postal-code table (CC BY 4.0, geonames.org).
const squash = (code) => code.replace(/[\s-]/g, '').toUpperCase();
const plain = (name) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ł/g, 'l').trim();

export function indexPostal(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    const c = line.split('\t');
    if (c.length < 11) continue;
    rows.push({ code: squash(c[1]), name: plain(c[2]), lat: Number(c[9]), lon: Number(c[10]) });
  }
  return rows;
}

const centre = (rows) => ({
  lat: rows.reduce((n, r) => n + r.lat, 0) / rows.length,
  lon: rows.reduce((n, r) => n + r.lon, 0) / rows.length,
});

export function findPlace(rows, label) {
  const words = label.split(' ').slice(1);
  const code = squash(words.filter((w) => /\d/.test(w)).join(''));
  const city = plain(words.filter((w) => !/\d/.test(w)).join(' '));
  const sameCity = (list) => {
    const hit = list.filter((r) => r.name === city);
    return hit.length ? hit : list;
  };
  for (let len = code.length; len >= 2; len--) {
    const part = code.slice(0, len);
    const hit = rows.filter((r) => (len === code.length ? r.code === part : r.code.startsWith(part)));
    if (hit.length) return centre(sameCity(hit));
  }
  const byName = rows.filter((r) => r.name === city);
  return byName.length ? centre(byName) : null;
}
