// One command: collect the exchange list, rebuild the dashboard, note the day.
// Usage: node tools/update.mjs              collect in a browser window, then build
//        node tools/update.mjs --no-collect  build from the newest saved list
// Needs Playwright (npm i --no-save playwright) and an installed Google Chrome.
// The login is kept in stats/browser-profile, which is not committed.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { addHistory } from '../js/dashboard/history.js';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const option = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : fallback;
};

async function collect() {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright').catch(() => {
    throw new Error('Нет Playwright: выполните npm i --no-save playwright');
  });
  const context = await chromium.launchPersistentContext(at('stats/browser-profile'), { channel: option('--channel', 'chrome'), headless: process.argv.includes('--headless') });
  try {
    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto(option('--url', 'https://platform.trans.eu/exchange/offers'));
    if (!process.argv.includes('--no-wait')) {
      const input = createInterface({ input: process.stdin, output: process.stdout });
      await input.question('Войдите в Trans.eu, откройте вкладку поиска «все страны → все, бус, до 0,9 т» и нажмите Enter здесь. ');
      input.close();
    }
    const run = (0, eval)(`(${readFileSync(at('tools/collect-market.js'), 'utf8')})`);
    console.log(await run(page));
    const market = await page.evaluate(() => window.__market);
    const dir = option('--out', at('stats/transeu/market'));
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${market.taken.slice(0, 10)}.json`, JSON.stringify(market));
  } finally {
    await context.close();
  }
}

if (!process.argv.includes('--no-collect')) await collect();
if (!process.argv.includes('--collect-only')) {
  execFileSync(process.execPath, [at('tools/build-dashboard.mjs')], { stdio: 'inherit' });
  const data = JSON.parse(readFileSync(at('stats/transeu/dashboard.json'), 'utf8'));
  const file = at('stats/history.csv');
  writeFileSync(file, addHistory(existsSync(file) ? readFileSync(file, 'utf8') : '', {
    date: data.snapshot,
    total: data.market?.total ?? '',
    collected: data.market?.collected ?? '',
    suitable: data.market?.points.length ?? '',
    nearBase: data.offers.filter((o) => !o.returnOnly).length,
    trips: data.trips.length,
  }));
  console.log(`история: ${file}`);
}
