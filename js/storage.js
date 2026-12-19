// localStorage wrappers that never throw: a private window, a full quota or
// corrupted JSON must degrade to "nothing saved", not break the page.

export function readJson(storage, key, fallback) {
  try {
    const raw = storage?.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** @returns {boolean} whether the value was stored */
export function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
