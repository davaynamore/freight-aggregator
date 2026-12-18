import { demoProvider } from './demo.js';

// Register real load sources here. Each one implements
// { id, name, search(): Promise<Load[]> } (see demo.js for the Load shape).
// A source that needs a secret key must go through a backend proxy:
// GitHub Pages is static, anything in this bundle is readable by every visitor.
export const providers = [demoProvider];

/** Queries every provider; one failing source never hides the others. */
export async function searchAll(list = providers) {
  const settled = await Promise.allSettled(list.map((p) => p.search()));
  const loads = [];
  const errors = [];
  settled.forEach((res, i) => {
    if (res.status === 'fulfilled') loads.push(...res.value);
    else errors.push({ provider: list[i].id, error: res.reason });
  });
  return { loads, errors };
}
