// The running result of one trip, day by day: what has been spent, what has been
// earned and when. Pure functions; the totals are the ones tripResult already gives.

// what leaves the pocket during the trip: not wear, depreciation or monthly costs
export const CASH = ['fuel', 'tolls', 'vignette', 'ferry', 'overnight', 'parking', 'meals'];
const PER_KM = ['fuel', 'wear', 'amort', 'tolls', 'vignette', 'ferry'];
const PER_NIGHT = ['overnight', 'parking', 'meals'];
// anything else (the share of monthly costs) is spread evenly over the days

/**
 * One row per calendar day of the trip. Costs follow the road (per-km lines by the
 * hours each leg spends in a day), the nights (one night's cost per night) and the
 * calendar (the monthly share). Income lands on the day of the unloading; tax comes
 * with it, in proportion to the price. `paid` moves each load's income to the day
 * the customer pays, and is null unless every load states its payment term.
 * @param cashOnly only what leaves the pocket on the road, without tax
 * @returns {{rows: {day:number, costEur:number, taxEur:number, revenueEur:number, cumEur:number, cumPaidEur:number|null}[], priced:boolean, lowestEur:number, finalEur:number, breakEvenDay:number|null, paid:{known:boolean, lastDay:number|null}}}
 */
export function cumulativeByDay(plan, result, { cashOnly = false } = {}) {
  const { days, nights } = plan;
  const first = Math.floor(plan.start / 24);
  const dayOf = (hour) => Math.min(days - 1, Math.max(0, Math.floor(hour / 24) - first));
  const rows = Array.from({ length: days }, (_, day) => ({ day, costEur: 0, taxEur: 0, revenueEur: 0 }));

  const totalKm = plan.legs.reduce((n, l) => n + l.km, 0);
  const spreadByRoad = (eur) => {
    if (!(totalKm > 0)) { rows[0].costEur += eur; return; }
    for (const leg of plan.legs) {
      const share = (eur * leg.km) / totalKm;
      const span = leg.arriveH - leg.departH;
      if (!(span > 0)) { rows[dayOf(leg.departH)].costEur += share; continue; }
      for (let d = dayOf(leg.departH); d <= dayOf(leg.arriveH); d++) {
        const from = Math.max(leg.departH, (first + d) * 24);
        const to = d === days - 1 ? leg.arriveH : Math.min(leg.arriveH, (first + d + 1) * 24);
        if (to > from) rows[d].costEur += (share * (to - from)) / span;
      }
    }
  };
  for (const line of result.lines) {
    if (cashOnly && !CASH.includes(line.key)) continue;
    if (PER_KM.includes(line.key)) spreadByRoad(line.eur);
    else if (PER_NIGHT.includes(line.key)) for (let d = 0; d < nights; d++) rows[d].costEur += line.eur / nights;
    else for (const row of rows) row.costEur += line.eur / days;
  }

  const priced = plan.offers.every((o) => o.priceEur > 0);
  const payments = []; // [day the money arrives, eur], or null for the day when a term is unknown
  let termsKnown = priced;
  if (priced) {
    for (const st of plan.schedule.filter((x) => x.type === 'delivery')) {
      const day = dayOf(st.arriveH);
      const price = st.offer.priceEur;
      rows[day].revenueEur += price;
      if (!cashOnly) rows[day].taxEur += (result.taxEur * price) / result.revenueEur;
      const term = st.offer.payDays;
      if (term >= 0 && term !== null) payments.push([day + term, price]);
      else termsKnown = false;
    }
  }

  let cum = 0;
  let cumPaid = 0;
  for (const row of rows) {
    cum += row.revenueEur - row.costEur - row.taxEur;
    cumPaid -= row.costEur + row.taxEur;
    cumPaid += payments.filter(([day]) => day === row.day).reduce((n, [, eur]) => n + eur, 0);
    row.cumEur = cum;
    row.cumPaidEur = termsKnown ? cumPaid : null;
  }
  const lastDay = termsKnown ? Math.max(...payments.map(([day]) => day)) : null;
  return {
    rows, priced,
    lowestEur: Math.min(0, ...rows.map((r) => r.cumEur)),
    finalEur: cum,
    // the first day on which money has come in and the total is not below zero
    breakEvenDay: rows.find((r) => r.cumEur >= 0 && rows.some((x) => x.day <= r.day && x.revenueEur > 0))?.day ?? null,
    paid: { known: termsKnown, lastDay },
  };
}
