// Prints the unit-economics model as Markdown tables, in Russian.
// Deterministic: no dates, no randomness, no locale-dependent formatting.
//   node scripts/run-model.js     or     npm run model

import {
  DELAY_DAYS, SCENARIOS, UNKNOWN_INPUTS, breakEven, grid, monthlyModel, regimes, sensitivity,
  startupBudget, workingCapital,
} from '../js/business-model.js';

const NAMES = { pessimistic: 'Пессимистичный', base: 'Базовый', optimistic: 'Оптимистичный' };
const KEYS = Object.keys(SCENARIOS);

/** Fixed formatting: space between thousands, comma for decimals, a real minus sign. */
function fmt(x, digits = 0) {
  if (x === null || x === undefined) return '—';
  if (!Number.isFinite(x)) return 'нет';
  const fixed = Math.abs(x).toFixed(digits);
  const [int, frac] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const zero = Number(fixed) === 0;
  return `${x < 0 && !zero ? '−' : ''}${grouped}${frac ? `,${frac}` : ''}`;
}
const pct = (x, digits = 0) => `${fmt(x * 100, digits)}%`;

const lines = [];
const out = (s = '') => lines.push(s);
const table = (head, rows) => {
  out(`| ${head.join(' | ')} |`);
  out(`|${head.map((_, i) => (i === 0 ? '---' : '---:')).join('|')}|`);
  for (const r of rows) out(`| ${r.join(' | ')} |`);
  out();
};
const perScenario = (label, f) => [label, ...KEYS.map((k) => f(SCENARIOS[k], k))];
const mark = (key) => (UNKNOWN_INPUTS.includes(key) ? ' (UNKNOWN)' : '');

const models = Object.fromEntries(KEYS.map((k) => [k, monthlyModel(SCENARIOS[k])]));
const head = ['', ...KEYS.map((k) => NAMES[k])];

out('## Входы сценариев');
out();
table(head, [
  perScenario(`Ставка, €/оплачиваемый км${mark('rateEurPerKm')}`, (s) => fmt(s.rateEurPerKm, 3)),
  perScenario(`Оплачиваемый пробег, км/мес${mark('paidKmPerMonth')}`, (s) => fmt(s.paidKmPerMonth)),
  perScenario(`Доля порожних км${mark('emptyShare')}`, (s) => pct(s.emptyShare)),
  perScenario('Расход, л/100 км', (s) => fmt(s.consumptionL100, 2)),
  perScenario('Дизель, €/л', (s) => fmt(s.fuelPriceEur, 2)),
  perScenario('ТО (масло, фильтры), zł/км (в € по курсу сценария)', (s) => fmt(s.servicePlnPerKm, 4)),
  perScenario(`Шины и ремонт, €/км${mark('otherWearEurPerKm')}`, (s) => fmt(s.otherWearEurPerKm, 4)),
  perScenario('Цена фургона нетто, zł', (s) => fmt(s.vehiclePricePln)),
  perScenario(`Срок лизинга/амортизации, мес${mark('termMonths')}`, (s) => fmt(s.termMonths)),
  perScenario('Выкуп (остаточная доля)', (s) => pct(s.residualShare)),
  perScenario('OCP, zł/год', (s) => fmt(s.ocpPlnYear)),
  perScenario('OC фургона, zł/год', (s) => fmt(s.ocPlnYear)),
  perScenario('AC, % цены в год', (s) => fmt(s.acPctOfPrice, 1)),
  perScenario(`Груз (cargo), zł/год${mark('cargoPlnYear')}`, (s) => fmt(s.cargoPlnYear)),
  perScenario('Trans.eu, €/мес', (s) => fmt(s.exchangeEurMonth, 2)),
  perScenario(`Прочие биржи, €/мес${mark('otherSubscriptionsEurMonth')}`, (s) => fmt(s.otherSubscriptionsEurMonth)),
  perScenario('Бухгалтер, zł/мес', (s) => fmt(s.accountantPlnMonth, 2)),
  perScenario(`Телефон и навигация, €/мес${mark('phoneEurMonth')}`, (s) => fmt(s.phoneEurMonth)),
  perScenario(`Дороги и виньетки, €/год${mark('roadEurYear')}`, (s) => fmt(s.roadEurYear, 2)),
  perScenario(`Доля выручки в факторинге${mark('delayedShare')}`, (s) => pct(s.delayedShare)),
  perScenario('Комиссия факторинга', (s) => `${fmt(s.factoringPct, 2)}%`),
  perScenario(`Доля выручки через SafePay${mark('safePayClaimShare')}`, (s) => pct(s.safePayClaimShare)),
  perScenario('Режим налога', (s) => (s.taxMode === 'ryczalt' ? `ryczałt ${fmt(s.ryczaltPct, 1)}%` : s.taxMode)),
  perScenario('ZUS', (s) => s.zus),
  perScenario(`Курс, zł за €${mark('plnPerEur')}`, (s) => fmt(s.plnPerEur, 2)),
]);

