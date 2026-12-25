import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS } from '../js/dashboard/settings.js';
import { planTrip } from '../js/dashboard/route.js';
import { tripResult } from '../js/dashboard/economics.js';
import { CASH, cumulativeByDay } from '../js/dashboard/cumulative.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} !== ${b}`);
const P = (lat, lon, cc = 'PL') => ({ lat, lon, cc, label: cc });
const BASE = P(51.1, 17.0);
const offer = (over = {}) => ({
  id: 'a', from: BASE, to: P(52.4, 16.9), loadDate: '2026-12-28', unloadDate: '2026-12-29',
  weightKg: 300, ldm: 0.4, priceEur: 200, payDays: 30, rating: 5, ...over,
});
const build = (o, s = DEFAULTS) => {
  const plan = planTrip([o], s, BASE);
  return { plan, result: tripResult(plan, s) };
};
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);

test('cumulative: the days add up to the totals the trip result states', () => {
  const { plan, result } = build(offer());
  const c = cumulativeByDay(plan, result);
  assert.equal(c.rows.length, plan.days);
  near(sum(c.rows, 'costEur'), result.costEur);
  near(sum(c.rows, 'taxEur'), result.taxEur);
  near(sum(c.rows, 'revenueEur'), result.revenueEur);
  near(c.finalEur, result.netEur);
  near(c.rows.at(-1).cumEur, result.netEur);
});

test('cumulative: a night costs on the nights, hand computed (3 × 100 €), and nothing on the last day', () => {
  const cheap = { ...DEFAULTS, overnightEur: 0, parkingEur: 0, mealsEur: 0 };
  const dear = { ...DEFAULTS, overnightEur: 100, parkingEur: 100, mealsEur: 100 };
  const a = build(offer(), cheap);
  const b = build(offer(), dear);
  assert.equal(a.plan.nights, 1, 'the control needs a trip with exactly one night');
  const ca = cumulativeByDay(a.plan, a.result).rows;
  const cb = cumulativeByDay(b.plan, b.result).rows;
  near(cb[0].costEur - ca[0].costEur, 300);
  near(cb[1].costEur - ca[1].costEur, 0);
});

test('cumulative: the monthly share is the same every day, hand computed (200 € / 20 days = 10 € a day)', () => {
  const a = build(offer());
  const s = { ...DEFAULTS, accountingEur: DEFAULTS.accountingEur + 200 };
  const b = build(offer(), s);
  const ca = cumulativeByDay(a.plan, a.result).rows;
  const cb = cumulativeByDay(b.plan, b.result).rows;
  for (let i = 0; i < ca.length; i++) near(cb[i].costEur - ca[i].costEur, 10);
});

test('cumulative: the money comes in on the day of the unloading', () => {
  const o = offer({ to: P(48.1, 11.6, 'DE'), unloadDate: '2026-12-30', priceEur: 900 });
  const { plan, result } = build(o);
  const delivery = plan.schedule.find((st) => st.type === 'delivery');
  const day = Math.floor(delivery.arriveH / 24) - Math.floor(plan.start / 24);
  const c = cumulativeByDay(plan, result);
  assert.ok(day > 0 && day < plan.days, 'the control needs an unloading after the first day');
  c.rows.forEach((r, i) => near(r.revenueEur, i === day ? 900 : 0));
  c.rows.forEach((r, i) => near(r.taxEur, i === day ? result.taxEur : 0));
  assert.ok(c.rows[day - 1].cumEur < 0);
  assert.ok(result.netEur > 0, 'the control needs a profitable trip');
  assert.equal(c.breakEvenDay, day);
});

test('cumulative: by payment, the income waits for the customer; unknown terms give no line', () => {
  const slow = build(offer({ payDays: 30 }));
  const c = cumulativeByDay(slow.plan, slow.result);
  assert.equal(c.paid.known, true);
  assert.ok(c.paid.lastDay >= 30);
  for (const r of c.rows) assert.ok(r.cumPaidEur < 0 && r.cumPaidEur <= r.cumEur);
  near(c.rows.at(-1).cumPaidEur, -(sum(c.rows, 'costEur') + sum(c.rows, 'taxEur')));

  const quick = build(offer({ payDays: 0 }));
  const q = cumulativeByDay(quick.plan, quick.result);
  q.rows.forEach((r) => near(r.cumPaidEur, r.cumEur));

  const unknown = build(offer({ payDays: null }));
  const u = cumulativeByDay(unknown.plan, unknown.result);
  assert.equal(u.paid.known, false);
  u.rows.forEach((r) => assert.equal(r.cumPaidEur, null));
});

test('cumulative: cash only keeps what leaves the pocket on the road, and no tax', () => {
  const { plan, result } = build(offer());
  const c = cumulativeByDay(plan, result, { cashOnly: true });
  const cash = result.lines.filter((l) => CASH.includes(l.key)).reduce((n, l) => n + l.eur, 0);
  near(sum(c.rows, 'costEur'), cash);
  near(sum(c.rows, 'taxEur'), 0);
  near(c.finalEur, result.revenueEur - cash);
});

test('cumulative: a load without a price shows the spending only', () => {
  const { plan, result } = build(offer({ priceEur: null }));
  const c = cumulativeByDay(plan, result);
  assert.equal(c.priced, false);
  near(c.finalEur, -result.costEur);
  assert.equal(c.breakEvenDay, null);
  assert.equal(c.paid.known, false);
  near(c.lowestEur, -result.costEur);
});
