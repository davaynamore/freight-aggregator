// Prints the unit-economics model as Markdown tables, in Russian.
// Deterministic: no dates, no randomness, no locale-dependent formatting.
//   node scripts/run-model.js     or     npm run model

import {
  DELAY_DAYS, SCENARIOS, UNKNOWN_INPUTS, breakEven, grid, monthlyModel, regimes, sensitivity,
  startupBudget, withTotalKm, workingCapital,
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

out('## Рыночные входы: чем различаются сценарии');
out();
table(head, [
  perScenario(`Ставка, €/оплачиваемый км${mark('rateEurPerKm')}`, (s) => fmt(s.rateEurPerKm, 3)),
  perScenario(`Оплачиваемый пробег, км/мес${mark('paidKmPerMonth')}`, (s) => fmt(s.paidKmPerMonth)),
  perScenario(`Доля порожних км${mark('emptyShare')}`, (s) => pct(s.emptyShare)),
]);

out('## Затраты: одни и те же во всех трёх сценариях (верхний конец каждого диапазона)');
out();
const costs = SCENARIOS.base;
table(['статья', 'значение'], [
  ['Расход, л/100 км', fmt(costs.consumptionL100, 2)],
  ['Дизель, €/л', fmt(costs.fuelPriceEur, 2)],
  ['ТО (масло, фильтры), zł/км (в € по курсу)', fmt(costs.servicePlnPerKm, 4)],
  [`Шины и ремонт, €/км${mark('otherWearEurPerKm')}`, fmt(costs.otherWearEurPerKm, 4)],
  ['Цена фургона нетто, zł', fmt(costs.vehiclePricePln)],
  [`Срок лизинга/амортизации, мес${mark('termMonths')}`, fmt(costs.termMonths)],
  ['Выкуп (остаточная доля)', pct(costs.residualShare)],
  ['OCP, zł/год', fmt(costs.ocpPlnYear)],
  ['OC фургона, zł/год', fmt(costs.ocPlnYear)],
  ['AC, % цены в год', fmt(costs.acPctOfPrice, 1)],
  [`Груз (cargo), zł/год${mark('cargoPlnYear')}`, fmt(costs.cargoPlnYear)],
  ['Trans.eu, €/мес', fmt(costs.exchangeEurMonth, 2)],
  [`Прочие биржи, €/мес${mark('otherSubscriptionsEurMonth')}`, fmt(costs.otherSubscriptionsEurMonth)],
  ['Бухгалтер, zł/мес', fmt(costs.accountantPlnMonth, 2)],
  [`Телефон и навигация, €/мес${mark('phoneEurMonth')}`, fmt(costs.phoneEurMonth)],
  ['Подписка Claude (Pro, с НДС), zł/мес', fmt(costs.claudePlnMonth)],
  [`Интернет в кабине, zł/мес${mark('internetPlnMonth')}`, fmt(costs.internetPlnMonth)],
  [`Дороги и виньетки, €/год${mark('roadEurYear')}`, fmt(costs.roadEurYear, 2)],
  [`Доля выручки в факторинге${mark('delayedShare')}`, pct(costs.delayedShare)],
  ['Комиссия факторинга', `${fmt(costs.factoringPct, 2)}%`],
  [`Доля выручки через SafePay${mark('safePayClaimShare')}`, pct(costs.safePayClaimShare)],
  ['Режим налога', costs.taxMode === 'ryczalt' ? `ryczałt ${fmt(costs.ryczaltPct, 1)}%` : costs.taxMode],
  ['ZUS', costs.zus],
  [`Курс, zł за €${mark('plnPerEur')}`, fmt(costs.plnPerEur, 2)],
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
  row('Claude и интернет в кабине', 'tools'),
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
for (const k of ['pessimistic', 'base']) {
  const s = SCENARIOS[k];
  const g = grid(s, rates, kms);
  out(`## Сетка: чистая прибыль в месяц, €, после налогов и ZUS (общие затраты, доля порожних ${pct(s.emptyShare)} как в сценарии «${NAMES[k]}»)`);
  out();
  table(['км/мес \\ €/км', ...rates.map((r) => fmt(r, 1))], kms.map((km, i) => [fmt(km), ...g[i].map((v) => fmt(v))]));
  out('Та же сетка знаками: «+» прибыль, «−» убыток.');
  out();
  table(['км/мес \\ €/км', ...rates.map((r) => fmt(r, 1))], kms.map((km, i) => [fmt(km), ...g[i].map((v) => (v >= 0 ? '+' : '−'))]));
}

out('## Большой пробег: весь пробег за месяц задан, оплачиваемая часть за вычетом порожних, €');
out();
out('Один водитель столько не проедет без оговорок: амортизация фургона в модели от пробега не зависит, поэтому при больших пробегах прибыль завышена.');
out();
for (const total of [8000, 10000]) {
  const big = Object.fromEntries(KEYS.map((k) => [k, withTotalKm(SCENARIOS[k], total)]));
  const bm = Object.fromEntries(KEYS.map((k) => [k, monthlyModel(big[k])]));
  const bbe = Object.fromEntries(KEYS.map((k) => [k, breakEven(big[k])]));
  out(`Всего ${fmt(total)} км в месяц:`);
  out();
  table(head, [
    perScenario('Оплачиваемых км', (_, k) => fmt(big[k].paidKmPerMonth)),
    perScenario('Порожних км', (_, k) => fmt(bm[k].emptyKm)),
    perScenario('Выручка', (_, k) => fmt(bm[k].revenue)),
    perScenario('Топливо + износ', (_, k) => fmt(bm[k].fuelWear)),
    perScenario('Комиссии (факторинг, SafePay)', (_, k) => fmt(bm[k].commissions)),
    perScenario('Подоходный налог + здоровье + ZUS', (_, k) => fmt(bm[k].incomeTax + bm[k].health + bm[k].zus)),
    perScenario('Все затраты', (_, k) => fmt(bm[k].totalCosts)),
    perScenario('**Чистая прибыль в месяц**', (_, k) => fmt(bm[k].netMonth)),
    perScenario('**Чистая прибыль в год**', (_, k) => fmt(bm[k].netYear)),
    perScenario('Безубыточная ставка при этом пробеге, €/км', (_, k) => fmt(bbe[k].rateEurPerKm, 3)),
  ]);
}

out('## Безубыточный пробег по режимам налога, оплачиваемых км/мес');
out();
table(head, ['ryczalt', 'liniowy', 'skala'].map((mode) => [
  mode,
  ...KEYS.map((k) => fmt(breakEven({ ...SCENARIOS[k], taxMode: mode }).paidKmPerMonth)),
]));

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
sens('Подписка Claude, zł/мес: нет, Pro, Max, Ultra', 'claudePlnMonth', [0, 89, 449, 899], (v) => fmt(v));
sens('Интернет в кабине, zł/мес (UNKNOWN): нет, оператор, Starlink Roam 100 GB, Roam Unlimited', 'internetPlnMonth', [0, 100, 185, 460], (v) => fmt(v));

process.stdout.write(`${lines.join('\n')}\n`);