out('## Месяц по сценариям, €');
out();
const row = (label, key, digits = 0) => [label, ...KEYS.map((k) => fmt(models[k][key], digits))];
table(head, [
  row('Выручка', 'revenue'),
  row('Пробег всего, км', 'totalKm'),
  row('из них порожних, км', 'emptyKm'),
  row('Топливо', 'fuel'),
  row('ТО и износ', 'wear'),
  row('Топливо + износ', 'fuelWear'),
  row('в т.ч. на порожние км', 'emptyKmCost'),
  row('Амортизация фургона (не платёж по лизингу)', 'vehicle'),
  row('Страховки', 'insurance'),
  row('Подписки бирж', 'subscriptions'),
  row('Бухгалтер', 'accountant'),
  row('Телефон и навигация', 'phone'),
  row('Дороги и виньетки', 'road'),
  row('Комиссии (факторинг, SafePay)', 'commissions'),
  row('Подоходный налог', 'incomeTax'),
  row('Składka zdrowotna', 'health'),
  row('ZUS социальный', 'zus'),
  row('Все затраты', 'totalCosts'),
  row('**Чистая прибыль в месяц**', 'netMonth'),
  row('**Чистая прибыль в год**', 'netYear'),
  row('Прибыль на оплачиваемый км', 'netPerPaidKm', 2),
  [
    'Выручка за год, zł (от неё зависит ступень składki при ryczałt)',
    ...KEYS.map((k) => fmt(models[k].taxSettings.yearRevenuePln)),
  ],
]);

out('## Безубыточность, резерв, стартовые вложения');
out();
const be = Object.fromEntries(KEYS.map((k) => [k, breakEven(SCENARIOS[k])]));
const wc = Object.fromEntries(KEYS.map((k) => [k, workingCapital(SCENARIOS[k])]));
const sb = Object.fromEntries(KEYS.map((k) => [k, startupBudget(SCENARIOS[k])]));
table(head, [
  perScenario('Безубыточный пробег при ставке сценария, оплачиваемых км/мес', (_, k) => fmt(be[k].paidKmPerMonth)),
  perScenario('Безубыточная ставка при пробеге сценария, €/км', (_, k) => fmt(be[k].rateEurPerKm, 3)),
  ...DELAY_DAYS.flatMap((d) => [
    perScenario(`Резерв на затраты при оплате через ${d} дней, без факторинга, €`, (_, k) => fmt(wc[k][d].costs)),
    perScenario(`Дебиторка при оплате через ${d} дней, без факторинга, €`, (_, k) => fmt(wc[k][d].receivables)),
  ]),
  perScenario('Стартовые вложения: перевозки, €', (_, k) => fmt(sb[k].carriageEur)),
  perScenario('Стартовые вложения: агрегатор, € (известная часть)', (_, k) => fmt(sb[k].aggregatorEur)),
  perScenario('Статей без цены (UNKNOWN)', (_, k) => fmt(sb[k].unknownItems)),
]);
out('Статьи стартовых вложений (базовый сценарий):');
out();
for (const i of [...sb.base.carriage, ...sb.base.aggregator]) {
  out(`- ${i.label}: ${i.eur === null ? 'UNKNOWN' : `${fmt(i.eur)} €`} (${i.source})`);
}
out();

