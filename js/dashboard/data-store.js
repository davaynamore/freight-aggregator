// The dashboard data: from the server when it has it, otherwise the copy this
// browser kept, so a tablet needs the file only once.
import { readJson, writeJson } from '../storage.js';

const KEY = 'fa.dash.data';
export const saveData = (storage, data) => writeJson(storage, KEY, data);

export async function loadData(fetchFn, storage) {
  try {
    const res = await fetchFn('stats/transeu/dashboard.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      saveData(storage, data);
      return { data, from: 'server' };
    }
  } catch {
    // no server or no network: fall back to the kept copy
  }
  const data = readJson(storage, KEY, null);
  return data && { data, from: 'browser' };
}
