// What the driver does not want to see. A true value hides.
export const DEFAULT_FILTERS = { fridge: true, lift: true, adr: true, danger: false, late: false, empty: false };
export const FILTER_LABELS = {
  fridge: 'нужна термобудка', lift: 'нужен гидроборт', adr: 'опасный груз ADR', danger: '«Опасно»', late: '«Не успеть»', empty: '«Пустой возврат»',
};
export const FILTERS_KEY = 'fa.dash.filters';

export const sanitizeFilters = (raw) =>
  Object.fromEntries(Object.entries(DEFAULT_FILTERS).map(([key, def]) => [key, typeof raw?.[key] === 'boolean' ? raw[key] : def]));

export const allowedOffer = (o, f) => !(f.fridge && o.fridgeOnly) && !(f.lift && o.tailLift) && !(f.adr && o.adr);
/** The ninth field of a market point holds "f" (fridge), "l" (tail lift) and "a" (ADR). */
export const allowedPoint = (p, f) => !(f.fridge && p[8].includes('f')) && !(f.lift && p[8].includes('l')) && !(f.adr && p[8].includes('a'));
export const hiddenTrip = (row, f) =>
  (f.danger && row.safety?.level === 'danger') || (f.late && row.timing?.level === 'danger') || (f.empty && row.back?.level === 'danger');
