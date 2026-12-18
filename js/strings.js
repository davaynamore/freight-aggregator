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
  noSources: 'Источники грузов пока не подключены, поэтому списка нет. Искать можно на биржах в блоке ниже.',
  pickLoad: 'Выберите груз в списке',
  noLoadsToPick: 'Нет грузов, маршрут взять неоткуда',
  loadFailed:'Источник «{provider}» недоступен.',
  deadhead: 'до погрузки',
  perKm: '€/км',
  routeBuilding: 'Строю маршрут…',
  routeFailed: 'Маршрут не построен ({reason}). Показана прямая линия.',
  routeTotal: 'Всего {km} км · {time}',
  routeLegPickup: 'К погрузке: {km} км · {time}',
  routeLegLoaded: 'С грузом: {km} км · {time}',
  routeProfit: 'Выручка {price} за {km} км = {rate} €/км',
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
