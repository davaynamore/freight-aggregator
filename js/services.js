import { SERVICES, CHECKED_AT } from './data/services.js';
import { el } from './dom.js';
import { sortServices, filterServices } from './services-view.js';

const LABELS = {
  vans: {
    yes: 'Да',
    listed: 'В списке для фургонов (сторонний обзор)',
    unknown: 'Не указано',
    na: 'Не применимо',
  },
  reliability: {
    official: 'Официальная страница',
    'third-party': 'Сторонний обзор',
    unverified: 'Не проверено',
  },
  automation: {
    forbidden: 'Запрещён условиями',
    contract: 'Только по договорённости',
    unclear: 'Не урегулирован, API нет',
    unknown: 'Не проверено',
  },
};

const $ = (sel) => document.querySelector(sel);

function render() {
  const sort = $('#sort').value;
  const vansOnly = $('#vans-only').checked;
  const rows = sortServices(filterServices(SERVICES, { vansOnly }), sort);

  const body = $('#rows');
  body.replaceChildren();
  for (const s of rows) {
    const name = s.url
      ? el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.name })
      : document.createTextNode(s.name);
    body.append(
      el('tr', {}, [
        el('th', { scope: 'row' }, name),
        el('td', {}, [el('div', { text: s.price }), el('div', { class: 'note', text: s.note })]),
        el('td', { text: s.model }),
        el('td', { text: LABELS.vans[s.vans] }),
        el('td', {}, [
          el('span', { class: `tag tag-auto-${s.automation.status}`, text: LABELS.automation[s.automation.status] }),
          el('div', { class: 'note', text: s.automation.note }),
        ]),
        el('td', {}, el('span', { class: `tag tag-${s.reliability}`, text: LABELS.reliability[s.reliability] })),
        el('td', {}, el('a', { href: s.source, target: '_blank', rel: 'noopener noreferrer', text: 'Источник' })),
      ]),
    );
  }
  $('#count').textContent = `Показано площадок: ${rows.length} из ${SERVICES.length}`;
}

$('#checked').textContent = CHECKED_AT;
$('#sort').addEventListener('change', render);
$('#vans-only').addEventListener('change', render);
render();
