// Will the van make it in time? Pure functions; "unknown" is never "fine".
const day = (hour) => new Date(hour * 3600000).toISOString().slice(0, 10);
export const stamp = (hour) => {
  const iso = new Date(Math.round(hour * 60) * 60000).toISOString();
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)} ${iso.slice(11, 16)}`;
};
const span = (h) => `${h < 0 ? '−' : ''}${Math.floor(Math.abs(h))} ч ${Math.round((Math.abs(h) % 1) * 60)} мин`;

export const routeMapUrl = (legs) =>
  `https://map.project-osrm.org/?${[legs[0].from, ...legs.map((l) => l.to)].map((p) => `loc=${p.lat},${p.lon}`).join('&')}`;
export const holidayUrl = (cc, year) => `https://date.nager.at/api/v3/PublicHolidays/${year}/${cc}`;

/** Hours since 1970 on the wall clock of this computer, the clock the offers use. */
export const wallClockHours = (at = new Date()) => (at.getTime() - at.getTimezoneOffset() * 60000) / 3600000;

/** @param ctx {{now:number, holidays: Record<string,{date:string,name:string}[]>|null}} hours since 1970 */
export function timingHazards(plan, s, { now, holidays }) {
  const map = routeMapUrl(plan.legs);
  const route = (level, kind, text, advice, extra = {}) => ({ level, kind, text, advice, source: 'маршрут на карте', url: map, ...extra });
  const out = plan.schedule.flatMap((st) => {
    const name = `${st.type === 'pickup' ? 'погрузка' : 'выгрузка'} ${st.point.label}`;
    const detail = `приезд ${stamp(st.arriveH + st.tz)}, срок ${stamp(st.deadlineH + st.tz)} (местное время), запас ${span(st.slackH)}`;
    if (st.slackH < 0) return [route('danger', 'late', `Не успеть: ${name}`, 'Не берите этот груз или заранее договоритесь о другом времени.', { where: detail })];
    if (st.slackH < s.minSlackH) return [route('caution', 'tight', `Впритык: ${name}`, 'Любая задержка сорвёт срок. Выезжайте раньше и предупредите заказчика о риске.', { where: detail })];
    return [];
  });

  if (plan.start < now) {
    out.push(route('danger', 'departed', 'Выехать нужно было раньше, чем сейчас', 'К первой погрузке с нужным запасом уже не успеть: уточните время у заказчика.', { where: `выезд ${stamp(plan.start)}` }));
  }
  for (const leg of plan.legs.filter((l) => l.delayH >= 0.25)) {
    out.push(route('caution', 'jam', `Пробки: +${span(leg.delayH)}`, 'TomTom ожидает задержку на участке. Проверьте объезд и запас до срока.', { where: `${leg.from.label} → ${leg.to.label}`, source: 'маршрут на карте (задержка по TomTom)' }));
  }

  if (!holidays) {
    out.push({ level: 'unknown', kind: 'no-holidays', text: 'Праздничные дни не проверены', advice: 'Проверьте по календарю, не выпадает ли рейс на праздники.', source: 'Nager.Date', url: 'https://date.nager.at/' });
  } else {
    const seen = new Set();
    for (const leg of plan.legs) {
      const days = [day(leg.departH), day(leg.arriveH), day(leg.arriveH + 24)];
      for (const cc of new Set([leg.from.cc, leg.to.cc])) {
        for (const h of (holidays[cc] ?? []).filter((x) => days.includes(x.date))) {
          if (seen.has(`${cc}|${h.date}`)) continue;
          seen.add(`${cc}|${h.date}`);
          out.push({ level: 'caution', kind: 'holiday', text: `${cc}: праздник ${h.name}`, advice: 'В праздник и накануне дороги загружены, склады могут не работать. Подтвердите время приёма.', date: h.date, source: 'Nager.Date', url: holidayUrl(cc, h.date.slice(0, 4)) });
        }
      }
    }
  }

  const live = plan.legs.every((l) => l.traffic);
  out.push(route('info', 'schedule', `Выезд ${stamp(plan.start)}`, live ? 'Время посчитано с учётом трафика TomTom.' : `Живые пробки НЕ проверены. Заложено +${s.bufferPct}% ко времени в пути и ${s.rushMin} мин в часы пик.`, {
    where: plan.schedule.map((st) => `${stamp(st.arriveH + st.tz)} ${st.point.label} (срок ${stamp(st.deadlineH + st.tz)})`).join('; '),
  }));
  return out;
}
