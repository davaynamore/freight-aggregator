// Safety badge with a popup: opens on hover, keyboard focus or tap, stays while the
// pointer is inside it (so its links can be used) and closes on Escape.
import { el } from '../dom.js';
import { groupHazards } from './safety.js';

export const LEVELS = {
  danger: 'Опасно', caution: 'Осторожно', unknown: 'Не проверено', ok: 'Угроз не найдено', pending: 'Проверяю…', info: 'К сведению',
};
export const TIMING_LEVELS = { ...LEVELS, danger: 'Не успеть', caution: 'Риск опоздать', ok: 'Успеваю' };
export const RETURN_LEVELS = { ...LEVELS, danger: 'Пустой возврат', caution: 'Мало грузов', ok: 'Груз есть' };
export const levelBadge = (level, labels = LEVELS) => el('span', { class: `risk risk-${level}`, text: labels[level] });

export const isLink = (url) => Boolean(url) && (url.startsWith('https://') || url.startsWith('evidence.html?'));
const shortDate = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const sourceLink = (url, source) =>
  el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: `Источник: ${source}` });

function content(level, hazards, labels) {
  if (level === 'pending') return [el('p', { text: 'Запрашиваю прогноз и сводки…' })];
  if (!hazards.length) {
    return [
      el('p', { text: 'По доступным источникам угроз на маршруте и в даты рейса не найдено.' }),
      el('p', { class: 'muted', text: 'Не проверяются перекрытия дорог, забастовки и очереди на границах. Прогноз меняется: откройте дашборд перед выездом.' }),
    ];
  }
  return groupHazards(hazards).map((h) =>
    el('section', {}, [
      el('p', {}, [levelBadge(h.level, labels), ' ', el('strong', { text: h.text })]),
      el('p', { class: 'muted', text: [h.dates.map(shortDate).join(', '), h.where].filter(Boolean).join(' · ') }),
      ...(h.detail ? [el('p', { text: `${shortDate(h.date)}: ${h.detail}` })] : []),
      el('p', { text: h.advice ?? '' }),
      ...(isLink(h.url) ? [sourceLink(h.url, h.source)] : []),
    ]),
  );
}

let open = null; // the popup on screen, so that only one exists
let counter = 0;
export function closeRiskTip() {
  open?.hide();
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && open) open.hide(true);
});

export function riskTip(level, hazards, { labels = LEVELS, about = 'Безопасность' } = {}) {
  const id = `risk-tip-${++counter}`;
  const button = el('button', { type: 'button', class: 'risk-button', 'aria-expanded': 'false', 'aria-controls': id }, [levelBadge(level, labels)]);
  const tip = el('div', { id, class: 'risk-tip', popover: 'manual', role: 'dialog', 'aria-label': `${about}: ${labels[level]}` }, content(level, hazards, labels));
  const root = el('span', { class: 'risk-wrap' }, [button, tip]);
  let timer = 0;
  let quiet = false;

  const controller = {
    hide(refocus = false) {
      clearTimeout(timer);
      if (tip.isConnected && tip.matches(':popover-open')) tip.hidePopover();
      button.setAttribute('aria-expanded', 'false');
      if (open === controller) open = null;
      if (refocus) {
        quiet = true; // returning the focus must not reopen the popup
        button.focus();
        quiet = false;
      }
    },
  };
  const show = () => {
    clearTimeout(timer);
    if (quiet || open === controller) return;
    open?.hide();
    tip.showPopover();
    open = controller;
    button.setAttribute('aria-expanded', 'true');
    const at = button.getBoundingClientRect();
    const size = tip.getBoundingClientRect();
    const below = at.bottom + 6;
    tip.style.left = `${Math.max(8, Math.min(at.left, window.innerWidth - size.width - 8))}px`;
    const top = below + size.height > window.innerHeight - 8 ? at.top - size.height - 6 : below;
    // a short screen may have room neither above nor below: keep the popup on it
    tip.style.top = `${Math.max(8, Math.min(top, window.innerHeight - size.height - 8))}px`;
  };
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.hide(), 300);
  };

  root.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && show());
  root.addEventListener('pointerleave', (e) => e.pointerType !== 'touch' && later());
  root.addEventListener('focusin', show);
  root.addEventListener('focusout', (e) => !root.contains(e.relatedTarget) && later());
  button.addEventListener('click', show);
  return root;
}
window.addEventListener('scroll', (e) => {
  if (open && !(e.target instanceof Element && e.target.closest('.risk-tip'))) open.hide();
}, true);
