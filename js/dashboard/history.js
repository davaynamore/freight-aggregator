// One line per day: is there work for this van?
const HEADER = 'date,total,collected,suitable,near_base,trips';

export function addHistory(csv, { date, total, collected, suitable, nearBase, trips }) {
  const lines = new Map(csv.split('\n').slice(1).filter(Boolean).map((l) => [l.split(',')[0], l]));
  lines.set(date, [date, total, collected, suitable, nearBase, trips].join(','));
  return [HEADER, ...[...lines.keys()].sort().map((k) => lines.get(k)), ''].join('\n');
}