const rates = [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0];
const kms = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000];
for (const k of ['base', 'pessimistic']) {
  const s = SCENARIOS[k];
  const g = grid(s, rates, kms);
  out(`## Сетка: чистая прибыль в месяц, €, после налогов и ZUS (затраты сценария «${NAMES[k]}», порожних ${pct(s.emptyShare)})`);
  out();
  table(['км/мес \\ €/км', ...rates.map((r) => fmt(r, 1))], kms.map((km, i) => [fmt(km), ...g[i].map((v) => fmt(v))]));
  out('Та же сетка знаками: «+» прибыль, «−» убыток.');
  out();
  table(['км/мес \\ €/км', ...rates.map((r) => fmt(r, 1))], kms.map((km, i) => [fmt(km), ...g[i].map((v) => (v >= 0 ? '+' : '−'))]));
}

const sens = (title, key, values, show = (v) => fmt(v, 2)) => {
  out(`## ${title}`);
  out();
  const rowsBy = KEYS.map((k) => sensitivity(SCENARIOS[k], key, values));
  table(
    ['значение', ...KEYS.map((k) => NAMES[k])],
    values.map((v, i) => [show(v), ...rowsBy.map((r) => fmt(r[i].netMonth))]),
  );
};

out('Ниже: чистая прибыль в месяц, €, когда меняется один вход, остальное как в сценарии.');
out();
sens('Доля порожних км', 'emptyShare', [0.1, 0.2, 0.33, 0.4], (v) => pct(v));
sens('Доля выручки с задержкой оплаты, проданная в факторинг', 'delayedShare', [0, 0.5, 1], (v) => pct(v));
sens('Доля выручки, взысканная через SafePay (UNKNOWN)', 'safePayClaimShare', [0, 0.02, 0.05, 0.1], (v) => pct(v));
sens('Ставка ryczałt: 8,5% (ładowność до 2 т включительно) и 5,5% (ładowność свыше 2 т, к Doblo не применима)', 'ryczaltPct', [8.5, 5.5], (v) => `${fmt(v, 1)}%`);
sens('ZUS', 'zus', ['none', 'preferential', 'full'], (v) => v);

out('## Какой режим налога выгоднее (compareRegimes из tax.js)');
out();
for (const k of KEYS) {
  out(`${NAMES[k]}:`);
  out();
  table(['режим', 'налог + здоровье, €/мес', 'чистая прибыль, €/мес'], regimes(SCENARIOS[k]).map((r) => [r.mode, fmt(r.taxPlusHealthEurMonth), fmt(r.netMonth)]));
}

sens('Шины и ремонт, €/км (UNKNOWN)', 'otherWearEurPerKm', [0, 0.02, 0.05, 0.1]);
sens('Срок лизинга/амортизации, мес (UNKNOWN)', 'termMonths', [36, 48, 60, 84], (v) => fmt(v));
sens('Дизель, €/л', 'fuelPriceEur', [1.5, 2.05, 2.5]);
sens('Курс, zł за € (UNKNOWN)', 'plnPerEur', [4.0, 4.24, 4.5]);
sens('Груз (cargo), zł/год (UNKNOWN)', 'cargoPlnYear', [0, 1012, 3000], (v) => fmt(v));
sens('Телефон и навигация, €/мес (UNKNOWN)', 'phoneEurMonth', [0, 20, 50], (v) => fmt(v));
sens('Прочие биржи, €/мес (UNKNOWN)', 'otherSubscriptionsEurMonth', [0, 100, 200], (v) => fmt(v));

process.stdout.write(`${lines.join('\n')}\n`);
