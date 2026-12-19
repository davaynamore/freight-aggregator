// All user-facing text lives here so a second language is a new dictionary,
// not a hunt through the UI code.

const ru = {
  noPosition: 'Точка не задана — расстояния до погрузки не считаются.',
  position: 'Вы здесь: {label}',
  searching: 'Ищу…',
  notFound: 'Ничего не найдено.',
  geoFailed: 'Не удалось определить местоположение: {reason}',
  geoUnsupported: 'Браузер не поддерживает геолокацию.',
  found: 'Найдено грузов: {count}',
  nothing: 'Под эти фильтры грузов нет. Расширьте радиус или уберите фильтры.',
  noSources: 'Грузов пока нет. Найдите груз на бирже и добавьте его вручную в блоке «Добавить груз» выше.',
  adding: 'Ищу адреса…',
  added: 'Добавлено: {from} → {to}. Проверьте, что адреса найдены верно.',
  addedHidden: 'Добавлено: {from} → {to}, но груз скрыт фильтрами (вес, радиус, страна, цена или кузов).',
  addNotFound: 'Адрес не найден: {which}. Уточните название.',
  addFailed: 'Не удалось добавить: {reason}',
  addError: {
    origin: 'неверный адрес загрузки',
    destination: 'неверный адрес разгрузки',
    weight: 'вес должен быть больше нуля',
    price: 'цена должна быть больше нуля',
    date: 'укажите дату погрузки',
    tolls: 'платные дороги: число не меньше нуля',
    fees: 'сборы: число не меньше нуля',
  },
  whichFrom: 'откуда',
  whichTo: 'куда',
  deleteLoad: 'Удалить груз {route}',
  manualCargo: 'добавлен вручную',
  econLine: 'Доход {income} ({incomeKm} €/км) · Расход {cost} ({costKm} €/км)',
  econProfit: 'Прибыль {profit} ({profitKm} €/км)',
  sumIncome: 'Доход: {value} · {perKm} €/км',
  sumCost: 'Расход: {value} · {perKm} €/км',
  sumProfit: 'Прибыль: {value} · {perKm} €/км',
  costBreakdown: 'Топливо {liters} л = {fuel} · платные дороги {tolls} · виньетки и сборы {fees} · износ {wear}',
  pickLoad: 'Выберите груз в списке',
  noLoadsToPick: 'Нет грузов, маршрут взять неоткуда',
  loadFailed: 'Источник «{provider}» недоступен.',
  deadhead: 'до погрузки',
  perKm: '€/км',
  routeBuilding: 'Строю маршрут…',
  routeFailed: 'Маршрут не построен ({reason}). Показана прямая линия.',
  routeTotal: 'Всего {km} км · {time}',
  routeLegPickup: 'К погрузке: {km} км · {time}',
  routeLegLoaded: 'С грузом: {km} км · {time}',
  routeNote: 'Без учёта топлива и дорожных сборов. Маршрут для легкового профиля (оценка).',
  routeProvider: 'Маршрут: {provider}',
  anyOption: 'Любая',
  vehicle: { van: 'Фургон', box: 'Бортовой/Box', curtain: 'Тент' },
};

export function t(key, vars = {}) {
  const value = key.split('.').reduce((o, k) => o?.[k], ru);
  if (typeof value !== 'string') return key;
  return value.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}
