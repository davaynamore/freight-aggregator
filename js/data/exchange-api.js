// What a developer can actually do with each freight exchange: public API, who gets access,
// what the terms say about automated access, what the data covers. Source: three research
// reports of 2026-12-23 (A1, A2, A3), merged; the human-readable matrix is docs/exchange-api-matrix.md.
//
// Every claim carries evidence: 'П' read by the researcher in the primary source (the page,
// the terms, the API document), 'В' secondary (an article, a review, a search result),
// '—' looked for and not found. An empty cell is allowed only as a string starting with "[—]".
// "Not found" is not "does not exist".
//
// api.exists / api.carrierSearch:  'yes' | 'no' | 'unknown'
//   carrierSearch is about a public method to search loads for a carrier (not about publishing).
// terms.automatedAccess classifies the clause on automated reading (bots, scripts, scrapers),
// not the clauses on copying or resale, and not the API: an API offered by contract or approval
// is recorded in api/access, never here.
//                         'forbidden' the text bans automated reading and names no way to be allowed it
//                         'consent'   the text allows automated reading with the owner's express
//                                     (usually written) consent or authorisation
//                         'silent'    the terms were read and do not address automated access
//                         'unknown'   the terms were not read or not found
// suitability 0..3, for an aggregator of van loads up to 3.5 t, derived from the record itself:
//   3 documented carrier-search API and a developer without a contract may get it on published terms
//   2 a search API exists, but only by agreement or after the exchange approves the account
//   1 API only for publishing/orders, or not enough data
//   0 automated access forbidden and no public search method
// serviceId: the id of the row in services.js, or null when that file has no such exchange.

export const EXCHANGE_API_CHECKED_AT = '2026-12-23';

export const EXCHANGE_API = Object.freeze([
  {
    "id": "trans-eu",
    "serviceId": "trans-eu-tfc",
    "name": "Trans.eu",
    "group": "Продукты: TFC для перевозчика, TFF для экспедитора, TFS/CargoON для грузоотправителя. Trans.eu Group S.A., Wrocław, KRS 0000720763 (по Регламенту платформы). Бренд Haulage Exchange их брендом НЕ найден: поисковые источники называют владельцем Transport Exchange Group Ltd (Лондон), прямого подтверждения нет",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "no",
      "modules": [
        "freights-section: создание, публикация, согласование и архив СВОИХ грузов, оферты и предложения по своим грузам, частные и брендированные биржи, контракты и фиксированные маршруты",
        "vehicles: создание, обновление, обновление публикации и список СВОИХ предложений транспорта (Vehicle exchange)",
        "orders, transports-in-realization (мониторинг), fleet, partners, my-company, attachments, dock-scheduler"
      ],
      "docsUrl": "https://www.trans.eu/api/yaml-documentation/",
      "version": "TransEu_API 2.22 (YAML, консолидированная документация; число методов 141 из прошлой сессии заново не пересчитывалось)",
      "evidence": "П",
      "note": "Подтверждено чтением: https://www.trans.eu/api/general-information/about-api/ перечисляет возможности (создать и опубликовать груз, статус и данные принятого груза, мониторинг, заказы, профиль компании, контрагенты) и в списке нет поиска грузов публичной биржи для перевозчика. get-freights-list-2 описан как загрузка 'not accepted and not archived freights created in the same customer (company) account', то есть собственные грузы компании. Раздел vehicles описывает размещение и чтение собственных предложений транспорта. Регламент API (раздел I) называет целью 'automatic placing of offers on the Exchange, searching for available cars, as well as monitoring of orders': это поиск транспорта (сторона грузоотправителя), не поиск грузов. Вывод 'публичного метода поиска грузов для перевозчика нет' относится к публичной документации v2.22; закрытые партнёрские каналы не исключены (см. precedents). Значение bus в справочнике: 'van' на платформе, весовых классов (3,5 t) в справочнике нет (страница прочитана через WebFetch, таблица соответствия кузовов и размеров плохо читалась)."
    },
    "access": {
      "who": "Владелец или администратор программного обеспечения или сайта, 'used first of all by representatives of the TFL industry' (определение Partner в Регламенте API, раздел I). Отдельная программа для TMS и ERP: https://trans.eu/en/partnership ('Individual terms of cooperation in the Standard program', договор между Trans.eu и провайдером ПО).",
      "process": "Регламент API III.1: заявка через электронную форму; Trans.eu связывается 'within 5 days' для проверки заявителя и ПО; вправе отказать 'without giving any reasons'. III.2: после проверки заявитель принимает актуальную версию Регламента, в течение 7 рабочих дней в production-среду выдаётся ключ активации. III.7: стороны планируют завершить интеграцию за 60 дней. Каждый конечный пользователь авторизуется своими логином и паролем Trans.eu через окно входа в ПО партнёра.",
      "fee": "API бесплатен: Регламент API III.4 'non-exclusive, free licence'; FAQ 'Integration is free of charge, but to fully access Trans.eu API a valid user account is required'. Функции управления грузами доступны только после принятия условий микроплатежей (about-api). Подписка пользователя платная (см. data.price).",
      "minRequirements": "Нужна действующая учётная запись пользователя Trans.eu; для TMS-программы нужен договор провайдера с Trans.eu. Обязательного объёма или клиентского пула в прочитанных документах не найдено [—]: проверено Регламент API, FAQ, страницы partnership и enterprise integration.",
      "sandbox": "Нет. FAQ: 'No, all test requests and development is being made directly on the production (final) environment'. Регламент API III.9: партнёр без доступа получает учётную запись на пробный период на общих условиях.",
      "evidence": "П",
      "note": "Страница https://www.trans.eu/api/software-provider-form/ сама текста условий не содержит (только форма). Критерии допуска формулируются как усмотрение Trans.eu (III.1). Редакция и дата Регламента API на странице не указаны."
    },
    "tech": {
      "auth": "OAuth 2.0 Authorization Code (RFC 6749): client_id, client_secret и api-key, выдаваемые при регистрации приложения; пользователь вводит учётные данные на странице входа Trans.eu; код действует 1 минуту; токен Bearer, есть refresh token. Страница https://www.trans.eu/api/general-information/authorization-process/ требует 'to give the possibility to authorize each individual user separately'.",
      "rateLimits": "FAQ: запросы API 'limited with the same amount of request as per the usual user account'. Конкретных чисел в API-документации не найдено [—]. Регламент платформы VI.2.3 задаёт лимит передачи для каждого пользователя 'от 1000 до 10000 отображений в месяц' (относится ли он к вызовам API, текст не говорит).",
      "format": "REST, спецификации YAML (OpenAPI) 2.22; пагинация до 30 записей на страницу (get-freights-list-2); фильтры, сортировка, выбор полей.",
      "vanFilter": "Для СВОИХ грузов есть фильтры truck_body_type, truck_body_types, loading_place, unloading_place, loading_date; в предложениях транспорта поле vehicle_size (значение Bus). Для поиска публичной биржи методов нет, поэтому фильтра 'bus до 3,5 t' в API нет. В интерфейсе платформы страница https://www.trans.eu/en/freight-exchange/van-transport/ заявляет фильтры по типу кузова, внутренним размерам и грузоподъёмности для 'vans up to 3.5 tons' [В/маркетинг].",
      "regions": "Ограничений по регионам в прочитанной документации не найдено [—].",
      "evidence": "П",
      "note": "Каждый запрос выполняется от имени конкретного пользователя Trans.eu: общего серверного ключа для чтения биржи по схеме документации нет."
    },
    "terms": {
      "automatedAccess": "consent",
      "clause": "Регламент Платформы Trans.eu, глава VI ('Ответственность и права Лицензиодателя/Поставщика услуг'), пункт 2.7; дополнительно VI.2.6 d), VI.2.5, VI.3.3 c), Приложение 1 пункт 2.2; Регламент API раздел VIII пункт 1 a)-c), пункт 2",
      "quote": "2.7. Dane udostępnione poprzez Oprogramowanie mogą być przetwarzane (w tym w szczególności pobierane) wyłącznie za pomocą dostępnych funkcji i usług Platformy lub w ramach integracji w oparciu o API udostępniane zgodnie z Regulaminem API (https://www.trans.eu/api/). Zautomatyzowane przetwarzanie (w tym w szczególności kopiowanie lub pobieranie), np. za pośrednictwem interfejsów, oprogramowania firm trzecich, botów, skryptów lub innych środków pomocniczych, które odbiegają od standardowych przeglądarek internetowych, wymaga wyraźnej zgody Licencjodawcy udzielonej w formie pisemnej. | EN (официальный перевод, тот же пункт): \"Automated processing (including in particular copying and downloading), e.g. via interfaces, third-party software, bots, scripts or other auxiliaries, which differ from standard web browsers, requires the express consent of the Licensor in writing.\" | API VIII.1 c): \"share the Trans.eu System database, either in full or in part, with third parties or enable third parties to access the Trans.eu System in any way; this provision does not apply to making the database available to the Users and their access to the Trans.eu System via the Website/Software, in accordance with the specification of the Trans.eu System's API.\"",
      "termsUrl": "https://www.trans.eu/wp-content/uploads/2026/04/Regulamin-PLATFORMY-TRANS.EU-01.05.2026.pdf (PL); EN: https://www.trans.eu/wp-content/uploads/2026/04/EN_Regulations-of-the-TRANS.EU-PLATFORM-01.05.2026-1.pdf; API: https://www.trans.eu/api/regulations/",
      "termsDate": "Регламент Платформы: 'Data wejścia w życie Regulaminu: 01.05.2026' (действует на 2026-12-23). Опубликована следующая редакция с датой 01.01.2027 (https://www.trans.eu/wp-content/uploads/2026/12/PL_Regulamin-PLATFORMY-TRANS.EU-01.01.2027.pdf); текст пункта VI.2.7 в ней совпадает с редакцией 01.05.2026 (сверено построчно, отличается только пробелами). Номера редакции в документе нет, только дата. Регламент API: версия и дата на странице не указаны [—].",
      "aiProcessing": "В Регламенте платформы (PL и EN, редакция 01.05.2026) слов о ИИ, машинном обучении, обучении моделей на данных [—] не найдено поиском по тексту (sztuczn, artificial, AI, machine learning). Нормы про 'boty, skrypty' из VI.2.7 охватывают любую автоматическую обработку. Отдельный регламент 'Asystent Negocjacji AI' относится к услуге платформы и не про сторонние ИИ-системы (не читался).",
      "resale": "VI.2.6 d): запрещено 'pobieranie zawartości części lub całości Oprogramowania, w szczególności Bazy Danych i wtórne ich wykorzystywanie w całości lub w części, bez wyraźnej pisemnej zgody Licencjodawcy'. VI.2.5: копирование, изменение, распространение Базы данных пользователей без письменного согласия запрещены. VI.3.3 c): за нарушение VI.2.5 или VI.2.7 договорная неустойка в размере удвоенной годовой абонентской платы нетто. Регламент API VIII.1 a)-c): нельзя скачивать и повторно использовать базу, нельзя делиться базой с третьими лицами; VIII.2: неустойка 100 000 PLN за нарушение a)-c). Приложение 1 пункт 2.2 а)-c): запрещены перепродажа, посредничество, предоставление третьим лицам прав на ПО, сублицензии.",
      "evidence": "П"
    },
    "data": {
      "freshness": "Данных о задержке выдачи в первоисточниках не найдено [—]. API-раздела выдачи публичной биржи для перевозчика нет.",
      "vanOffers": "Заявления самой Trans.eu: около 7,4 млн предложений грузов за январь-апрель 2024, рост 21,6% к аналогичному периоду (https://tfc.trans.eu/en/blog/transport-market/van-a-flood-of-offers-for-loads-up-to-3-5-t); на странице https://www.trans.eu/en/freight-exchange/van-transport/: 'A large share of our spot transactions involve express vans' и 'thousands of express and spot loads' ежедневно. Это маркетинг вендора, число именно фургонов до 3,5 t и по Польше не найдено [—].",
      "ratesVisible": "Не установлено [—]: в прочитанных страницах нет утверждения, что ставка показывается в публичной выдаче. В API есть методы 'price offer negotiation' по своим грузам.",
      "price": "Подтверждено первоисточником (https://help.trans.eu/l/en/getting-started/trans-eu-pricing-update-2026, прочитано 2026-12-23): TFC (перевозчик) с 1 июня 2026 'Subscription: PLN 530 net / month (EUR 125)', в подписку входят 2 активных пользователя, дополнительный 'PLN 135 net / month (EUR 30)'. TFF и TFS (CargoON) с 1 апреля 2026: 'PLN 769 net / month (EUR 179)', доп. место PLN 155 (EUR 35). Оговорка: на странице 'net' стоит при цене в PLN, у суммы в EUR слова 'net' нет. Цифра '125 € в месяц' подтверждена. Сторонний сайт Hackceleration называет ещё '20 offers included, 1 EUR per extra offer' (вторичный источник из поисковой выдачи, не открывался, не подтверждено).",
      "evidence": "П",
      "note": "Условия публикации CargoON (100 публикаций в месяц) относятся к грузоотправителю, не к поиску. [A3, В] Вторичное заявление из выдачи: «about 6,500 van carriers and 18,500 shippers» (маркетинг Trans.eu, не проверено)."
    },
    "precedents": {
      "note": "Программа партнёров для TMS и ERP: https://trans.eu/en/partnership и https://enterprise.trans.eu/en/solutions/integration/ (публично нет списка партнёров; текст страницы: 'Information on partners and integrated systems included in marketing materials'). По публикациям trans.info [В, прочитано через WebFetch]: SLS Transport (публикация ofert и обратный поток переговоров), frameLOGIC (партнёрская интеграция, подписание 04.11.2026, цитата: 'Dane z ofert ładunków zostaną połączone z planerem i mapą dyspozytora wewnątrz systemu frameLOGIC'), CargoCrush (30.10.2026: 'CargoCrush uzyska możliwość analizy dostępnych ofert i rekomendowania przewoźnikom dodatkowych ładunków'); оба последних материала помечены как спонсорские. Из них следует, что у Trans.eu есть партнёрский путь показа оферт грузов внутри стороннего ПО, но публичная документация API v2.22 такого метода не содержит; механизм доступа (договор, закрытый эндпоинт) не раскрыт. Spedity называет Trans.eu подключаемым по действующей лицензии клиента (https://spedity.com/en/freight-exchange/, карточка Trans.eu: 'Pluggable into Spedity with an active licence'; блог: 'you connect the exchanges you already subscribe to (Teleroute, TIMOCOM, Trans.eu)') [П, прочитано 2026-12-23]; технический способ подключения не раскрыт. QTMS: подключение к Trans.eu не найдено [—] (QTMS называет только TIMOCOM и Teleroute).",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://www.trans.eu/wp-content/uploads/2026/04/Regulamin-PLATFORMY-TRANS.EU-01.05.2026.pdf",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Регламент платформы PL, в силе с 01.05.2026: глава VI пункт 2.7, VI.2.3, 2.5, 2.6, VI.3.3, приложение 1 п. 2.2"
      },
      {
        "url": "https://www.trans.eu/wp-content/uploads/2026/04/EN_Regulations-of-the-TRANS.EU-PLATFORM-01.05.2026-1.pdf",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Английский текст того же регламента, пункт VI.2.7"
      },
      {
        "url": "https://www.trans.eu/wp-content/uploads/2026/12/PL_Regulamin-PLATFORMY-TRANS.EU-01.01.2027.pdf",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Будущая редакция с 01.01.2027, пункт VI.2.7 без изменений по смыслу"
      },
      {
        "url": "https://www.trans.eu/api/regulations/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Регламент API: допуск, 5 дней, 7 рабочих дней, бесплатная лицензия, VIII.1 a)-c), неустойка 100 000 PLN"
      },
      {
        "url": "https://www.trans.eu/api/general-information/faq/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Бесплатно, нет песочницы, лимиты как у обычного аккаунта, авторизация по учётным данным"
      },
      {
        "url": "https://www.trans.eu/api/general-information/authorization-process/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "OAuth 2.0 Authorization Code, client_id, client_secret, api-key"
      },
      {
        "url": "https://www.trans.eu/api/general-information/about-api/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Перечень возможностей API без поиска грузов биржи"
      },
      {
        "url": "https://www.trans.eu/api/yaml-documentation/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Версия 2.22, список методов freights-section, vehicles"
      },
      {
        "url": "https://www.trans.eu/api/freights-section/get-freights-list-2/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Метод списка грузов своей компании, фильтры, 30 на страницу"
      },
      {
        "url": "https://www.trans.eu/api/vehicles/vehicle-offer-description/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Предложения транспорта: собственные, поле vehicle_size Bus"
      },
      {
        "url": "https://www.trans.eu/api/general-information/allowed-values/",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Справочник размеров: bus = van, весовых классов нет (прочитано через пересказ WebFetch, не дословно)"
      },
      {
        "url": "https://help.trans.eu/l/en/getting-started/trans-eu-pricing-update-2026",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Цены TFC 125 EUR / PLN 530 с 1.06.2026, TFF 179 EUR"
      },
      {
        "url": "https://trans.eu/en/partnership",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Программа партнёров TMS и ERP"
      },
      {
        "url": "https://www.trans.eu/en/freight-exchange/van-transport/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Маркетинговые заявления о фургонах до 3,5 t"
      },
      {
        "url": "https://tfc.trans.eu/en/blog/transport-market/van-a-flood-of-offers-for-loads-up-to-3-5-t",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Цифра 7,4 млн предложений янв-апр 2024 (заявление вендора)"
      },
      {
        "url": "https://trans.info/pl/trans-eu-i-cargocrush-lacza-sily-inteligentna-optymalizacja-transportu-z-dostepem-do-ladunkow-trans-eu-511998",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "CargoCrush, спонсорский материал 30.10.2026"
      },
      {
        "url": "https://trans.info/pl/trans-eu-i-framelogic-podpisuja-umowe-partnerska-integracja-pokaze-ladunki-wewnatrz-planera-tms-511880",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "frameLOGIC, спонсорский материал 30.10.2026"
      },
      {
        "url": "https://www.trans.eu/api/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "навигация, ссылки на регламенты"
      },
      {
        "url": "https://www.trans.eu/api/?p=942",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "микроплатежи, индивидуальная авторизация"
      },
      {
        "url": "https://impargo.de/en/blog/top-10-freight-exchanges",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "цены и цифры вендорской статьи"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "API v2.22 прочитан: только свои грузы и машины, заказы и мониторинг, метода поиска грузов для перевозчика нет; автоматизация по Регламенту VI.2.7 только с письменного согласия.",
    "note": "Противоречие: A3 (вторичное чтение, регламент API не читался) ставил carrierSearch: yes и сам оговаривал, что текст не прочитан; A1 прочитал about-api и YAML v2.22 и метода поиска чужих грузов не нашёл, принято no. Цифры сети на самом Trans.eu расходятся: 34 000 перевозчиков (partnership) против 25 000 (enterprise integration). Цифра из A3 про 6 500 фургонных перевозчиков и 18 500 грузоотправителей идёт из маркетинга по поисковой выдаче [В]. Владелец бренда Haulage Exchange не подтверждён. Продукты: TFC для перевозчика, TFF для экспедитора, TFS/CargoON для грузоотправителя."
  },
  {
    "id": "timocom",
    "serviceId": "timocom",
    "name": "TIMOCOM",
    "group": "TIMOCOM GmbH (Erkrath, Германия); независимая группа",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "yes",
      "modules": [
        "Freight Exchange Offer API (публикация грузов и транспортных мощностей из TMS)",
        "Freight Exchange Search API (поиск грузов и свободного транспорта в бирже из ПО клиента)",
        "Company Profiles API",
        "Transport Orders API",
        "Live Shipment Tracking API",
        "Freight Price Insights API (средние цены в EUR за км и тур, для тента 13,6 ldm и 24 t)"
      ],
      "docsUrl": "https://developer.timocom.com (Stoplight, текстом не читается); читаемые зеркала: https://www.timocom.co.uk/api-integration-guide, https://timocom.co.uk/services/interfaces/freight-exchange-interface",
      "version": "API Integration Guide 'Version: V3 (April 2023)' (строка на странице гайда); версия самих API не установлена [—]; 6 API по странице интерфейсов, в GTC перечислено 6 пунктов 3h(1.1)-(1.6)",
      "evidence": "П",
      "note": "Поиск реализован двухшаговым: 'a first search provides up to 30 anonymised offers. By clicking on an offer, the details needed to contact the business partner are shown' (API Integration Guide). Первый шаг показывает частично анонимизированные данные, полные контакты на втором шаге; гайд советует счётчик просмотров, потому что 'customer offers are often based on contingents'. Также: 'generic searches (e.g., all freight offers within Germany) are only allowed once permission has been granted by TIMOCOM. The need for such searches must be explained by the customer.' Назначение поиска по гайду: автоматизировать ручной поиск пользователя по параметрам (обратные грузы). Страницы developer.timocom.com (launch checklist, business approval, OAuth2) загружаются как JS-приложение, текст не получен [—]. [A3, В] Документ «Freight Exchange 2.6.0, 2024-01» назван только в выдаче поиска; по ссылке A1 получил 404. A3 и A1 сходятся в том, что Search API доступен партнёрам TIMOCOM (TMS/ERP) через partner manager и Partner Agreement, срок внедрения 1-4 дня по оценке страницы."
    },
    "access": {
      "who": "Провайдер TMS/ERP, ассоциации и сети, телематика ('Do you offer a TMS/ERP system... become an integration partner'); также клиент TIMOCOM с собственной разработкой: 'I have an in-house developed TMS/ERP system. Can I still use TIMOCOM's APIs? Yes. We have independent partner solutions' (страница интерфейсов).",
      "process": "По странице https://www.timocom.co.uk/services/interfaces/interfaces-partner: онлайн-форма о компании, клиентах и планируемой интеграции; обсуждение требований; согласование объёма проекта и пилотных клиентов; разработка и тест в sandbox; запуск. Гайд: партнёр получает документацию, проверяет техтребования, присылает черновик внедрения; финальную оценку делают Product Management и Partner Management; действует Partner Agreement и условия TIMOCOM. Nango (вторичный источник): запрос на api@timocom.com, тестовые client credentials, тип гранта фиксируется при регистрации клиента (authorization code), прод-ключи выдаются после бизнес-апрува.",
      "fee": "Не опубликована [—]: ни на страницах интерфейсов, ни в GTC размеров платы за API нет. GTC 3h(1): API подключается 'if agreed' (по договорённости). Nango: запрос ненужных продуктов 'causes unnecessary billing events', то есть тарификация по событиям существует (вторичный источник).",
      "minRequirements": "Для публикации грузов страница указывает ориентир '100 freight offers per day' (рекомендация для Offer API, не условие допуска). Минимальных объёмов для Search API не найдено [—]. Пилотные клиенты определяются в рамках проекта. GTC 3h(2): все пользователи интерфейса должны иметь персональный доступ (лицензию) в Marketplace.",
      "sandbox": "Да: 'test it in our sandbox environment' (страница interfaces-partner). Тестовые данные не мигрируют в прод (Nango, вторичный).",
      "evidence": "П",
      "note": "Срок внедрения: 'This can take between 1 and 4 days' (на стороне TMS, страница интерфейсов). Сроки согласования Partner Agreement не найдены [—]. Текст Partner Agreement публично не найден [—]: искал на страницах interfaces-partner, api-integration-guide, GTC."
    },
    "tech": {
      "auth": "OAuth2; по Nango один клиент поддерживает один тип гранта, назначаемый TIMOCOM; scope вида profile:company:read (вторичный источник; документация developer.timocom.com не прочитана).",
      "rateLimits": "Не найдено [—]. Косвенно: контингент просмотров контактов, о котором говорит гайд.",
      "format": "REST/JSON предположительно; документ 'API Freight Exchange Web Service Interface Documentation' v2.6.0 (2024-01) по ссылке из поиска вернул 404, содержание не прочитано [—].",
      "vanFilter": "Не установлено [—]: спецификация Search API текстом не получена. Гайд говорит о поиске 'based on specific parameters' и о подборе по вместимости, но перечня полей (тип кузова, вес, длина) не приводит.",
      "regions": "Не найдено [—]; маркетинг заявляет клиентов из 46 стран (вторичное чтение через ki-syndikat.de).",
      "evidence": "П",
      "note": "Ключевое ограничение по GTC 3h(2): 'The user shall ensure that all persons using the usage options of the interface are licensed with personal access within TIMOCOM's Marketplace. Without an agreed personal access, persons are not authorised to use the interface and the Marketplace.' То есть API не отдаёт данные приложению без лицензии TIMOCOM у каждого конечного пользователя."
    },
    "terms": {
      "automatedAccess": "consent",
      "clause": "GTC TIMOCOM (англ.): раздел 3 'The right of use', пункт (3) (автоматизация и выгрузка); раздел 3h 'API services' пункты (1.1), (2); раздел 3n 'Messenger' пункт (8)(iii); раздел 5 пункт (2); раздел 3a пункт (3)",
      "quote": "3 (3): \"The data made available by the Marketplace may be extracted exclusively through the existing export or print function. Any automation of the use of the Marketplace, be it through an interface, third-party software, bots, scripts or other aids which deviate from the standard of commercially available browsers such as Chrome, Firefox or Microsoft Edge, requires the written consent of TIMOCOM.\" | 3n (8)(iii): \"using unauthorised robots, spiders, scrapers or other automated means to access the service or to scrape, data mine, harvest, aggregate or index the service\" | 5 (2): \"This licence agreement does not authorise the granting of sub-licences or the passing on to third parties of the data or usage possibilities obtained through the Marketplace\"",
      "termsUrl": "https://www.timocom.co.uk/GTC",
      "termsDate": "'Status: 01.01.2026' (последняя строка документа на странице)",
      "aiProcessing": "3 (4): 'The services may include systems with artificial intelligence (hereinafter: AI). The user is responsible for ensuring that the persons involved in his company have the necessary knowledge.' Это про функции TIMOCOM (раздел о TIMOCOM AI для чтения заявок), запрета обработки данных биржи ИИ третьей стороны в прочитанном тексте нет, но запреты на aggregate, scrape и передачу третьим лицам действуют независимо от ИИ.",
      "resale": "3 (2) d): запрещено 'Set-up of data collections, especially those that allow a profile of another user to be created'; 3n (8): запрещено продавать, распространять, предоставлять доступ к сервису третьим лицам и использовать сервис для разработки 'a product, software or service that is functionally similar to or derived from the service'; 3a (3) (раздел Company Search): 'Copying either the entire database or essential parts of it is forbidden under copyright law'. Пункт 3n(8) стоит внутри блока Messenger по расположению в тексте; применимость ко всему Marketplace по его формулировке ('the service, the technology') толкование юриста, я его не делаю.",
      "evidence": "П"
    },
    "data": {
      "freshness": "Не установлено [—]. Маркетинг: 'up to 1 million freight and vehicle space offers daily' (заявление вендора).",
      "vanOffers": "Не найдено [—]: цифр по фургонам до 3,5 t нет. Страница interfaces называет '55,000' клиентов, страница interfaces-partner '58,000' (расхождение внутри одного вендора).",
      "ratesVisible": "Не установлено [—]. Freight Price Insights API даёт среднюю цену только для стандартного тента 13,6 ldm и 24 t (GTC 3h 1.6), для фургонов она не рассчитана.",
      "price": "Официально не публикуется (подтверждено: на страницах вендора цены нет; ki-syndikat.de: 'Keine öffentlichen Preise für die Frachtenbörse'; Capterra/Software Advice показывают плейсхолдер 0,10 EUR, который сами листинги не обосновывают). Цифра '120-200 EUR за пользователя в месяц' появилась только в пересказе поисковой системы и на самой странице ki-syndikat.de при чтении не найдена, поэтому как факт не принимается. Первоисточников цены нет [—]. GTC 3a (6) (для сервиса Company Search): срок договора 1 месяц с продлением на месяц; для тарифов 'unlimited use at a fixed price' действует принцип fair use (GTC, раздел 3, текст читался, пункт не нумерован); годовое повышение цены упоминает ki-syndikat.de со ссылкой на AGB (вторичное, не проверено).",
      "evidence": "—",
      "note": "Тестовая регистрация заявлена бесплатной ('Jetzt kostenlos testen'), условия теста не названы."
    },
    "precedents": {
      "note": "Интеграционные партнёры: список не публичен ('Please contact us if you are interested in an overview of the integrated partners'). Названо в прессе [В]: DKV Mobility (TMS, с 1 сентября 2026, https://transport-online.de/en/news/dkv-mobility-timocom-freight-exchange-integrated-dkv-tms-192935.html: поиск и размещение грузов и мощностей прямо из TMS, прочитано через WebFetch), Sirum (модули Input и Search, по поисковой выдаче), NeoCargo (по заголовку статьи в выдаче). Мультибиржевые агрегаторы: Spedity подключает TIMOCOM по подписке клиента ('Connects to Spedity with your TIMOCOM subscription', https://spedity.com/en/freight-exchange/) [П, прочитано 2026-12-23], QTMS называет TIMOCOM среди бирж, к которым подключается со своими учётными данными клиента (FAQ https://q-tms.eu/products/loadboard) [П]; технический способ подключения (партнёрский API или иной) ни один из них не раскрывает [—].",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://www.timocom.co.uk/GTC",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "GTC: 3(3) автоматизация, 3h API, 3n(8) запрет роботов и агрегации, 5(2), Status 01.01.2026"
      },
      {
        "url": "https://www.timocom.co.uk/api-integration-guide",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Search API: 2 шага, до 30 анонимизированных предложений, общий поиск только с разрешения, Version V3 (April 2023)"
      },
      {
        "url": "https://timocom.co.uk/services/interfaces/freight-exchange-interface",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Шесть API, Search и Offer, срок внедрения 1-4 дня"
      },
      {
        "url": "https://www.timocom.co.uk/services/interfaces/interfaces-partner",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Процесс партнёрства, sandbox, 58 000 клиентов"
      },
      {
        "url": "https://www.timocom.co.uk/api-docs/api-docs-freight-exchange",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Страница API docs: текста нет, ссылка на developer.timocom.com"
      },
      {
        "url": "https://developer.timocom.com/docs/introduction-1/142eb2854f77c-business-approval",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Открыт, текст не получен: Stoplight загрузился как JS-приложение, текст документации недоступен (метка В: первоисточник не прочитан)"
      },
      {
        "url": "https://nango.dev/docs/api-integrations/timocom/how-to-register-your-own-timocom-oauth-app.md",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Процесс получения client credentials, api@timocom.com, тип гранта, бизнес-апрув"
      },
      {
        "url": "https://www.ki-syndikat.de/tools/timocom/",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Цены для биржи не публикуются"
      },
      {
        "url": "https://transport-online.de/en/news/dkv-mobility-timocom-freight-exchange-integrated-dkv-tms-192935.html",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "DKV TMS интегрирована с биржей TIMOCOM с 1.09.2026"
      },
      {
        "url": "https://www.timocom.co.uk/services/interfaces",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "модули API, 1-4 дня"
      }
    ],
    "suitability": 2,
    "suitabilityWhy": "Документирован Freight Exchange Search API, но доступ только по Partner Agreement и после бизнес-одобрения, а общий поиск разрешается отдельно (гайд API V3).",
    "note": "Противоречия: версия документа Freight Exchange 2.6.0 (2024-01) названа только в A3 по выдаче поиска [В], A1 по этой ссылке получил 404 и опирался на API Integration Guide V3 (апрель 2023). Число клиентов 55 000 (interfaces) против 58 000 (interfaces-partner) внутри одного вендора. Прежняя строка services.js называла цену 120–200 € за пользователя; A1 эту цифру на странице ki-syndikat.de не нашёл, а в блоге Spedity оценка другая (~150–250 €, самооценка): точной цены нет ни в одном первоисточнике."
  },
  {
    "id": "teleroute",
    "serviceId": "teleroute",
    "name": "Teleroute (Alpega)",
    "group": "Alpega Group (Alpega S.A./N.V., Бельгия)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "unknown",
      "modules": [
        "T-Interface: автоматическая публикация грузов из TMS экспедитора на Teleroute ('Connect your TMS system to Teleroute and your freight is automatically published')"
      ],
      "docsUrl": "https://www.teleroute.com/en-en/freight-forwarders/t-interface/ (маркетинговая страница; технической документации не найдено)",
      "version": "[—] где искал: страница t-interface, community/faq, carriers/find-freight, alpegagroup.com, поиск по 'Teleroute API carriers search loads'",
      "evidence": "П",
      "note": "Страница T-Interface говорит: 'Teleroute is compatible with 50+ TMS providers'; назначение: публикация грузов (сторона экспедитора). Метода поиска грузов для перевозчика публично не найдено; 'не найдено' не равно 'не существует'. Пресс-релиз 2020 года (businesswire, 403 при открытии) пересказан поиском: API для публикации грузов, 'integrated with more than 50 TMS solutions and has no extra cost to Teleroute's customers' [В, сам текст не прочитан]."
    },
    "access": {
      "who": "[—] где искал: страницы T-Interface, FAQ, join-now, Alpega Carrier GTC. Страница T-Interface адресована экспедиторам, подключающим TMS.",
      "process": "[—] публичного описания процесса получения API нет. Для самой биржи: перед доступом проверяются документы (FAQ: 'a transport licence, a VAT identification number, proof of insurance'); Alpega GTC: 'Access to, and Use of, the Services is subject to Alpega's prior Approval. Alpega may refuse the Purchase Order at its own discretion.'",
      "fee": "T-Interface: по прессе 2020 'no extra cost' [В]. Цена подписки не публикуется: FAQ 'We offer different monthly packages... Contact us for an individual offer'.",
      "minRequirements": "Для членства: лицензия перевозчика, VAT, страховка (FAQ). Требований к интегратору [—].",
      "sandbox": "[—] не найдено.",
      "evidence": "П",
      "note": "Подписка на Teleroute даёт прямой доступ к предложениям Wtransnet и 123cargo (FAQ Teleroute и страница цен 123cargo)."
    },
    "tech": {
      "auth": "[—] не найдено для T-Interface.",
      "rateLimits": "[—]",
      "format": "[—] (Alpega LSP-страницы упоминают REST API для TMS-связи, поисковая выдача, сама страница не читалась)",
      "vanFilter": "[—] для API. В интерфейсе: поиск по маршруту, типу транспорта, объёму и весу (carriers/find-freight: 'Share the route, the dates, the vehicle type, and the volume and weight you have available').",
      "regions": "29 европейских стран (FAQ).",
      "evidence": "П",
      "note": "Заявления об объёме противоречивы внутри вендора: 350 000 предложений в день (carriers/find-freight) против 'over 200,000 offers' (community/faq)."
    },
    "terms": {
      "automatedAccess": "silent",
      "clause": "Alpega General Terms and Conditions for Carriers V1.4: раздел 8 'Customer's undertakings'; раздел 11 'Intellectual property' (iv); раздел 21 'General' (запрет перепродажи сервиса, абзац 'Assignment')",
      "quote": "8: \"Customer undertakes not to Use, and will procure that its Users do not Use the Services to ... (v) resell or commercialise any data available through the Services\" ... \"(iii) strictly confine the use of the Services to its own specific commercial needs as they exist at Customer's site; (iv) where online freight exchange Services are concerned: immediately withdraw from the Services any information in respect of which a final agreement has been concluded with a Third Party, not mention any price in connection with its offer in the open freight exchange\" | Лицензия: \"Customer and the Users may not in any way ... (iv) pass on, dispose of, grant as a sub-licence, lease, lend or distribute the Service or Documentation to a Third Party.\"",
      "termsUrl": "https://www.alpegagroup.com/en-en/Media/Files/terms-conditions/alpega-carrier-terms-and-conditions-2024/ (PDF, редирект на /var/site/storage/original/application/ee9552419b7a579171cf221a39286fba.pdf); индекс: https://www.alpegagroup.com/en-en/terms-of-use/tc-carriers/",
      "termsDate": "Колонтитул документа: 'Alpega Carriers tc GB 2024 - V1.4'; точной даты вступления в силу в тексте не нашёл [—]. Применяется к Teleroute (бельгийское право), Wtransnet (испанское), Bursa/123cargo (румынское) по индексной странице. Специальные условия (STC) и Purchase Order не публичны и не читались.",
      "aiProcessing": "Раздел 12 'Data' GTC V1.4: клиент даёт Alpega право обрабатывать свои данные 'for purposes of performing big data analytics and/or generating industry-wide analyses, statistics and reports' (слов про машинное обучение в GTC нет; они есть в Regulation 123cargo). Запретов на ИИ-обработку выдачи клиентом в GTC не найдено [—] (поиск по тексту GTC слов robot, scrap, crawl, spider, artificial, machine learning результатов не дал).",
      "resale": "8 (v): запрещено 'resell or commercialise any data available through the Services'; уступка: 'Customer shall not resell to, make available for use by, or otherwise transfer title to any Service to, any User or other Third Party, including any reseller, without prior written consent of Alpega.'",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—] не найдено. Декларация: 'Every day, over 200,000 offers are published on Teleroute by more than 70,000 transport professionals' (FAQ).",
      "vanOffers": "[—] числа для фургонов до 3,5 t нет. FAQ утверждает, что подходит любой размер перевозчика ('owner-drivers, transport companies, carriers and freight forwarders').",
      "ratesVisible": "По GTC клиент обязан 'not mention any price in connection with its offer in the open freight exchange', то есть ставка в открытой бирже по договору не указывается; цена согласуется напрямую (страница Wtransnet: 'You get the poster's contact details and agree the price and departure date with them directly'). Это условие, фактическая выдача не проверялась (без регистрации).",
      "price": "Не публикуется [—]: FAQ 'Contact us for an individual offer or request a free demo'. Первоисточников суммы нет.",
      "evidence": "П",
      "note": "Один аккаунт Alpega-бирж даёт доступ к трём биржам (при соблюдении условий допуска)."
    },
    "precedents": {
      "note": "Список интеграционных партнёров публично: заявлено '50+ TMS providers' без названий (страница T-Interface). Мультибиржевые агрегаторы: Spedity подключает Teleroute по лицензии клиента ('Connect your active Teleroute licence', https://spedity.com/en/freight-exchange/) [П, прочитано 2026-12-23], QTMS называет Teleroute среди бирж, подключаемых по учётным данным клиента (FAQ https://q-tms.eu/products/loadboard) [П]; технический способ подключения не раскрыт [—].",
      "evidence": "П"
    },
    "sources": [
      {
        "url": "https://www.teleroute.com/en-en/freight-forwarders/t-interface/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "T-Interface для публикации грузов из TMS, 50+ TMS"
      },
      {
        "url": "https://www.teleroute.com/en-en/community/faq/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Документы для допуска, цена по запросу, 29 стран, доступ к Wtransnet и 123cargo"
      },
      {
        "url": "https://www.teleroute.com/en-en/carriers/find-freight/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "350 000 предложений в день, поиск по маршруту и типу ТС"
      },
      {
        "url": "https://www.alpegagroup.com/en-en/terms-of-use/tc-carriers/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Индекс условий для перевозчиков, право по брендам"
      },
      {
        "url": "https://www.alpegagroup.com/en-en/Media/Files/terms-conditions/alpega-carrier-terms-and-conditions-2024/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "GTC для перевозчиков V1.4: раздел 8, лицензия, перепродажа"
      },
      {
        "url": "https://www.teleroute.com/en-en/terms-of-use/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Условия сайта (не биржи): запрет копирования и перепродажи информации с сайта без согласия"
      },
      {
        "url": "https://www.businesswire.com/news/home/20200526005339/en",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Пресс-релиз 2020 об API Teleroute: открыть не удалось (403), пересказ из поисковой выдачи"
      },
      {
        "url": "https://logisticsbusiness.com/it-in-logistics/telematics-tms/alpegas-teleroute-launches-api-interface-and-new-mobile-application/",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "запуск API"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "T-Interface публикует грузы из TMS экспедитора, о поиске для перевозчика публичных данных нет, процесс выдачи доступа не описан.",
    "note": "Противоречие: A1 прочитал Alpega GTC для перевозчиков V1.4 (запрета роботов нет, перепродажа данных запрещена: terms.automatedAccess = silent), A3 условия не читал (unknown). Принято чтение A1. Объём предложений 350 000 в сутки (carriers/find-freight) против 200 000 (FAQ) на сайте самого Teleroute."
  },
  {
    "id": "123cargo",
    "serviceId": "123cargo",
    "name": "123cargo (Alpega)",
    "group": "Alpega Group; оператор Dacodasoft SRL (Румыния)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "no",
      "modules": [
        "POST/PUT/DELETE/GET /loads (свои грузы)",
        "POST/PUT/DELETE/GET /trucks (свои транспортные средства)",
        "POST /places (поиск места, как при публикации)"
      ],
      "docsUrl": "https://bursatransport-news.s3.eu-west-1.amazonaws.com/123cargo+TMS+API+specifications.pdf (ссылка со страницы https://www.123cargo.eu/en/info/default/quickPosting)",
      "version": "0.82, 17.12.2024 (титульный лист и журнал изменений; предыдущие 0.81 12.12.2023, 0.79 14.09.2022)",
      "evidence": "П",
      "note": "Документ открыт публично и прочитан целиком (19 страниц). GET /loads и GET /trucks возвращают 'own loads' и 'own trucks'. Метода поиска чужих грузов в API нет. Назначение: 'posting, updating and deleting loads and trucks'. Это подтверждает: API 123cargo не годится для чтения биржи."
    },
    "access": {
      "who": "Клиент с действующей подпиской: страница цен 123cargo: подписки 'all-in type; debt mediation, extra-users, connection with 123cargo through API service'.",
      "process": "Регистрация компании, первая оплата банковским переводом, активация 'between two hours to maximum 5 working days'; Администрация может отказать (Regulation). Порядок получения API-доступа не описан [—].",
      "fee": "API включён в подписку (цитата выше). Цены подписки: см. data.price.",
      "minRequirements": "Eligibility conditions для доступа к биржам Alpega; конкретика не раскрыта [—].",
      "sandbox": "Да: тестовая среда https://test.123cargo.eu/api (для румынских клиентов https://test.bursatransport.com/api).",
      "evidence": "П",
      "note": "Rules: 'The access in Application is subject to eligibility conditions'."
    },
    "tech": {
      "auth": "HTTP Basic; код из SMS для двухэтапной проверки (ответ 409, cookie Bursa-2step-authentication).",
      "rateLimits": "Явные лимиты запросов не указаны [—]; GET отдаёт максимум 50 записей на запрос (limit, offset).",
      "format": "REST, JSON, даты DD-MM-YYYY.",
      "vanFilter": "В справочнике siteTruckType есть значение '21 Van' и '22 Van and trailer'; поля груза: weight в кг, length в м, requiredTruck[]. Это поля для публикации; фильтров поиска нет.",
      "regions": "[—] не указано; разделение базовых URL: Румыния и остальные страны.",
      "evidence": "П",
      "note": "API работает над данными самой компании."
    },
    "terms": {
      "automatedAccess": "forbidden",
      "clause": "Regulation 123cargo (Regulations), раздел о правилах использования страниц; также пункт о конкуренции и обмене данными с другими платформами Alpega",
      "quote": "\"The consultation of Application pages is manual. The crawler type of software is prohibited. Moreover, it is forbidden to check company profiles for any purpose other than that of establishing a contractual relationship of freight transport with the checked companies.\" | \"The company member uses the Application only for own interest, namely strictly in favor of the road freight transport carried out or requested by the company; therefore, it cannot initiate or accept transport transactions initiated in Application in the name of a third party\" | \"The Application respects the status of professional competition between the community members and does not make available business intelligence tools to make a supervision of own competitors by automatic processing of data.\"",
      "termsUrl": "https://www.123cargo.eu/en/site/rules",
      "termsDate": "[—] страница Regulation даты вступления в силу не содержит; номера пунктов в тексте страницы не сохранились при извлечении. Также действуют Alpega GTC для перевозчиков V1.4 (пункт 8 и перепродажа данных).",
      "aiProcessing": "Раздел о данных: Provider вправе обрабатывать данные клиента 'for machine learning purposes' на анонимной агрегированной основе. Запрета на ИИ-обработку выдачи клиентом не найдено [—], но краулер запрещён.",
      "resale": "Через Alpega GTC п. 8 (v): 'resell or commercialise any data available through the Services'. В Regulation: подписка только для собственных интересов компании.",
      "evidence": "П"
    },
    "data": {
      "freshness": "Объявления удаляются по истечении срока автоматически; ограничения 'over-posting' (Regulation). Задержка выдачи не указана [—].",
      "vanOffers": "[—] числа нет. Тип ТС Van существует в справочнике.",
      "ratesVisible": "[—] не проверялось; общие условия Alpega требуют не указывать цену в открытой бирже.",
      "price": "Подтверждено первоисточником (https://www.123cargo.eu/en/info/article/price-increase-of-123cargo-subscription.html, прочитано 2026-12-23): с 1 апреля 2026 подписки: 1 месяц 105 EUR (было 70), 3 месяца 270 EUR (было 180), 6 месяцев 450 EUR (было 300), 12 месяцев 720 EUR (было 480). Нетто или брутто на странице не указано [—]. Подписка 'offer access to all Alpega Freight Exchanges posted loads: Teleroute, Wtransnet and 123cargo/BursaTransport' при условиях допуска.",
      "evidence": "П",
      "note": "Дата на странице FAQ противоречива (метаданные), поэтому цифры брались только со страницы объявления о повышении."
    },
    "precedents": {
      "note": "Публичный список интеграторов не найден [—] (искал на страницах quickPosting, FAQ, news). Документ API публично открыт, но он про публикацию. Подключение мультибиржевых агрегаторов не раскрыто [—].",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.123cargo.eu/en/site/rules",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Regulation: краулеры запрещены, обмен данными с Teleroute и Wtransnet, подписка для собственных нужд"
      },
      {
        "url": "https://www.123cargo.eu/en/info/article/price-increase-of-123cargo-subscription.html",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Цены с 1.04.2026: 105/270/450/720 EUR; API входит в подписку"
      },
      {
        "url": "https://www.123cargo.eu/en/info/default/quickPosting",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Страница API integration со ссылкой на спецификацию"
      },
      {
        "url": "https://bursatransport-news.s3.eu-west-1.amazonaws.com/123cargo+TMS+API+specifications.pdf",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Спецификация TMS API v0.82: только свои грузы и транспорт"
      }
    ],
    "suitability": 0,
    "suitabilityWhy": "Спецификация API 0.82 читает только свои грузы и машины (поиска чужих нет), а Regulation прямо запрещает краулеры.",
    "note": "Регламент 123cargo запрещает краулеры, а Alpega GTC V1.4 о роботах молчат: применяются оба документа. Один аккаунт Alpega даёт доступ к трём биржам. Дата на странице FAQ противоречива, цифры взяты только со страницы объявления о повышении цены."
  },
  {
    "id": "wtransnet",
    "serviceId": "wtransnet",
    "name": "Wtransnet (Alpega)",
    "group": "Alpega Group (испанская биржа; по индексу условий Alpega к Wtransnet применяется испанское право)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "[—] публичных модулей API не найдено; Wtransnet Corporate (Cargo Plus, Doc&Data, Supplier Approval, Tracking Cargo) заявлен как 'connect with ERP and TMS' (по поисковой выдаче, В)"
      ],
      "docsUrl": "[—] где искал: wtransnet.com (en-en, products-transport-loads, тарифы), поиск 'Wtransnet API integración TMS', alpegagroup.com",
      "version": "[—]",
      "evidence": "—",
      "note": "Публичной документации API не найдено; 'не найдено' не равно 'не существует'. Единый аккаунт Alpega даёт доступ к Wtransnet из Teleroute и 123cargo, и наоборот."
    },
    "access": {
      "who": "[—] для API. Для биржи: 'registered businesses based in Europe: carriers, freight forwarders, shippers, and other logistics companies... not open to private individuals' (страница products-transport-loads).",
      "process": "[—] для API; для биржи по Alpega GTC: Purchase Order и Approval, право отказать.",
      "fee": "[—]",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "—",
      "note": "Alpega Carrier GTC V1.4 применимы к Wtransnet (испанское право)."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "[—]",
      "regions": "Испания, Португалия и международные направления (страница Wtransnet).",
      "evidence": "—",
      "note": "Технических данных об API нет."
    },
    "terms": {
      "automatedAccess": "silent",
      "clause": "Alpega General Terms and Conditions for Carriers V1.4, раздел 8 (v); для Wtransnet прямой автономный документ с запретом ботов не найден [—]",
      "quote": "\"(v) resell or commercialise any data available through the Services\" (Alpega GTC for Carriers, раздел 8 'Customer's undertakings'). Прямого запрета роботов и парсинга в прочитанном тексте GTC нет; такой запрет есть у 123cargo (\"The crawler type of software is prohibited\") и у Alpega на уровне сайта: \"You may not modify, copy, store, reproduce, retransmit, disseminate, rent, licence, distribute, sell, publish, broadcast, transfer, or circulate any information, service, product or software as obtained from the Website without the express written consent of Alpega.\" (https://www.wtransnet.com/en-en/terms-of-use/)",
      "termsUrl": "https://www.alpegagroup.com/en-en/Media/Files/terms-conditions/alpega-carrier-terms-and-conditions-2024/ ; https://www.wtransnet.com/en-en/terms-of-use/",
      "termsDate": "'Alpega Carriers tc GB 2024 - V1.4' (дата вступления в силу не найдена [—]); условия сайта Wtransnet без даты",
      "aiProcessing": "[—] специальных положений об ИИ-обработке данных клиентом не найдено (GTC V1.4 и условия сайта).",
      "resale": "GTC 8 (v): запрет перепродажи и коммерциализации данных; условия сайта: запрет копировать, распространять и продавать информацию без письменного согласия Alpega.",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—] числа для фургонов нет. Прежняя акция: 'excluding customers using only vans' (скидка 25% до 30.04.2025, по поисковой выдаче, В), то есть клиенты только на фургонах рассматриваются как отдельная категория.",
      "ratesVisible": "[—] напрямую не проверено; общие условия Alpega требуют не указывать цену в открытой бирже, страница Wtransnet: 'agree the price and departure date with them directly'.",
      "price": "Цена не опубликована [—] (в поиске по названию тарифов найдена страница https://wtransnet.com/it/borsa-carichi-tariffe, цифр извлечь не удалось). Через подписку 123cargo с 1.04.2026 (105/270/450/720 EUR) 'offer access to all Alpega Freight Exchanges', то есть Wtransnet входит в тот же доступ (по формулировке страницы 123cargo).",
      "evidence": "П",
      "note": "Заявленные охваты Alpega: 350 000 предложений в сутки по трём биржам; 85 000+ перевозчиков (разные страницы дают разные цифры)."
    },
    "precedents": {
      "note": "[—] публичных интеграторов Wtransnet не найдено; QTMS Wtransnet не называет; Spedity упоминает Wtransnet только в оговорке о товарных знаках в блоге (вместе с Cargopedia), а в списках подключаемых бирж его нет.",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.wtransnet.com/en-en/terms-of-use/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Условия сайта Wtransnet: запрет копирования и перепродажи информации с сайта"
      },
      {
        "url": "https://wtransnet.com/en/products-transport-loads",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Описание сервиса, доступ к Teleroute и 123cargo, цена обсуждается напрямую"
      },
      {
        "url": "https://www.alpegagroup.com/en-en/Media/Files/terms-conditions/alpega-carrier-terms-and-conditions-2024/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "GTC перевозчиков V1.4"
      },
      {
        "url": "https://www.123cargo.eu/en/info/article/price-increase-of-123cargo-subscription.html",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Подписка 123cargo даёт доступ к грузам Wtransnet"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Публичной документации API не найдено, условия об автоматизации молчат (GTC V1.4), данных для оценки выше нет.",
    "note": "Расхождений между исследователями нет. Условия Wtransnet читались только через общий документ Alpega GTC V1.4 и условия сайта; запрет краулеров есть у 123cargo той же группы, у Wtransnet отдельного не найдено."
  },
  {
    "id": "transporeon",
    "serviceId": "transporeon",
    "name": "Transporeon",
    "group": "Биржа / платформа тендеров (Trimble Transporeon, DE)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "unknown",
      "modules": [
        "Offer Placement and Transport Acceptance Interface (импорт spot-предложений и контрактных перевозок, возврат цены или accept/decline)",
        "Assigned Transport Interface",
        "Tracking and Visibility",
        "Event Management",
        "Booked Time Slots",
        "Loading Commission Printout",
        "Attachment Upload",
        "Surcharge",
        "Transport Data Editing",
        "Settlements"
      ],
      "docsUrl": "https://www.transporeon.com/en/platform/carrier/carrier-interfaces",
      "version": "публичной версии спецификации нет; страница 2026 (© 2026 Transporeon GmbH)",
      "evidence": "П",
      "note": "Интерфейсы описаны как «Integration Solutions for Carriers» для перевозчиков со своей in-house системой; это обмен по уже назначенным/предложенным именно этому перевозчику заказам и spot-запросам его сети, а не открытый поиск по всей бирже. Публичной технической документации (endpoint-ы, схемы) страница не даёт. Страница Open Spot отдельного API не упоминает. [—] Отдельного API поиска по Open Spot не нашёл: искал carrier-interfaces, business-model/carrier, KB Freight Marketplace, поиск «Open Spot API». Premier Carrier Program (Autonomous Procurement) требует API-интеграции перевозчика (accept offers / counter-bid), но это продукт со стороны шипперов в США (список участников: Knight-Swift, Loadsmart, Uber Freight и др.), не поиск грузов."
    },
    "access": {
      "who": "Перевозчик/LSP со своей TMS; ISV (разработчик ПО) через Transporeon Integrated App Program (формы «Connect my software» и «Streamline my operations»)",
      "process": "Формы на сайте (контактная форма сервис-деска для вопросов об интеграции). Для ISV обещаны тестовая среда и kick-start guide и «документированный API framework» без публикации самой документации. Сроки и договор не опубликованы.",
      "fee": "Плата за интерфейсы на страницах не указана. Подписка Freight Marketplace: Free 0 €/мес (до 10 ставок в неделю); Pro 99 €/мес или 999 €/год (безлимит ставок, контакты и чат, цены рынка в реальном времени).",
      "minRequirements": "Не опубликованы. Для полного доступа перевозчик должен пройти верификацию (KB Freight Marketplace, обновлено 26.06.2025).",
      "sandbox": "Есть тестовая система (окно «Daily from 12pm - 1pm CET», нет мониторинга после 18:00 CET; сертификат тестовой среды действителен до 21.02.2027) и тестовая среда для ISV по программе Integrated App Program.",
      "evidence": "П",
      "note": "На странице Integrated App Program стоит плашка о объявленной Trimble продаже транспортного сегмента (Trimble press release с датой 2026-12-15 в URL): статус программы может измениться; в самой странице как именно, не сказано."
    },
    "tech": {
      "auth": "[—] не опубликовано",
      "rateLimits": "[—] не опубликовано",
      "format": "[—] страница говорит «standardized» файлы и обмен в реальном времени; протоколы (REST/EDI) не названы",
      "vanFilter": "[—] Фильтра «van до 3,5 t» не нашёл. KB: «Currently, the platform supports FTL road and intermodal transport» (обновлено 26.06.2025), то есть биржа ориентирована на FTL, фургоны отдельно не упомянуты.",
      "regions": "[—] Список стран для Open Spot не нашёл на прочитанных страницах (в поиске всплыло упоминание запуска spot с 1 апреля 2025 [В])",
      "evidence": "П",
      "note": "Техническая часть закрыта для неподписанных: нужен контакт с Transporeon."
    },
    "terms": {
      "automatedAccess": "forbidden",
      "clause": "Platform Usage Guidelines v1.0 от 18.03.2021, п. 6 (автоматизация), п. 10 (системное считывание данных), п. 3 (конкурирующий продукт / бенчмарк)",
      "quote": "You shall not automate tasks (e.g. by scripts) or use bots for platform usage (login.transporeon.com). Automated activities shall only be processed via interfaces for data exchange provided by Transporeon. ... It is prohibited to systematically read out / retrieve data from the platform or to pass on or process the software or data received through the platform to unauthorised third parties. ... access the platform in order to build a competitive product or service or to use for benchmark purposes without prior confirmation of Transporeon.",
      "termsUrl": "https://www.transporeon.com/website/Legal/pug/210318_Platform%20Usage%20Guidelines_V1.0_en.pdf",
      "termsDate": "2021-03-18 (v1.0; может быть заменена более новой версией, актуальную не нашёл)",
      "aiProcessing": "[—] ИИ в прочитанном документе не упомянут. Относящееся: п. 10 запрещает использовать данные платформы для разработки собственного продукта (кроме данных, предоставленных исключительно вашей компании).",
      "resale": "Запрещена передача данных неуполномоченным третьим лицам и использование для собственного продукта (п. 10, цитата выше). Агрегатор, показывающий чужие spot-грузы, под этот запрет попадает.",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—] не опубликовано",
      "vanOffers": "[—] число предложений для фургонов не нашёл; платформа заявлена как FTL",
      "ratesVisible": "«Real-time market prices»: не включено в Free, включено в Pro (первоисточник: страница business-model/carrier). Видны ли ставки конкретного груза в выдаче, не сказано.",
      "price": "Free 0 €/мес; Pro 99 €/мес или 999 €/год (экономия «two months free and save €189 per year»). На странице FAQ называется «Basic Plan» там, где в таблице «Pro Plan»: непоследовательность на странице.",
      "evidence": "П",
      "note": "Страница условий Freight Marketplace, на которую ссылался бриф, мне не открылась: GTC V14.0 по URL из поиска отдаёт 404 (проверено curl). Прочитан только Platform Usage Guidelines 2021."
    },
    "precedents": {
      "note": "Список партнёров Integrated App Program публично не приведён; в отзывах названы Qargo, Tyldesley Distribution Services, Jacobs Transport, Mandata Group (это перевозчики/ISV-клиенты, полнота списка не подтверждена). В Premier Carrier Program названы Aifleet, Allen Lund, BBI Logistics, Knight-Swift, Loadsmart, magnum, Surge, Uber Freight, Transfix. Агрегаторов, получавших доступ к Open Spot для показа третьим лицам, не нашёл.",
      "evidence": "П"
    },
    "sources": [
      {
        "url": "https://www.transporeon.com/en/platform/carrier/carrier-interfaces",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "10 интерфейсов для перевозчиков, включая Offer Placement/Transport Acceptance; без документации и цен"
      },
      {
        "url": "https://www.transporeon.com/en/platform/freight-marketplace/carrier-lsp/business-model/carrier",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Free 0 € (10 ставок/нед), Pro 99 €/мес или 999 €/год; real-time market prices только в Pro"
      },
      {
        "url": "https://www.transporeon.com/en/platform/carrier/transporeon-integrated-app-program",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Программа для ISV и перевозчиков, формы, тестовая среда; документации нет; плашка о продаже сегмента Trimble"
      },
      {
        "url": "https://www.transporeon.com/en/support/integration-system-requirements",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Тестовая система, окно работы, срок сертификата тестовой среды"
      },
      {
        "url": "https://www.transporeon.com/en_US/platform/freight-sourcing-hub/shipper/autonomous-procurement/premier-carrier-program",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Premier Carrier Program: API-интеграция перевозчика, список участников, плата не указана"
      },
      {
        "url": "https://transporeon-hcskb.atlassian.net/wiki/spaces/KBFC/pages/281083950/Freight+Marketplace",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "FTL road и intermodal, лимит 10 ставок, верификация; обновлено 26.06.2025"
      },
      {
        "url": "https://www.transporeon.com/website/Legal/pug/210318_Platform%20Usage%20Guidelines_V1.0_en.pdf",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Запрет ботов/скриптов вне интерфейсов Transporeon, запрет системного считывания и передачи данных третьим лицам"
      },
      {
        "url": "https://transporeon.com/website/Legal/gtc/2024/EN_Transporeon_Platform_User_Agreement_GTC_V14.0.pdf",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "URL из поиска; при открытии curl вернул 404, текст не прочитан"
      }
    ],
    "suitability": 0,
    "suitabilityWhy": "Carrier Interfaces работают по назначенным перевозчику заказам, открытого поиска по бирже в документах нет, а Platform Usage Guidelines п. 6 запрещают ботов без оговорки о согласии (п. 10 запрещает систематическое считывание).",
    "note": "Классификация условий (ревью 2026-12-23): прежде стояло consent, потому что п. 6 направляет автоматизацию в интерфейсы Transporeon. Запрет ботов в п. 6 и систематического считывания в п. 10 сформулирован без пути через согласие, а интерфейсы описаны в api/access, поэтому forbidden; оценка 1 → 0 по правилу шапки (запрет и нет поиска). Расхождения внутри страницы: в таблице «Pro Plan», в FAQ «Basic Plan». Platform Usage Guidelines v1.0 датированы 2021-03-18, более новая редакция не найдена. GTC V14.0 по ссылке из поиска дали 404 (A2, curl), прочитаны только Platform Usage Guidelines 2021: актуальные условия платформы не установлены."
  },
  {
    "id": "cargopedia",
    "serviceId": "cargopedia",
    "name": "Cargopedia",
    "group": "Биржа (Cargopedia SRL, Румыния)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "yes",
      "modules": [
        "loads/publish (добавление/правка груза)",
        "loads/delete",
        "loads/up",
        "loads/list (свои грузы)",
        "loads/search (поиск активных грузов под машину, только по одобрению)",
        "trucks/publish, trucks/delete, trucks/up, trucks/list",
        "users/list"
      ],
      "docsUrl": "https://www.cargopedia.net/downloads/cargopedia-api.pdf",
      "version": "v1.20261130, ноябрь 2026 (прочитан целиком: 22 страницы). Бриф называл v1.20231105: это устаревшая версия, актуальная новее и содержит поиск грузов.",
      "evidence": "П",
      "note": "Поиск грузов добавлен именно в v1.20261130 («Version v1.20261130 adds load search»). Раньше API был только на публикацию. Страница /api озаглавлена «Enterprise clients», приглашает TMS/ERP-разработчиков; про поиск там не сказано, он описан только в PDF."
    },
    "access": {
      "who": "Любой аккаунт Cargopedia получает API-ключ (Settings → Company settings → API access data) и может пользоваться API в sandbox. Поиск грузов: «available only to the accounts we approve, usually integration partners».",
      "process": "Ключ и user_id берутся в кабинете. Для снятия sandbox и для поиска нужно написать на api@cargopedia.net, «telling us how you will use the results». Сроки и договор не указаны.",
      "fee": "Отдельная плата за API в документе и на /plans не указана. Тарифы сайта: Free 0; Standard 60 € за 6 мес или 90 € за 12; Premium 75 € / 115 €. API на странице тарифов не упомянут ни в одном плане.",
      "minRequirements": "Не указаны; решение за Cargopedia по описанию сценария использования.",
      "sandbox": "Да: по умолчанию объявления через API видны только владельцу (sandbox), снимается письмом. Поиск без одобрения возвращает ошибку search_not_allowed.",
      "evidence": "П",
      "note": "Это прямой путь получить официальный доступ к поиску грузов, но он выдаётся «accounts we approve»; решение и критерии не публичны."
    },
    "tech": {
      "auth": "API-ключ в заголовке X-Api-Key (рекомендуется) или параметр key, плюс user_id",
      "rateLimits": "Более 10 запросов в секунду с одного ключа или IP ставятся в очередь (ожидание до ~10 с); при полной очереди HTTP 429 и Retry-After. Изменение лимитов: уведомление по e-mail не менее чем за 30 дней. Поиск: максимум 1000 результатов на запрос, до 100 на страницу.",
      "format": "GET/POST (form или JSON), ответ JSON; ошибки со стабильным кодом code",
      "vanFilter": "Фильтры loads/search: truck_type, weight (т, грузоподъёмность машины), length/width/height, volume, reefer, ADR, lift, walking_floor; допуск 10% (strict_matching=1 отключает). Список TRUCK TYPE: tilt/tent, box, cartransporter, flatbed, openbody, tipper, tractorunit, container, animaltransporter, crane, tank, liquidfoodtank. Типа «van/bus» нет: фургон 3,5 т придётся задавать как weight<=3,5 с box/tilt/openbody.",
      "regions": "Поиск по населённому пункту (радиус около 30 км), региону или стране; с from и to находит и грузы по пути. Единая БД для доменов .net, .ro, .de, .pl и др.",
      "evidence": "П",
      "note": "Контактов в результатах поиска нет: «The results contain no contact data»; пользователю предлагается открыть объявление на Cargopedia по url, где контакты видят пользователи Cargopedia."
    },
    "terms": {
      "automatedAccess": "forbidden",
      "clause": "Terms and Conditions, раздел 5.3 USER OBLIGATIONS (запреты), раздел 6.1 CARGOPEDIA RIGHTS (выбор клиентов, ограничение копирования объявлений и лимит просмотров), раздел 11 COPYRIGHT AND TRADEMARK POLICIES. Номера внутри списков страницей не показаны, цитирую по разделу.",
      "quote": "[5.3] «Accessing Cargopedia using bots, scripts or programs created for the purpose of extracting information, automatically or semi-automatically;» и «Sequential access to companies or ads (in the order of hundreds or thousands) is strictly prohibited and may result in account suspension, with or without prior notice.» [6.1] «Select its clients. To this end, CA may refuse or block access to the system for third parties it deems inappropriate for the purpose of the site (e.g. competing companies) or which CA considers to be undermining ... the proper functioning of the site (example: copying load adverts to other competing platforms);» «Specifically, for every 50 different loads accessed in a calendar month, at least one load advert must be published; otherwise, further viewing of other load adverts will be restricted.» [11] «You may not copy, reproduce, create derivative works from, distribute, sell or offer for sale, license, rent or lease any Cargopedia content without the express written consent of Cargopedia.»",
      "termsUrl": "https://www.cargopedia.net/terms",
      "termsDate": "«Last updated: 22 October 2026» (читалось 2026-12-23)",
      "aiProcessing": "[—] ИИ и машинное обучение в условиях не упомянуты (поиск по тексту: AI, artificial, machine). Применим общий запрет раздела 11 на производные произведения без письменного согласия.",
      "resale": "Раздел 11: копирование, распространение, продажа, лицензирование контента Cargopedia запрещены без письменного согласия. В п. 6.1: компаний, копирующих объявления на конкурирующие платформы, Cargopedia может блокировать. Показ грузов Cargopedia в агрегаторе по разделу 11 требует письменного согласия; официальный путь к данным это одобрение loads/search (см. access), а не боты, которые п. 5.3 запрещает без оговорок.",
      "evidence": "П"
    },
    "data": {
      "freshness": "Объявление действует 7 дней по умолчанию (максимум 1 месяц от valid_from). В результатах поиска есть created_at и upped_at (время создания и последнего «подъёма»). Сортировка: выделенные объявления, затем ближайшие, затем свежие.",
      "vanOffers": "[—] число предложений для фургонов не нашёл (в API нет счётчиков по типам; нужен тестовый запрос после одобрения)",
      "ratesVisible": "Да в API: в ответе loads/search поля price, price_unit, VAT (null, если цены нет). Видит ли ставки в веб-выдаче бесплатный тариф, не установлено: страница /plans про ставки молчит.",
      "price": "Сайт: Free 0; Standard 60 €/6 мес или 90 €/12 мес; Premium 75 €/6 мес или 115 €/12 мес (/plans, читано 2026-12-23). Цена доступа к API: [—] не указана.",
      "evidence": "П",
      "note": "Контакты рекламодателей через API не отдаются: пользователь агрегатора всё равно должен перейти на Cargopedia, а контакты на сайте зависят от тарифа и валидации компании (страница /plans противоречит себе: в одном месте Free видит контакты, в другом нет). [A3, П главная] Заявлено: 25 сайтов-стран, «Over 25,000 active members» и «Over 161,000 registered»."
    },
    "precedents": {
      "note": "[—] Список интеграционных партнёров не опубликован (страница /api приглашает TMS/ERP-вендоров; PDF говорит «usually integration partners»). Имён не нашёл.",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.cargopedia.net/downloads/cargopedia-api.pdf",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Полная документация v1.20261130: все endpoint-ы, лимиты, fair use, поиск по одобрению, фильтры, поля ответа"
      },
      {
        "url": "https://www.cargopedia.net/api",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Страница API для Enterprise clients; цена и лимиты не указаны"
      },
      {
        "url": "https://www.cargopedia.net/plans",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Тарифы Free/Standard/Premium; API ни в одном плане не указан"
      },
      {
        "url": "https://www.cargopedia.net/terms",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Terms: пп. 5.3, 6.1, 11; Last updated 22 October 2026"
      },
      {
        "url": "https://www.cargopedia.net",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "описание, цифры"
      }
    ],
    "suitability": 2,
    "suitabilityWhy": "API v1.20261130 содержит loads/search с фильтром по типу кузова и весу, но метод открывается только аккаунтам, которых одобряет Cargopedia (письмо api@cargopedia.net); боты и скрипты условия п. 5.3 запрещают без оговорок.",
    "note": "Классификация условий (ревью 2026-12-23): прежде стояло consent. Раздел 5.3 запрещает доступ ботами и скриптами без оговорки о согласии, поэтому forbidden; одобрение поиска по API относится к access, а не к условиям. Оценка 2 не меняется: по правилу шапки 0 ставится только при запрете без метода поиска. Противоречия. (1) Прежний отчёт docs/integration-alternatives.md и прежняя строка services.js опирались на документ API от 2023-11-05 (только публикация и удаление грузов). A2 прочитал первоисточник v1.20261130 (ноябрь 2026, 22 страницы): в нём добавлен loads/search, доступный только одобренным аккаунтам. Принята новая версия. (2) A3 ставил carrierSearch: no, видел только страницу /api (она про поиск молчит) и не нашёл условий (URL /terms-and-conditions дал 404); A2 прочитал https://www.cargopedia.net/terms (Last updated 22 October 2026). Принято чтение A2. (3) Страница /plans противоречит себе: в одном месте Free видит контакты, в другом нет. Порядок «доступ к поиску выдаётся по описанию сценария» не гарантирует одобрения: критерии не публичны."
  },
  {
    "id": "uber-freight",
    "serviceId": "uber-freight",
    "name": "Uber Freight (Европа)",
    "group": "Брокер / маркетплейс (Uber Freight; европейский брокер продан sennder)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "В США по вторичным источникам: поиск и ставки по spot (OAuth 2.0 client credentials, scope freight.loads), Carrier Bidding API; shipper-коннектор Microsoft: Generate quote / Tender / Cancel tender"
      ],
      "docsUrl": "https://developer.uberfreight.com",
      "version": "[—] документацию портала прочитать не удалось",
      "evidence": "В",
      "note": "developer.uberfreight.com — одностраничное JavaScript-приложение: curl вернул пустой каркас (2149 байт без текста), WebFetch тоже пустую страницу; текст портала не прочитан. Страница carrier Exchange: Spot (https://www.uberfreight.com/en-US/carrier-services/freight-bidding-exchange) в меню содержит «Integrations and APIs», а ответы FAQ на странице не читаются. Коннектор Microsoft Learn (обновлён 25.04.2025) относится к shipper-сценарию (quote, tender, cancel), а не к поиску грузов перевозчиком."
    },
    "access": {
      "who": "По Microsoft Learn (shipper-коннектор): разработчик регистрирует приложение на developer.uber.com, затем пишет на freight-api@uber.com и freight-sales-engineering@uber.com с просьбой выдать scope freight.loads; «Uber will grant access and respond to your email within 1 business day». Для перевозчика в Европе: [—] не найдено.",
      "process": "Как выше, это процесс для shipper-API (по [В] Microsoft Learn, не по первоисточнику Uber).",
      "fee": "[—] не найдено",
      "minRequirements": "[—] не найдено",
      "sandbox": "Есть: в коннекторе выбирается Sandbox или Production (Microsoft Learn).",
      "evidence": "В",
      "note": "Критичный факт по Европе: Uber продал европейский брокерский бизнес (Нидерланды, Германия, Франция, около 150 сотрудников) компании sennder 16.09.2020 (FreightWaves, прочитано). Сейчас в Европе у Uber Freight 4PL от Transplace; FreightWaves 23.09.2026: центр в Кракове откроется в 2027, про carrier spot marketplace в Европе статья не говорит."
    },
    "tech": {
      "auth": "OAuth 2.0 client credentials (по Microsoft Learn для shipper-API); для перевозчика: [—]",
      "rateLimits": "Коннектор Microsoft: 100 вызовов на подключение в 60 секунд (это лимит коннектора, не обязательно API Uber)",
      "format": "[—] не прочитано (в коннекторе: JSON, суммы в минимальных единицах валюты)",
      "vanFilter": "[—] не найдено",
      "regions": "[—] Для Европы поддержка spot-поиска не подтверждена ни одним первоисточником. Страница Europe FAQ (2019) говорит, что стартуют с Нидерландов.",
      "evidence": "В"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "Общие условия Uber (General Terms of Use), разделы 3, 6, 10; Freight-специфичные условия не найдены",
      "quote": "[3] запрещено «cause or launch any programs or scripts, or Agents» ... «including by exceeding rate limits that Uber allows»; [6] запрещено использовать Services или контент для «developing software, including training machine-learning or AI systems, without Uber's prior written permission»; [10] агент обязан «identify itself as an Agent», «Agents must not solve CAPTCHAs». Цитаты получены через WebFetch (суммаризатор), страница обрезана на 4238 символов; дословность по оригиналу не перепроверена.",
      "termsUrl": "https://www.uber.com/legal/en/document/?name=general-terms-of-use&country=united-states&lang=en",
      "termsDate": "Last modified 11/4/2026 (США, общие условия Uber)",
      "aiProcessing": "Раздел 6: обучение ML/ИИ на контенте Services без письменного разрешения запрещено (общие условия Uber, не Freight)",
      "resale": "[—] в прочитанной части не найдено; Freight API условия не прочитаны",
      "evidence": "В"
    },
    "data": {
      "freshness": "[—] не найдено",
      "vanOffers": "[—] нет данных; Uber Freight в Европе по найденным источникам — 4PL для крупных шипперов, не открытая биржа фургонов",
      "ratesVisible": "В США Exchange: Spot даёт «upfront pricing» (страница carrier). Для Европы: [—]",
      "price": "Для перевозчиков в США: «free» не подтверждено; европейская FAQ 2019: «no cost to shippers and carriers», Uber удерживает разницу между ценой покупки и продажи. Это старая страница.",
      "evidence": "В",
      "note": "Вывод по Европе: публичных данных о spot-поиске по API для европейских перевозчиков не найдено; бизнес перевозок брокера продан в 2020."
    },
    "precedents": {
      "note": "Microsoft Dynamics 365 Intelligent Order Management использует Uber Freight Provider (shipper-сторона). Для перевозчиков или агрегаторов: [—].",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://developer.uberfreight.com",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Открыт, текст не получен: JS-оболочка без текста, содержимое не прочитано (метка В, а не П: первоисточник не прочитан)"
      },
      {
        "url": "https://www.uberfreight.com/en-US/carrier-services/freight-bidding-exchange",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Exchange: Spot/Contract для перевозчиков; вопросы FAQ без читаемых ответов; ссылка Integrations and APIs"
      },
      {
        "url": "https://learn.microsoft.com/en-us/connectors/uberfreight/",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Процесс получения scope freight.loads, 1 рабочий день, sandbox, лимит коннектора; операции quote/tender"
      },
      {
        "url": "https://www.freightwaves.com/news/sennder-acquires-uber-freight-europe",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "16.09.2020: продажа Uber Freight Europe компании sennder"
      },
      {
        "url": "https://www.freightwaves.com/news/uber-freight-makes-significant-multi-year-bet-on-europe-with-krakow-hub",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "23.09.2026: европейский 4PL, центр в Кракове в 2027"
      },
      {
        "url": "https://www.uberfreight.com/blog/europe-faq",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Страница 2019: старт в Нидерландах, комиссия как разница цены"
      },
      {
        "url": "https://www.uberfreight.com/en-US/blog/uber-freight-expands-poland",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "24.10.2019: анонс запуска в Польше; про API не говорится"
      },
      {
        "url": "https://www.uber.com/legal/en/document/?name=general-terms-of-use&country=united-states&lang=en",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Общие условия Uber, 11/4/2026: разделы 3, 6, 10 (через суммаризатор)"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Для Европы нет подтверждённых данных об API поиска грузов, европейский брокерский бизнес продан sennder в 2020, а условия Freight не найдены.",
    "note": "Общие условия Uber (США) читались через суммаризатор, условия Freight не найдены, поэтому terms.automatedAccess = unknown с доказательством [В]. Строка services.js прежде ставила forbidden по этим общим условиям; с ревью 2026-12-23 там тоже unknown, чтобы статус опирался на прочитанные условия самой площадки. Страница Uber Freight Europe на сайте и данные FreightWaves о продаже европейского брокерского бизнеса sennder (2020) совместить не удалось. Источник A2 называл id uberfreight, принято uber-freight как в services.js."
  },
  {
    "id": "sennder",
    "serviceId": null,
    "name": "sennder (orcas)",
    "group": "Цифровой брокер (sennder Technologies GmbH, Берлин)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "no",
      "modules": [
        "[—] публичного API для перевозчиков не найдено; у перевозчиков есть портал orcas и приложение sennder (поиск, ставки, бронирование)"
      ],
      "docsUrl": "[—] нет",
      "version": "[—]",
      "evidence": "В",
      "note": "Cargoson (сторонний интегратор) пишет про sennder Benelux B.V.: «doesn't provide a booking API», «doesn't provide a native rate API», «doesn't provide tracking events via API» [В]. Каталог apis.io называет интеграции sennder «partner-gated» [В, страницу не открывал]. На странице sennder.com/carriers про API/EDI не сказано. Не найдено не равно не существует."
    },
    "access": {
      "who": "Перевозчик регистрируется в orcas; проходит «Vetting»",
      "process": "Регистрация и проверка по условиям orcas (разделы 3 Registration и 4 Vetting в оглавлении). Для API-доступа процесс [—] не найден.",
      "fee": "Доступ к бирже: «free freight exchange» (страница carriers). Комиссии и абонентской платы не нашёл.",
      "minRequirements": "[—] не опубликованы",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "sennder работает «across Europe», «20+ markets» (страница carriers); список стран не приведён."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "[—] На странице carriers про фургоны не сказано: только trucks и trailers.",
      "regions": "[—] список стран для перевозчика не найден; страница terms-conditions выпущена sennder Benelux B.V.",
      "evidence": "П"
    },
    "terms": {
      "automatedAccess": "forbidden",
      "clause": "Orcas Terms: п. 13.1(a) (Prohibited activities); п. 12.2 (Portal Content); п. 10. Carrier terms Version I/2026 (sennder Benelux B.V.): п. 3.5, п. 23, п. 3.2 (автоматизированного доступа не касаются).",
      "quote": "13.1(a): carrier shall not «scrape Portal Content or use the Portal or its content for text and data mining»; 12.2: sennder grants «a worldwide, perpetual, and royalty-free right to retrieve and display such Portal Content», скачивание и печать только там, где Портал это явно предлагает; 13.1(b)-(c): нельзя убирать уведомления об авторских правах и перепубликовывать Portal Content. Цитаты получены через WebFetch (суммаризатор); страница отдаёт в статическом HTML только оглавление, полный текст по curl не получен.",
      "termsUrl": "https://www.sennder.com/terms-conditions-orcas",
      "termsDate": "Last Published on July 11, 2025 (orcas terms); Carrier GTC: Version I/2026 без даты вступления в силу",
      "aiProcessing": "13.1(a): запрещён text and data mining портала, это прямо покрывает обработку ИИ-ботами выдачи. Отдельного пункта про ИИ нет.",
      "resale": "13.1(b)-(c): перепубликация Portal Content запрещена, кроме предусмотренного условиями или функциями портала.",
      "evidence": "В"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—] sennder работает с большегрузными FTL/dedicated lanes по описанию; про фургоны данных нет",
      "ratesVisible": "[—] На странице «Find loads, bid on shipments» — ставки подаёт перевозчик; видимость цены груза не прочитана",
      "price": "Доступ к бирже бесплатный (страница carriers). Комиссии: [—]",
      "evidence": "П",
      "note": "Orcas terms прочитаны только по WebFetch."
    },
    "precedents": {
      "note": "[—] Внешних разработчиков с доступом к данным sennder для перевозчиков не нашёл. Cargoson указывает, что API бронирования у sennder нет.",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://www.sennder.com/carriers",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Free freight exchange, spot и contract, 20+ markets; API не упомянут"
      },
      {
        "url": "https://www.sennder.com/terms-conditions-orcas",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Orcas T&C: 12.2, 13.1(a) запрет scraping и text and data mining; Last Published July 11, 2025"
      },
      {
        "url": "https://www.sennder.com/terms-conditions",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "General Terms for Carriers Version I/2026 (sennder Benelux B.V.): про автоматизацию молчат"
      },
      {
        "url": "https://www.cargoson.com/integrations/sennder-benelux-b-v/api-documentation",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Сторонний интегратор: у sennder Benelux нет booking/rate/tracking API"
      }
    ],
    "suitability": 0,
    "suitabilityWhy": "Публичного API для перевозчиков не найдено, а условия orcas п. 13.1(a) запрещают scraping и text and data mining портала (вторичное чтение).",
    "note": "Условия orcas читались через WebFetch, поэтому evidence по ним В, а не П. Cargoson (сторонний интегратор) и apis.io (не открывался) говорят, что API бронирования у sennder нет или он закрыт для партнёров: оба вторичные."
  },
  {
    "id": "clicktrans",
    "serviceId": "clicktrans",
    "name": "Clicktrans",
    "group": "Аукцион перевозок (PL; clicktrans.pl / clicktrans.com)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "Приложение перевозчика и веб-кабинет; плагин «Clicktrans» (виджет отзывов для сайта перевозчика)"
      ],
      "docsUrl": "[—] нет",
      "version": "[—]",
      "evidence": "—",
      "note": "[—] Публичного API не нашёл. Искал: главные страницы clicktrans.pl и clicktrans.com (ссылки «Partnerzy/Partners», «Strefa przewoźnika»), /info/partnerzy (это медиа и рекламные партнёры: 40ton.net, etransport.pl, edostawcze.pl и др., не интеграторы), Regulamin dla Przewoźników (поиск: API, interfejs, skrypt, scrap), поисковик по «Clicktrans API». Страница dla-przewoznikow и /carriers отдают 404."
    },
    "access": {
      "who": "Перевозчик регистрирует аккаунт и проходит верификацию",
      "process": "Верификация перевозчика; может потребоваться проверочный перевод и предоплата (prepaid) в счёт комиссии (Regulamin dla Przewoźników, разделы про weryfikację).",
      "fee": "Комиссия при заключении транспортного договора: постоянная часть и процент от стоимости (Regulamin: Prowizja, раздел IX; выставляется счёт ежемесячно, срок оплаты 7 дней). Конкретная таблица комиссий в прочитанном тексте — приложение, которое не открывал.",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "На главной: «ponad 71 tysięcy» верифицированных перевозчиков (заявление сайта)."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "[—] Фильтры в публичной части не проверял (только главная и условия).",
      "regions": "Сайты clicktrans.pl и clicktrans.com; страны покрытия не перечислены в прочитанном",
      "evidence": "—"
    },
    "terms": {
      "automatedAccess": "silent",
      "clause": "Regulamin dla Przewoźników (действует с 15.06.2026), раздел I, п. 4 (базы данных); Regulamin Użytkowników (с 14.10.2026): про автоматизацию в прочитанном тексте ничего нет",
      "quote": "«Dane oraz inne treści dostępne w ramach Aplikacji mobilnej Przewoźnika mogą stanowić bazy danych w rozumieniu ustawy z 27 lipca 2001 roku o ochronie baz danych ... i podlegać ochronie przewidzianej w tej ustawie» (Regulamin dla Przewoźników, Postanowienia ogólne, п. 4). Поиск по словам zautomatyzowany/skrypt/bot/API/scraping в обоих текстах: упоминание только автоматических решений о значке Top Transporter и автоматической смене цены в ставке.",
      "termsUrl": "https://clicktrans.pl/info/regulamin-przewoznik",
      "termsDate": "«obowiązujący od 15.06.2026» (перевозчики); пользователи: от 14.10.2026; англ. версия: изменения вступают 01.01.2027",
      "aiProcessing": "[—] не упомянут",
      "resale": "[—] прямого запрета нет; защита базы данных по закону о базах данных заявлена (п. 4)",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—]",
      "ratesVisible": "Аукцион: заказчик задаёт бюджет/принимает оферты; перевозчик подаёт Ofertę. Показ бюджета в выдаче не проверял.",
      "price": "Комиссия с каждой сделки (см. access.fee); абонентской платы не нашёл.",
      "evidence": "П",
      "note": "Модель: заказы частных лиц и малого бизнеса, а не биржа FTL/LTL."
    },
    "precedents": {
      "note": "[—] Внешних разработчиков с доступом не найдено.",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://clicktrans.pl/info/regulamin-przewoznik",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Regulamin dla Przewoźników от 15.06.2026: комиссия, верификация, база данных (п. 4)"
      },
      {
        "url": "https://clicktrans.pl/info/regulamin",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Regulamin dla Użytkowników от 14.10.2026"
      },
      {
        "url": "https://clicktrans.pl/info/partnerzy",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Партнёры: медиа и реклама, не интеграторы"
      },
      {
        "url": "https://clicktrans.com/info/terms-of-service",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Англ. условия: изменения с 01.01.2027"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Публичного API не найдено, регламент перевозчика об автоматизации молчит, а база данных заявлена защищённой законом.",
    "note": "Расхождений между исследователями нет. Страницы партнёров на сайте (40ton.net, etransport.pl и др.) это медиапартнёры, а не интеграторы."
  },
  {
    "id": "box24",
    "serviceId": "box24",
    "name": "Box24",
    "group": "Биржа (малая, Германия); A3 указывает Garbsen, DE",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "no",
      "modules": [
        "Import-Schnittstellen (XML, ASCII и др.) для Frachtanbieter с большим объёмом отправок: загрузка грузов в биржу"
      ],
      "docsUrl": "[—] публичной документации нет",
      "version": "[—]",
      "evidence": "П",
      "note": "Фраза со страницы Anmeldung (gast.asp): «Für Frachtanbieter mit hohem Sendungsaufkommen stellen wir zusätzlich Import-Schnittstellen (z.B. XML, ASCII etc.) zur Verfügung». Это импорт заказов от грузоотправителей, не выдача грузов перевозчикам. Домен box24.eu не открывается как сайт (HTTP-страница Froxlor Default Page «there is no content on this domain yet»; HTTPS не соединяется); реальный сайт — box24.de. Если «Box24» из брифа — другая компания, то она не найдена."
    },
    "access": {
      "who": "Грузоотправители и перевозчики регистрируются по форме на gast.asp «Anmeldung zur Frachtenbörse» (форма запрашивает контакты и предлагает «unverbindliches Test-Angebot»)",
      "process": "Заявка через форму на сайте; сроков и договора на странице нет",
      "fee": "Для Frachtanbieter/Verlader бесплатно. Для перевозчиков: «Sie zahlen an die Touren-Börse also keine Vermittlungsprovisionen»; цена доступа перевозчика к базе грузов на прочитанной странице не названа. Оговорка: «Da Sie kostenlosen Zugang erhalten, werden die Frachten der anderen Teilnehmer für Sie nicht angezeigt». [A3, В, Impargo] Для перевозчиков 19,95 € или 49,95 € в месяц, 30 дней теста; это противоречит тексту сайта о бесплатном доступе без показа чужих грузов.",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "Заявленные цифры сайта: «seit 1992», «täglich über 2600 Besucher», «über 33900 Unternehmen» (самозаявление, не проверено)."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "XML, ASCII (импорт) со слов сайта; на странице impress.htm разработчик пишет об интерфейсах «ASCII, CSV, XML, JSON, REST.API» как собственных услугах разработки, не как об API биржи",
      "vanFilter": "[—] Сайт говорит о Kleintransporte и Kurierdienste, но фильтр по 3,5 т не проверен (интерфейс на устаревших фреймах).",
      "regions": "Европа («Europaweite Touren-Börse»)",
      "evidence": "П",
      "note": "Сайт использует Frames и ASP; публичного списка грузов без входа на прочитанных страницах нет."
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "[—] AGB/Nutzungsbedingungen не найдены: искал на главной box24.de, box/default.asp, box/gast.asp, impress.htm; ссылки только datenschutz.htm и impress.htm",
      "quote": "[—] нет цитаты: условий об автоматическом доступе не найдено",
      "termsUrl": "https://www.box24.de/impress.htm",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "«automatische Reorganisationsprogramme..., die täglich abgelaufene Angebote löschen» (самозаявление)",
      "vanOffers": "[—]",
      "ratesVisible": "[—]",
      "price": "Для Frachtanbieter бесплатно; для перевозчиков цена не названа, комиссии нет (самозаявление).",
      "evidence": "П",
      "note": "Мелкая биржа; отсутствие условий на сайте не означает отсутствия запрета: для автоматического сбора нужен письменный контакт."
    },
    "precedents": {
      "note": "[—] нет данных",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://box24.de/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Описание биржи: 25+ лет, 33900 компаний, бесплатно для Frachtanbieter"
      },
      {
        "url": "http://www.box24.de/box/gast.asp",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Условия участия, Import-Schnittstellen XML/ASCII для отправителей, без комиссий для перевозчиков"
      },
      {
        "url": "https://www.box24.de/box/default.asp",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Меню биржи: свободные машины, грузы, участники"
      },
      {
        "url": "https://www.box24.de/impress.htm",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Импрессум; AGB не найдены"
      },
      {
        "url": "http://box24.eu/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Страница-заглушка Froxlor, сайта нет"
      },
      {
        "url": "https://impargo.de/en/blog/top-10-freight-exchanges",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "описание и цены Box24"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Единственный заявленный интерфейс это импорт грузов для грузоотправителей, а условий использования на сайте не нашли.",
    "note": "Противоречия. (1) A2 при чтении сайта: цена доступа перевозчика не названа, «Sie zahlen keine Vermittlungsprovisionen», и «Da Sie kostenlosen Zugang erhalten, werden die Frachten der anderen Teilnehmer für Sie nicht angezeigt»; A3 и прежняя строка services.js по Impargo: 19,95 € или 49,95 € в месяц [В, дата источника 2021 или 2026]. Модель оплаты не установлена. (2) A2 записал terms.automatedAccess = silent при том, что условия НЕ найдены; здесь принято unknown (silent означает прочитанный текст без упоминания). (3) Домен box24.eu не открывается как сайт, часть источников по http."
  },
  {
    "id": "truckscanner",
    "serviceId": null,
    "name": "Truckscanner",
    "group": "Биржа и платформа тендеров (Италия)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "unknown",
      "modules": [
        "API расчёта стоимости перевозки паллет/грузовиков для e-commerce (для грузоотправителей, REST)",
        "Интеграция ERP/gestionale для отправителей",
        "User API: «Gli Utenti possono accedere ai propri dati ... attraverso l'Application Program Interface (API)»"
      ],
      "docsUrl": "https://truckscanner.it/it/landing/api-ecommerce-spedizioni",
      "version": "[—] версия не указана; страница говорит о «documentazione API completa» без публикации",
      "evidence": "П",
      "note": "Публичный API — на стороне отправителей (тариф перевозки в чекауте). API поиска грузов для перевозчиков в прочитанных страницах не заявлен. Документация по запросу."
    },
    "access": {
      "who": "Отправитель/компания (API расчёта тарифа); перевозчик регистрируется бесплатно",
      "process": "Для API: связь с командой, «Il team tecnico ti supporta nell'integrazione», выделенный менеджер; единственное требование — возможность делать REST-запросы. Перевозчик: регистрация, проверка по Albo Autotrasportatori (Италия).",
      "fee": "Перевозчики: Free «Gratuito per sempre» (безлимитные ставки, без комиссий) и Premium «l'equivalente di 83,25 € al mese +IVA» при годовой оплате. В блоке тарифов на странице API встречаются суммы «l'equivalente di 124,98 € al mese +IVA» и «l'equivalente di 249,97 € al mese +IVA»; к какому плану отправителя какая сумма относится и входит ли API в каждый, точно не установлено.",
      "minRequirements": "[—] минимальных объёмов не нашёл",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "Заявлено: «Truckscanner si sostiene esclusivamente con gli abbonamenti»."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "RESTful (страница API)",
      "vanFilter": "Бесплатная биржа открыта «a tutte le categorie di trasporto: dai furgoncini da 35 quintali ai bilici completi» (35 quintali = 3,5 т). Есть оповещения о грузах по параметрам: товары, зоны, тип флота.",
      "regions": "Италия по сайту (it); для Польши покрытие [—] не проверено",
      "evidence": "П"
    },
    "terms": {
      "automatedAccess": "consent",
      "clause": "Termini e Condizioni (iubenda 85217614), блок «Scraping» (в запретах использования) и «Condizioni d'uso dell'API»",
      "quote": "Запрещено «implementare processi automatizzati di estrazione, raccolta o captazione di informazioni, dati e/o contenuti da Truckscanner e da tutte le relative estensioni digitali, se non espressamente autorizzati dal Titolare». «L'apertura di account tramite bot o altri mezzi automatizzati non è ammessa.» API: «Gli Utenti possono accedere ai propri dati relativi a Truckscanner attraverso l'Application Program Interface (API). Ogni utilizzo dell'API, anche attraverso prodotti o servizi di terzi ..., è soggetto ai Termini».",
      "termsUrl": "https://www.iubenda.com/termini-e-condizioni/85217614",
      "termsDate": "[—] дата редакции на странице не найдена; обязывающий язык — итальянский",
      "aiProcessing": "[—] специального пункта не нашёл",
      "resale": "[—] прямого пункта о перепродаже не нашёл; запрет автоматизированного извлечения контента без явного разрешения",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—]",
      "ratesVisible": "[—] На странице перевозчика: Premium включает «Rating finanziario, budget disponibile e telefono diretto»; видимость ставок в выдаче не прочитана",
      "price": "Перевозчик: Free или Premium (83,25 €/мес +IVA при годовой оплате); «0€ commissioni»",
      "evidence": "П",
      "note": "Данные — преимущественно итальянский рынок."
    },
    "precedents": {
      "note": "На главной Truckscanner в разделе интеграций упоминается «Openapi» (логотип) и «integrazioni ERP»; список партнёров не читал. Внешних разработчиков с доступом к грузам: [—].",
      "evidence": "П"
    },
    "sources": [
      {
        "url": "https://truckscanner.it/it/trasportatori",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Free/Premium для перевозчиков, furgoncini 35 quintali, 0 комиссий"
      },
      {
        "url": "https://truckscanner.it/it/landing/api-ecommerce-spedizioni",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "REST API расчёта стоимости для e-commerce, поддержка интеграции"
      },
      {
        "url": "https://www.iubenda.com/termini-e-condizioni/85217614",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Запрет автоматизированного извлечения (Scraping); Condizioni d'uso dell'API"
      },
      {
        "url": "https://truckscanner.it/it/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Главная: бесплатный маркетплейс, модель подписок"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "API заявлен только для отправителей (тариф перевозки), поиска грузов для перевозчика нет, а Termini e Condizioni допускают автоматизированное извлечение только с явного разрешения владельца.",
    "note": "Классификация условий (ревью 2026-12-23): прежде стояло forbidden. Блок «Scraping» запрещает извлечение «se non espressamente autorizzati dal Titolare», то есть называет путь через разрешение владельца (сверено с https://www.iubenda.com/termini-e-condizioni/85217614 2026-12-23), поэтому consent; оценка 0 → 1 по правилу шапки (0 только при запрете). Расхождений между исследователями нет. Данные в основном по Италии, покрытие Польши не проверено."
  },
  {
    "id": "pamyra",
    "serviceId": "pamyra",
    "name": "Pamyra",
    "group": "Платформа онлайн-бронирования перевозок (DE)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "no",
      "modules": [
        "По прессе [В]: прямое IT-подключение партнёров для размещения предложений (кейс Palletways), Pamyra Connect (сеть субподрядчиков), Pamyra4You (white-label), Pamyra Lite (для клиентов Timocom)"
      ],
      "docsUrl": "[—] не найдено",
      "version": "[—]",
      "evidence": "В",
      "note": "Сайт pamyra.de отвечает 403 на автоматический запрос (защита от ботов); я не пытался обойти и страницы Pamyra лично не читал. Все факты ниже вторичные: transport-online.de, verkehrsrundschau.de, deutsche-startups.de (последнюю тоже не открыть: 403). Публичной API-документации для перевозчика не найдено."
    },
    "access": {
      "who": "Транспортные партнёры (экспедиторы и перевозчики) предлагают услуги, клиентами являются отправители",
      "process": "[—] процесс регистрации партнёра не прочитан",
      "fee": "Интервью основателя 2016 [В]: комиссия только за успешно оформленные перевозки. Актуальная ставка [—].",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "В",
      "note": "Pamyra — витрина фиксированных цен для отправителей, а не биржа, где перевозчик ищет грузы: по прессе перевозчик подключает тарифы и принимает заказы."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "[—]",
      "regions": "Германия; расширение на Швейцарию [В]",
      "evidence": "В"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "[—] AGB Pamyra не прочитаны (403)",
      "quote": "[—] нет цитаты",
      "termsUrl": "https://www.pamyra.de",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—]",
      "ratesVisible": "[—] Цены видит отправитель; для партнёра не установлено",
      "price": "[—] актуальной нет",
      "evidence": "—",
      "note": "18.11.2021: Timocom и Pamyra запустили Pamyra Lite для клиентов Timocom, трёхмесячный бесплатный период (Verkehrsrundschau); тип обмена данными в статье не указан."
    },
    "precedents": {
      "note": "Партнёры по прессе: Palletways (прямое IT-подключение), Gruber Logistics, Cargo Trans Logistik (CTL), Logline, Timocom (Pamyra Lite). Это кейсы поставщиков перевозок, а не разработчиков агрегаторов.",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://www.verkehrsrundschau.de/nachrichten/pamyra-kooperiert-mit-timocom-3057939.html",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "18.11.2021 Pamyra Lite для клиентов Timocom; интерфейс не описан"
      },
      {
        "url": "https://transport-online.de/news/expressfracht-pamyra-und-palletway-kooperieren-41317.html",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Прямое IT-подключение партнёров (по выдаче поиска, страницу не открывал)"
      },
      {
        "url": "https://www.pamyra.de",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Открыт, текст не получен: curl HTTP 403 (метка В, а не П: первоисточник не прочитан)"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Сайт отвечает 403, все данные вторичные, площадка скорее витрина фиксированных цен для отправителей, чем биржа грузов.",
    "note": "Сайт отвечает 403 автоматическому запросу, обход не применялся. Расхождений между исследователями нет, все факты вторичные."
  },
  {
    "id": "shiply",
    "serviceId": null,
    "name": "Shiply",
    "group": "Обратный аукцион перевозок (UK, глобально)",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "[—] API для перевозчиков не найдено"
      ],
      "docsUrl": "[—] нет",
      "version": "[—]",
      "evidence": "В",
      "note": "shiply.com отвечает 403 на автоматический запрос (curl и WebFetch), обход не пробовал; собственные страницы Shiply лично не читал. Искал: поиск «Shiply API developers transporters jobs feed», Wikipedia (API не упомянут)."
    },
    "access": {
      "who": "Перевозчики регистрируются бесплатно и ищут задания бесплатно [В Wikipedia]",
      "process": "[—]",
      "fee": "По Wikipedia (В, возможно устарело): комиссия за ставку в Великобритании от 3,9% до 9,9% (минимум £6); текст противоречив о том, кто платит.",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "В",
      "note": "Страна Польша в списке стран (март 2024) отсутствует: US, UK, DE, FR, ES, MX, IT, IN, CA, BR, AU."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "[—]",
      "regions": "US, UK, DE, FR, ES, MX, IT, IN, CA, BR, AU (по Wikipedia со ссылкой на сайт компании, март 2024)",
      "evidence": "В"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "[—] условия shiply.com/us/terms не прочитаны (403)",
      "quote": "[—] нет цитаты",
      "termsUrl": "https://www.shiply.com/us/terms",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—] фургоны и малые грузы типичны для Shiply, но чисел нет",
      "ratesVisible": "Обратный аукцион: заказчик указывает максимальную цену, перевозчики ставят ниже (Wikipedia, В)",
      "price": "Бесплатный поиск заданий, комиссия при принятии ставки (В)",
      "evidence": "В"
    },
    "precedents": {
      "note": "[—] внешних разработчиков с доступом не найдено",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://en.wikipedia.org/wiki/Shiply",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Модель, комиссия 3,9-9,9% (UK), страны, поиск бесплатный"
      },
      {
        "url": "https://www.shiply.com",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "Открыт, текст не получен: curl HTTP 403 (метка В, а не П: первоисточник не прочитан)"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Сайт отвечает 403, API для перевозчиков не найдено, условия не прочитаны, данных для оценки нет.",
    "note": "Сайт отвечает 403, обход не применялся. Список стран Wikipedia (март 2024) не содержит Польши."
  },
  {
    "id": "courier-exchange",
    "serviceId": null,
    "name": "Courier Exchange (Transport Exchange Group)",
    "group": "заданная; биржа курьеров и фургонов, UK/Европа",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "unknown",
      "modules": [
        "Loads: create/get/update/cancel, loads in a date range (<=31 days), loads matched to a route",
        "Quotes и bookings",
        "Tracking (местоположение)",
        "Documents / POD",
        "Webhooks",
        "Company lookup",
        "Vehicles"
      ],
      "docsUrl": "https://docs.dev.transportexchangegroup.com",
      "version": "в документации упомянут 'API version' endpoint; номер версии на прочитанных страницах не указан",
      "evidence": "П",
      "note": "Публичное TEG Public API существует, но оно описано как интеграция TMS (публикация грузов, котировки, трекинг). Страница документации не называет Courier Exchange по имени; поиск 'Get loads in a given time range' и 'Get loads matched to the route' есть в справочнике, но неясно, доступны ли они не-партнёру. Прямого 'поиска грузов для перевозчика' как отдельного модуля не найдено."
    },
    "access": {
      "who": "Клиент TEG через своего TMS-провайдера; если провайдера нет в списке партнёров, провайдер сам проходит процесс",
      "process": "Если провайдер партнёр TEG: тикет в поддержку, TEG передаёт API-ключ провайдеру. Если нет в списке: провайдер заполняет Security Questionnaire, затем Partner Agreement, строит и тестирует в тестовой среде, после одобрения TEG выдаёт ключ",
      "fee": "[—] где искал: docs.dev.transportexchangegroup.com (how-can-i-integrate-my-tms.md), courierexchange.co.uk главная; цены вынесены на отдельные страницы планов, не читались",
      "minRequirements": "Партнёрство через TMS-провайдера (Security Questionnaire + Partner Agreement)",
      "sandbox": "Есть тестовая среда ('test environment'); порядок доступа на прочитанной странице не описан",
      "evidence": "П",
      "note": "Отдельный разработчик без TMS-продукта и без членства на Courier Exchange прямого пути в прочитанной документации не имеет; для случая 'нет TMS' сказано обратиться в поддержку TEG."
    },
    "tech": {
      "auth": "X API key (по заголовку страницы Authentication; детали не прочитаны)",
      "rateLimits": "[—] где искал: docs.dev.transportexchangegroup.com (главная, getting-started)",
      "format": "REST + webhooks; Postman-файлы упомянуты в help-центре (В)",
      "vanFilter": "[—] не найден фильтр типа кузова в прочитанных страницах",
      "regions": "UK + Европа (главная: ссылка 'European courier jobs'; детали покрытия не читались)",
      "evidence": "П",
      "note": "Страницы how-can-i-integrate / getting-started читались через пересказ инструмента, не дословно."
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "Условия TEG (T&C, Acceptable Usage) не удалось прочитать: help.transportexchangegroup.com отвечает HTTP 403, courierexchange.co.uk/terms-conditions.html для curl 403, обход не применялся",
      "quote": "[—] дословной цитаты нет: страница недоступна (403)",
      "termsUrl": "https://help.transportexchangegroup.com/hc/en-gb/articles/360016454419-Transport-Exchange-Group-Ltd-Terms-and-Conditions",
      "termsDate": "[—]",
      "aiProcessing": "[—] не читалось",
      "resale": "[—] не читалось",
      "evidence": "—"
    },
    "data": {
      "freshness": "Главная заявляет 'более 19 000 грузов в день' и '450 000+ в месяц' (маркетинг, не проверено)",
      "vanOffers": "Страница 'Courier Loads & Return Loads for Vans' существует (В: выдача поиска); число именно для фургонов не найдено",
      "ratesVisible": "На главной: 'proprietary data to see average rates before quoting'; котировки перевозчиков внутри системы",
      "price": "Цены на отдельных страницах планов (owner drivers / courier companies / forwarders); значений не читал",
      "evidence": "П",
      "note": "Противоречие на главной: '10 000 members' и в отзыве 'over 7000 Couriers'."
    },
    "precedents": {
      "note": "Список TMS-партнёров по пересказу поиска (В): Cargo Forwarder, Coda Commerce, DA Systems, Delivery Master, DriverUp, EasyTrans, FleetWizard, Indigo, Journease, Metafour, MiTransit, Ridango, Live Data Solutions, Zoom Courier Software; отдельно Topbox (DA Systems) и Smart Logistics Manager. Все это TMS для курьеров, а не агрегаторы грузов.",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://courierexchange.co.uk",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "что за площадка, цифры, нет упоминания API перевозчика"
      },
      {
        "url": "https://docs.dev.transportexchangegroup.com/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "модули TEG Public API, X API key, test environment"
      },
      {
        "url": "https://docs.dev.transportexchangegroup.com/docs/how-can-i-integrate-my-tms.md",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "процесс партнёрства (прочитано через пересказ инструмента, не дословно)"
      },
      {
        "url": "https://docs.dev.transportexchangegroup.com/docs/getting-started.md",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "что умеет API (прочитано через пересказ инструмента, не дословно)"
      },
      {
        "url": "https://help.transportexchangegroup.com/hc/en-gb/articles/28945753587868-How-to-integrate-a-new-TMS-with-TEG",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "403 при чтении; содержание по выдаче поиска"
      },
      {
        "url": "https://courierexchange.co.uk/terms-conditions.html",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "403, не прочитано"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "TEG Public API есть, но описан как интеграция TMS через Partner Agreement, а доступность методов поиска для не-партнёра и условия использования (403) не установлены.",
    "note": "Расхождение внутри сайта: «10 000 members» на главной и «over 7000 Couriers» в отзыве. Условия TEG недоступны (403), поэтому terms.automatedAccess = unknown."
  },
  {
    "id": "e-kurier",
    "serviceId": null,
    "name": "e-kurier.net",
    "group": "заданная; курьерская биржа DE/Европа",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "Заявлены 'offene Schnittstellen' для подключения TMS; webhooks 'geplant' (на 27.10.2026)",
        "IDP: чтение PDF/скриншотов в предложение",
        "Встроенный трекинг"
      ],
      "docsUrl": "[—] публичной документации API не найдено",
      "version": "[—]",
      "evidence": "В",
      "note": "Публичной документации нет. Trade press (transport-online.de 27.10.2026, Verkehrsrundschau 09.11.2026): новая платформа запущена в конце октября 2026; 'Open API' и webhooks описаны как открытые интерфейсы / планируемые. Две статьи расходятся: transport-online называет webhooks 'planned', Verkehrsrundschau пишет, что через webhooks 'können' передаваться изменения статусов (формулировка без 'geplant'). Страница leistungen.php API не упоминает."
    },
    "access": {
      "who": "'Partner': компании с коммерческой регистрацией",
      "process": "Документы (Gewerbeanmeldung и/или Handelsregisterauszug, страховка Verkehrshaftung, для ИП ID/паспорт) отправляются на info@e-kurier.net; 2 месяца бесплатного теста",
      "fee": "Цена на странице не указана; 2 месяца бесплатно",
      "minRequirements": "Требуется страховка перевозчика и регистрация бизнеса",
      "sandbox": "[—] не найдено",
      "evidence": "П",
      "note": "Доступа к API для сторонних разработчиков в открытых источниках не описано."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "В живой таблице предложений встречаются 'PKW' и 'BUS bis 2,8 to zGM' (П, главная/leistungen)",
      "regions": "Европа ('2.000+ Partner europaweit')",
      "evidence": "П",
      "note": "Технические параметры API неизвестны."
    },
    "terms": {
      "automatedAccess": "silent",
      "clause": "§3 Urheberrecht: содержимое базы защищено; запрещены воспроизведение, распространение, передача третьим и передача данных другим Betriebsstätten; использование только для собственных нужд. Об автоматизированном сборе, ботах, API и ИИ ничего нет (текст прочитан целиком, 'Stand 12/22').",
      "quote": "Inhalte der Datenbank dürfen nicht vervielfältigt, verbreitet oder auf sonstige Weise Dritten zugänglich gemacht werden. ... Die Nutzung der über die Datenbank abgerufenen Informationen ist nur für den Eigenbedarf des Nutzers erlaubt. Es ist unzulässig, Daten an Dritte oder andere Betriebsstätten des Nutzers weiterzugeben.",
      "termsUrl": "https://e-kurier.net/docs/AGB_12-22.pdf",
      "termsDate": "Stand 12/22",
      "aiProcessing": "не упомянут",
      "resale": "Запрещено §3: передача данных третьим лицам; для агрегатора это эквивалент запрета перепродажи и показа",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—] не найдено",
      "vanOffers": "Счётчиков нет. В таблице видны категории PKW и 'BUS bis 2,8 to'",
      "ratesVisible": "[—] не найдено",
      "price": "2 месяца бесплатно; далее цена не опубликована",
      "evidence": "П",
      "note": "Нет числа предложений."
    },
    "precedents": {
      "note": "Никаких партнёрств с разработчиками в открытом доступе не найдено; упомянуты Zekju (коммуникация/прозрачность) и ailx.eu (ИИ-функции планируются на начало 2027, В).",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://www.e-kurier.net/en/leistungen.php",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "условия регистрации, 2 месяца теста, нет API, BUS bis 2,8 to"
      },
      {
        "url": "https://e-kurier.net/docs/AGB_12-22.pdf",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "AGB §3, Stand 12/22"
      },
      {
        "url": "https://transport-online.de/en/news/freight-exchange-e-kurier-net-modernizes-and-automates-data-collection-194624.html",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "27.10.2026: open interfaces, webhooks planned, IDP"
      },
      {
        "url": "https://www.verkehrsrundschau.de/nachrichten/lager-umschlag/frachtenboerse-e-kurier-net-wird-umfassend-digitalisiert-3933101",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "09.11.2026: offene Schnittstellen, Webhooks"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Публичной документации API нет (Open API заявлен в прессе), AGB §3 разрешает использовать данные только для собственных нужд.",
    "note": "transport-online.de (27.10.2026) называет webhooks «planned», Verkehrsrundschau (09.11.2026) пишет, что через webhooks можно передавать статусы. Бюджет проекта «upper six-digit» против «около миллиона евро»."
  },
  {
    "id": "auftragsbank",
    "serviceId": "auftragsbank",
    "name": "Auftragsbank.de",
    "group": "заданная; B2B-доска объявлений о заказах и субподряде, не специализированная биржа грузов",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "no",
      "carrierSearch": "no",
      "modules": [
        "[—] публичных модулей API не найдено"
      ],
      "docsUrl": "[—]",
      "version": "[—]",
      "evidence": "—",
      "note": "[—] API не найдено. Где искал: главная страница (исходный HTML), https://www.auftragsbank.de/agb (весь текст прочитан), robots.txt. Не равно 'не существует'. Площадка описывает себя как 'überregionaler B2B-Marktplatz' для заказов, субподрядчиков и деловых контактов (ремесло, промышленность, услуги), ~1000+ новых объявлений в месяц; транспортные разделы есть (suche-sprinter, suche-frachten)."
    },
    "access": {
      "who": "Любое физлицо или юрлицо (AGB 2.1); 'Das Angebot richtet sich an Unternehmer'",
      "process": "Бесплатная регистрация и подтверждение email (AGB 2.2); платные апгрейды через Digistore24 (AGB 1.2, 2.10)",
      "fee": "Регистрация и размещение бесплатны (AGB 1.5); платные пакеты Premium/Pro через Digistore24, цены не читал",
      "minRequirements": "Нет",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "Нет программы доступа к данным."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "robots.txt: для User-agent '*' 'Disallow:' пусто и 'Crawl-delay: 10' (П, чтение 2026-12-23); ряд именованных ботов закрыт Disallow:/",
      "format": "HTML",
      "vanFilter": "Раздел 'Sprinter': 56 коммерческих тендеров и 466 фирм со свободными мощностями, 13 новых за 30 дней (П, страница /suche-sprinter/8094, 2026-12-23)",
      "regions": "Германия и Европа (формулировка главной)",
      "evidence": "П",
      "note": "Страница объявлений защищена Cloudflare Turnstile (в HTML есть скрипт challenges.cloudflare.com) для форм; на robots.txt это не влияет."
    },
    "terms": {
      "automatedAccess": "silent",
      "clause": "AGB 1.8 запрещает перепродажу данных (в т. ч. контактных) и их использование для рекламы без согласия пользователя. О ботах, скрейпинге, API и ИИ в AGB ничего нет (весь документ прочитан). Версии/даты в документе нет.",
      "quote": "Es ist untersagt Daten wie Kontaktdaten weiterzuverkaufen oder sie für die Zusendung von Werbung zu nutzen, es sei denn, der jeweilige Nutzer hat einer derartigen Nutzung seiner Daten vorher ausdrücklich zugestimmt.",
      "termsUrl": "https://www.auftragsbank.de/agb",
      "termsDate": "[—] в документе даты нет; прочитано 2026-12-23",
      "aiProcessing": "не упомянут",
      "resale": "AGB 1.8: запрещена перепродажа контактных данных без согласия",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—] не найдено",
      "vanOffers": "Sprinter: 56 тендеров, 466 фирм-мощностей (на 2026-12-23)",
      "ratesVisible": "Ставки в объявлениях встречаются как текст (пример на главной '160 € pro Anschluss' для строительной работы), структурированных ставок нет",
      "price": "Размещение бесплатно; платные апгрейды (цены не читал)",
      "evidence": "П",
      "note": "Это доска объявлений: данные в свободном тексте, не поток грузов."
    },
    "precedents": {
      "note": "[—] где искал: AGB, главная, robots.txt. Партнёров и интеграций не найдено.",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.auftragsbank.de/agb",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "AGB 1.2, 1.5, 1.8, 2.1-2.2, 2.10; нет клаузул про боты/API"
      },
      {
        "url": "https://www.auftragsbank.de/robots.txt",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Allow для * с Crawl-delay: 10"
      },
      {
        "url": "https://www.auftragsbank.de/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "что за платформа"
      },
      {
        "url": "https://www.auftragsbank.de/suche-sprinter/8094",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "счётчики для Sprinter"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "API нет, это доска объявлений со свободным текстом, AGB об автоматизации молчат и запрещают лишь перепродажу контактных данных (п. 1.8).",
    "note": "Расхождений между исследователями нет. Прежняя строка services.js совпадает с отчётом A3 (AGB п. 1.8, robots.txt с Crawl-delay 10)."
  },
  {
    "id": "lardi-trans",
    "serviceId": null,
    "name": "Lardi-Trans",
    "group": "заданная; биржа грузов UA/СНГ/Европа",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "yes",
      "modules": [
        "Users",
        "References (города, страны, типы кузова, ADR и т. д.)",
        "My proposals (создание/правка заявок на груз и транспорт)",
        "My tenders",
        "Proposal search: поиск заявок на груз и на транспорт",
        "Route lookup"
      ],
      "docsUrl": "http://api.lardi-trans.com/v2/docs/uk/index.html",
      "version": "API v2 (в URL); номера минорной версии нет, есть раздел 'Зміни API'",
      "evidence": "П",
      "note": "Это лучший найденный пример публичной документированной API с поиском заявок. Контакт по API: info@lardi-trans.com."
    },
    "access": {
      "who": "Зарегистрированные пользователи-компании (физлицо API для размещения заявок использовать не может, п. 3.3)",
      "process": "Регистрация, создание токена в Налаштуваннях, использование токена (по странице /larditransapi/)",
      "fee": "Отдельной цены за API на странице нет; общие тарифы, 7-дневный тест, скидка до 25% за долгие подписки (главная)",
      "minRequirements": "[—] не указано",
      "sandbox": "[—] не найдено",
      "evidence": "П",
      "note": "Страница /larditransapi/ не говорит, доступны ли методы поиска всем тарифам: проверить у Lardi-Trans."
    },
    "tech": {
      "auth": "Токен пользователя (создаётся в настройках)",
      "rateLimits": "[—] не найдено на прочитанной главной странице документации",
      "format": "[—] формат на главной странице документации не назван",
      "vanFilter": "Справочники включают типы транспорта; конкретный фильтр 'до 3,5 т' не проверялся",
      "regions": "UA + международные направления (главная UA-версия страны не перечисляет)",
      "evidence": "П",
      "note": "Лимиты и формат нужно читать в разделах документации, они не открывались."
    },
    "terms": {
      "automatedAccess": "consent",
      "clause": "Угода користувача п. 7.2: нет права на автоматическое или программное считывание/сбор/анализ данных без прямого письменного разрешения. П. 7.3: база данных заявок принадлежит Lardi-Trans, использование только для собственных нужд, связанных с перевозкой. П. 2.5: редакция меняется без уведомления. П. 3.3: физлицам запрещены CSV и API для размещения заявок. robots.txt: Disallow */search/ для всех ботов.",
      "quote": "Ви не наділені правами копіювання, автоматичного або програмного зчитування/збору/аналізу даних ... без нашого прямого письмового дозволу.",
      "termsUrl": "https://help.lardi-trans.com/uk/user_agreement.html",
      "termsDate": "даты редакции в тексте нет (в тексте п. 2.5: действует версия по этому адресу; прочитано 2026-12-23)",
      "aiProcessing": "не упомянут",
      "resale": "П. 7.3: 'виключно для задоволення своїх потреб, безпосередньо пов'язаних з перевезенням вантажів'; передача/перепродажа компиляций данных не разрешена",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—] не найдено",
      "vanOffers": "[—] не считал",
      "ratesVisible": "В заявках может быть цена; детали не проверялись",
      "price": "Тарифы на /price/ не открывал; на главной: тест 7 дней",
      "evidence": "П",
      "note": "EU-доступность и санкции: компания зарегистрирована в Украине (п. 1.5, ЄДРПОУ 30516477). Ограничений для пользователей из ЕС в прочитанном тексте Угоды я не нашёл; поиск по тексту на слова санкц/Росі не выполнялся для Lardi, только для Della. Существуют версии для других стран (lardi-trans.by в выдаче поиска, В): не проверялось."
    },
    "precedents": {
      "note": "[—] список партнёров API не найден. Где искал: главная, /larditransapi/, главная страница документации.",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://lardi-trans.com/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "меню, ссылка на API"
      },
      {
        "url": "https://lardi-trans.com/larditransapi/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "модули, токен, ссылка на документацию"
      },
      {
        "url": "http://api.lardi-trans.com/v2/docs/uk/index.html",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "разделы документации, поиск заявок"
      },
      {
        "url": "https://help.lardi-trans.com/uk/user_agreement.html",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "пп. 1.5, 2.5, 3.3, 7.2, 7.3"
      },
      {
        "url": "https://lardi-trans.com/robots.txt",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Disallow */search/ для всех, комментарий от 2026-10-18"
      }
    ],
    "suitability": 2,
    "suitabilityWhy": "Документирован API v2 с поиском заявок и токен создаётся в настройках, но Угода п. 7.2 требует письменного разрешения на автоматическое считывание, а доступность поиска по тарифам не подтверждена.",
    "note": "Классификация условий (ревью 2026-12-23): прежде стояло forbidden. П. 7.2 запрещает автоматическое считывание «без нашого прямого письмового дозволу», то есть называет путь через письменное разрешение, поэтому consent; оценка 2 не меняется. Для Lardi-Trans не проверялись санкционные ограничения для пользователей из ЕС (поиск по словам санкц/Росі выполнен только для Della). Лимиты и формат ответа API в документации не открывались."
  },
  {
    "id": "della",
    "serviceId": null,
    "name": "Della",
    "group": "заданная; биржа грузов UA/Европа",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "[—] публичных модулей API не найдено"
      ],
      "docsUrl": "[—]",
      "version": "[—]",
      "evidence": "—",
      "note": "[—] публичного API не найдено. Где искал: главная della.ua (меню и подвал), /terms/, поиск 'Della.ua API інтеграція документація' (ничего). Не равно 'не существует'."
    },
    "access": {
      "who": "Зарегистрированные пользователи; бизнес-аккаунты проходят верификацию (Умови)",
      "process": "Регистрация на сайте; верификация юрлица на усмотрение Della",
      "fee": "Платные функции и подписки; цены на /price/ не открывал",
      "minRequirements": "18+",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "Нет программы API."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "Объявления упоминают кузова 'тент', 'крита'; специального раздела для фургонов на главной нет",
      "regions": "Страны отправления: Украина, Польша, Германия, Франция, Турция, Казахстан, Италия, Литва, Финляндия (подвал главной)",
      "evidence": "П",
      "note": "Доступны сайты della.eu/della.by/and др. по robots.txt; не проверялось."
    },
    "terms": {
      "automatedAccess": "forbidden",
      "clause": "Умови користування (раздел о запрещённом поведении, пункты в списке без номеров на странице): запрещено использовать роботов, пауков, сканеров, парсеров и иные автоматические средства для доступа и сбора данных. Раздел о юрисдикции: услуга недоступна резидентам и деятельности в перечисленных странах (Белоруссия, Россия, Иран, Сирия и др.); Польша и страны ЕС в списке не названы.",
      "quote": "використовувати роботи, павуки, сканери, парсери або інші автоматизовані засоби для доступу, збору даних або іншого вмісту з Платформи Della або іншим чином взаємодіяти з Платформою Della в будь-яких цілях;",
      "termsUrl": "https://della.ua/terms/",
      "termsDate": "[—] даты редакции в прочитанном тексте нет; прочитано 2026-12-23",
      "aiProcessing": "не упомянут",
      "resale": "Запрещено копировать, продавать, передавать и иначе использовать Контент Della, кроме прямо разрешённого",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—]",
      "ratesVisible": "[—]",
      "price": "[—] детально не открывал",
      "evidence": "—",
      "note": "Для проекта из ЕС: в списке недоступных стран в Умовах Польши нет (П). Первоисточник Della называет EU/международные санкции причиной ограничений. Для Lardi-Trans аналогичного списка в Угоді не найдено."
    },
    "precedents": {
      "note": "[—] не найдено.",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://della.ua/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "меню, страны, нет API"
      },
      {
        "url": "https://della.ua/terms/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "запрет роботов и парсеров; список недоступных стран"
      },
      {
        "url": "https://della.ua/robots.txt",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Disallow ряда каталогов, остальное Allow"
      }
    ],
    "suitability": 0,
    "suitabilityWhy": "Публичного API не найдено, а Умови запрещают роботов, пауков, сканеры и парсеры для доступа к данным платформы.",
    "note": "Умови называют ограничения по странам из-за санкций; Польши и других стран ЕС в прочитанном списке недоступных нет [П], но дата редакции условий не указана."
  },
  {
    "id": "qtms",
    "serviceId": null,
    "name": "QTMS Loadboard",
    "group": "заданная; агрегатор в составе TMS, использует учётные записи пользователя",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "Агрегация грузов с бирж и прямых клиентов в один экран"
      ],
      "docsUrl": "[—]",
      "version": "[—]",
      "evidence": "П",
      "note": "FAQ на странице (нашёл в JSON-LD исходника): 'API access depends on the connected exchange and implementation scope. We confirm available endpoints during the technical review.' Публичного API нет; /integrations называет каталог 'roadmap'."
    },
    "access": {
      "who": "Клиент QTMS (план перевозчика)",
      "process": "'Technical review' для API; бесплатный trial",
      "fee": "QTMS: 'Base plan €99,95 per month / 3 users', 4-10 польз. по €39,95, 11+ по €19,95; Loadboard включён в план перевозчика; комиссии бирж отдельно",
      "minRequirements": "Свои учётные данные бирж",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "Какие именно биржи: на странице названы TIMOCOM и Teleroute; Trans.eu не упомянут."
    },
    "tech": {
      "auth": "Свои логины клиента на биржах (FAQ: 'You use your own freight exchange credentials')",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "Сопоставление по 'equipment, route history, driver location' (FAQ)",
      "regions": "Европа ('17 European freight exchanges' в заголовке; названы только TIMOCOM и Teleroute)",
      "evidence": "П",
      "note": "Заголовок говорит о 17 биржах, на странице названы две: противоречие неразрешено."
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "[—] условия QTMS не читались",
      "quote": "[—]",
      "termsUrl": "https://q-tms.eu",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "FAQ: 'Refresh timing follows each connected source. QTMS shows the latest availability received and keeps the source visible.'",
      "vanOffers": "[—]",
      "ratesVisible": "Показывает 'route-rate context' и 'latest rates' из подключённых источников (страница)",
      "price": "См. access.fee",
      "evidence": "П",
      "note": "Заявления маркетинга."
    },
    "precedents": {
      "note": "Модель: клиент подключает собственные доступы к биржам. Упоминаний QTMS на сайтах TIMOCOM/Teleroute не найдено (поиск 2026-12-23, В). Официальное партнёрство не подтверждено и не опровергнуто: [—].",
      "evidence": "В"
    },
    "sources": [
      {
        "url": "https://q-tms.eu/products/loadboard",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "FAQ из JSON-LD: API, свои учётные данные, TIMOCOM/Teleroute"
      },
      {
        "url": "https://q-tms.eu/integrations",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "каталог интеграций - roadmap, API не упоминается"
      },
      {
        "url": "https://q-tms.eu/pricing",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "цены плана"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Это агрегатор на логинах самого клиента, публичного API нет (FAQ: доступ зависит от подключённой биржи), как источник данных не подходит.",
    "note": "Противоречие внутри страницы: заголовок «17 European freight exchanges», по тексту названы две (TIMOCOM и Teleroute), Trans.eu не упомянут."
  },
  {
    "id": "spedity",
    "serviceId": null,
    "name": "Spedity",
    "group": "заданная; TMS + маркетплейс + подключение лицензий бирж",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "unknown",
      "modules": [
        "Публичный API есть: pro.spedity.com/api/doc (заголовок 'API Spedity')"
      ],
      "docsUrl": "https://pro.spedity.com/api/doc",
      "version": "[—]",
      "evidence": "В",
      "note": "Содержимое страницы документации прочитать не удалось (только заголовок). Кто и что может через него, неизвестно. Выдача поиска упоминает sandbox (В)."
    },
    "access": {
      "who": "Клиенты Spedity (план Pro TMS)",
      "process": "Регистрация; подключение собственных лицензий бирж",
      "fee": "Pro TMS, добавляющий интеграции с биржами: «from €90/year» (EN, страница freight-exchange) и «Pro TMS da 60€ /6 mesi», FAQ «Pro TMS (da €90/anno)» (IT, piani-tariffari): это один тариф, оплачиваемый за 6 месяцев (60 €) или за год (90 €). Перевозчику сторона маркетплейса бесплатна («0€ /sempre», IT). Capterra: PRO €49/мес (В, другой источник, дата и тариф не сверены)",
      "minRequirements": "Своя активная лицензия на биржу",
      "sandbox": "Упоминается в поиске (В)",
      "evidence": "П",
      "note": "Комиссия расходится между языковыми версиями сайта: IT «Guadagniamo una piccola percentuale sul trasporto concluso» и «Spedity guadagna una piccola percentuale solo sui trasporti conclusi», EN для перевозчика «Zero commission on the price ... zero transaction fees». Обе цитаты прочитаны 2026-12-23; какая из них действует, не установлено."
    },
    "tech": {
      "auth": "Лицензии клиента на бирже",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "Форма регистрации перевозчика содержит тип 'Van < 3.5t' (П)",
      "regions": "Европа",
      "evidence": "П"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "Terms на английском не содержат клаузул: только ссылка на итальянскую версию, которая юридически главная; английский пересказ по запросу info@spedity.com. Оговорки о товарных знаках: подвал страницы freight-exchange называет Teleroute, TIMOCOM и Trans.eu ('not affiliated with, sponsored by or endorsed by Spedity'), блог freight-exchange-cost называет Teleroute, TIMOCOM, Trans.eu, Wtransnet и Cargopedia ('neither affiliated with nor sponsored by these companies'). Transporeon и CargoON в этих оговорках нет.",
      "quote": "Teleroute, TIMOCOM, Trans.eu, Wtransnet and Cargopedia are trademarks ... Spedity is neither affiliated with nor sponsored by these companies",
      "termsUrl": "https://spedity.com/en/terms-and-conditions",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "Spedity: 'does not resell subscriptions'",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "Не указано число; '53,000+ carriers' в маркетплейсе",
      "ratesVisible": "[—]",
      "price": "Оценки по блогу Spedity на 2026 (ежемесячно, без НДС): TIMOCOM ~€150-250, Teleroute ~€120-180, Trans.eu ~€99-159 (самооценка Spedity, 'official pricing is quote-based')",
      "evidence": "П"
    },
    "precedents": {
      "note": "Подключение: учётка пользователя, не партнёрство: 'Connect your active Teleroute licence', 'Connects ... with your TIMOCOM subscription', 'Pluggable into Spedity with an active licence' (карточка Trans.eu); блог: 'you connect the exchanges you already subscribe to (Teleroute, TIMOCOM, Trans.eu)'. Подвал страницы freight-exchange: Teleroute, TIMOCOM и Trans.eu 'not affiliated with, sponsored by or endorsed by Spedity'; блог добавляет Wtransnet и Cargopedia. Transporeon и CargoON названы только в сравнении конкурентов на итальянской странице тарифов, не как подключаемые биржи и не в оговорках об аффилированности. Упоминаний Spedity на страницах TIMOCOM/Trans.eu не найдено (поиск, В). TIMOCOM официально требует Partner Agreement для интеграции (П, api-integration-guide).",
      "evidence": "П"
    },
    "sources": [
      {
        "url": "https://www.spedity.com/en/freight-exchange/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "интеграции, цены, Van < 3.5t"
      },
      {
        "url": "https://www.spedity.com/en/blog/freight-exchange-cost/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "'neither affiliated nor sponsored' (Teleroute, TIMOCOM, Trans.eu, Wtransnet, Cargopedia), 'does not resell subscriptions', подключаемые биржи"
      },
      {
        "url": "https://www.spedity.com/piani-tariffari/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "Pro TMS da 60€ /6 mesi, FAQ da €90/anno, перевозчик 0€ /sempre, 'una piccola percentuale' с завершённой перевозки"
      },
      {
        "url": "https://spedity.com/en/terms-and-conditions",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "итальянский юридически главный; нет клаузул на английском"
      },
      {
        "url": "https://pro.spedity.com/api/doc",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "только заголовок 'API Spedity'"
      },
      {
        "url": "https://www.capterra.com/p/276398/Spedity/",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "листинг, PRO €49/мес по поиску"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Это агрегатор на лицензиях самого клиента, у API есть страница документации, но её содержимое не прочитано, как источник данных не подходит.",
    "note": "Перепроверено по сайту Spedity 2026-12-23. (1) Цена: 60 €/6 мес и 90 €/год это один тариф Pro TMS с двумя периодами оплаты (IT piani-tariffari и EN freight-exchange) [П]; «PRO €49 в месяц» на Capterra [В] другой источник, не сверен. (2) Подключаемые биржи: Teleroute, TIMOCOM и Trans.eu (карточка Trans.eu: 'Pluggable into Spedity with an active licence'), все по лицензии самого клиента; не аффилирована Spedity, по её словам, с Teleroute, TIMOCOM, Trans.eu (подвал) и ещё Wtransnet, Cargopedia (блог). Прежняя запись этого файла называла среди них Transporeon и CargoON и писала, что подключение Trans.eu не найдено: обе ошибки исправлены. (3) Перевозчику маркетплейс бесплатен; комиссия: IT «una piccola percentuale» с завершённой перевозки против EN «zero commission». (4) Условия: английская версия Terms клауз не содержит, юридически главная итальянская версия не прочитана, поэтому правил для перевозчика (в т. ч. про автоматизацию) установить не удалось."
  },
  {
    "id": "cargoboard",
    "serviceId": null,
    "name": "Cargoboard",
    "group": "заданная; цифровой экспедитор, API для отправителей",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "no",
      "modules": [
        "Price requests",
        "Quotation to order",
        "Place orders",
        "Invoices",
        "Barcode labels",
        "Track & Trace"
      ],
      "docsUrl": "https://docs.cargoboard.com/docs",
      "version": "[—]",
      "evidence": "П",
      "note": "API для клиентов-отправителей, не для поиска грузов перевозчиком."
    },
    "access": {
      "who": "Любой зарегистрированный клиент Cargoboard",
      "process": "Разработчик по онлайн-документации; тест-система",
      "fee": "Бесплатно: интерфейс и поддержка; платится фрахт",
      "minRequirements": "Аккаунт клиента",
      "sandbox": "'Test system' (страница)",
      "evidence": "П"
    },
    "tech": {
      "auth": "Email аккаунта + API key",
      "rateLimits": "[—]",
      "format": "[—] не указано на странице",
      "vanFilter": "[—] страница не говорит, поддерживаются ли vans/LTL/FTL",
      "regions": "[—]",
      "evidence": "П"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "[—] условия Cargoboard не читались",
      "quote": "[—]",
      "termsUrl": "https://cargoboard.com",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "[—] не указано в отчёте исследователя",
      "vanOffers": "[—] не указано в отчёте исследователя",
      "ratesVisible": "Цены по запросу котировки (API 'Automated price requests')",
      "price": "Без платы за интерфейс",
      "evidence": "П",
      "note": "Для агрегатора перевозчика не источник грузов; потенциально источник цен/подряда."
    },
    "precedents": {
      "note": "[—] не искал список партнёров.",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://cargoboard.com/?p=10703",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "модули API, доступ, бесплатно, docs link"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "API для отправителей (запросы цены, заказы, трекинг), поиска грузов для перевозчика в нём нет.",
    "note": "Расхождений между исследователями нет. Список партнёров не искали."
  },
  {
    "id": "lkw-walter",
    "serviceId": null,
    "name": "LKW WALTER (API для перевозчиков-партнёров)",
    "group": "заданная; экспедитор, API для своих транспортных партнёров",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "no",
      "modules": [
        "Transport order API: получение заказов в TMS",
        "Transport status update API",
        "Freight documents API"
      ],
      "docsUrl": "https://www.lkw-walter.com/uk/en/carrier/partnership/api/catalog",
      "version": "Transport order API 4.1.0 (новейшая; есть 3.0.0, 2.0.0, 1.0.0); status update и freight documents 4.1.0",
      "evidence": "П",
      "note": "Это канал для уже работающих партнёров: заказы приходят в TMS перевозчика, это не открытая биржа."
    },
    "access": {
      "who": "Только активный транспортный партнёр LKW WALTER",
      "process": "Запрос через своего менеджера по перевозкам; вопросы по почте с номером партнёра",
      "fee": "[—] не указано",
      "minRequirements": "Быть 'active transport partner'",
      "sandbox": "[—]",
      "evidence": "П"
    },
    "tech": {
      "auth": "[—] метод не описан на странице",
      "rateLimits": "[—]",
      "format": "Swagger UI на SwaggerHub",
      "vanFilter": "[—] не указано в отчёте исследователя",
      "regions": "Европа (LKW WALTER)",
      "evidence": "П"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "Страница API-каталога не содержит условий; ссылки на общие Terms of Use, Privacy Policy, Imprint (не читались)",
      "quote": "[—]",
      "termsUrl": "https://www.lkw-walter.com/uk/en/carrier/partnership/api/catalog",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—] не указано в отчёте исследователя",
      "vanOffers": "[—] не указано в отчёте исследователя",
      "ratesVisible": "[—] не указано в отчёте исследователя",
      "price": "[—] не указано в отчёте исследователя",
      "evidence": "—",
      "note": "Не источник доски предложений."
    },
    "precedents": {
      "note": "[—]",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.lkw-walter.com/uk/en/carrier/partnership/api/catalog",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "каталог API, доступ, версии"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Order API 4.1.0 доступен только действующим транспортным партнёрам и доставляет им их заказы, открытой доски нет.",
    "note": "Расхождений между исследователями нет. Условия использования не читались."
  },
  {
    "id": "eurosender",
    "serviceId": null,
    "name": "Eurosender",
    "group": "заданная; маркетплейс посылок и малых грузов, API для отправителей",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "no",
      "modules": [
        "Offers (цены)",
        "Booking",
        "Tracking",
        "Labels"
      ],
      "docsUrl": "[—] ссылки на документацию на странице нет; форма запроса /de/contact?topic=6&subTopic=19",
      "version": "[—]",
      "evidence": "П",
      "note": "API для отправителей (высокообъёмные клиенты); не для перевозчиков."
    },
    "access": {
      "who": "'allen registrierten Nutzern'; решение 'für Kunden mit hohen Volumina'",
      "process": "Регистрация, данные в dashboard; форма 'Erhalten Sie die Eurosender API'",
      "fee": "Бесплатно ('volkommen kostenlos')",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "П",
      "note": "Интеграции с маркетплейсами и e-commerce: 'Bald verfügbar'."
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "[—]",
      "regions": "Европа",
      "evidence": "П"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "[—] не читались",
      "quote": "[—]",
      "termsUrl": "https://www.eurosender.com",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "[—] не указано в отчёте исследователя",
      "vanOffers": "[—] не указано в отчёте исследователя",
      "ratesVisible": "[—] не указано в отчёте исследователя",
      "price": "[—] не указано в отчёте исследователя",
      "evidence": "—",
      "note": "Не источник грузов для перевозчиков. Программа для водителей: страница /en/partner 404; [—]."
    },
    "precedents": {
      "note": "[—]",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.eurosender.com/de/public-api",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "модули, бесплатный доступ, форма запроса"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "API для отправителей (цены, бронирование, трекинг) с высокими объёмами, для перевозчиков не заявлен.",
    "note": "Расхождений между исследователями нет. Страница /en/partner вернула 404."
  },
  {
    "id": "rahtis",
    "serviceId": null,
    "name": "RAHTIS",
    "group": "новая; Северная Европа, биржа express до 3,5 т",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "yes",
      "carrierSearch": "unknown",
      "modules": [
        "REST + webhooks (подписанные), OpenAPI",
        "Публикация заданий"
      ],
      "docsUrl": "https://www.rahtis.eu/en",
      "version": "[—]",
      "evidence": "П",
      "note": "Заявлено: API бесплатный, ключ создаётся в панели; документация по ссылке на сайте, не открывалась."
    },
    "access": {
      "who": "Перевозчики и отправители",
      "process": "Регистрация, ключ в dashboard",
      "fee": "Перевозчик: первое ТС бесплатно, дальше €14,90/мес за ТС; нет комиссии на заказах биржи; API бесплатно",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "П"
    },
    "tech": {
      "auth": "Ключ API",
      "rateLimits": "[—]",
      "format": "REST, OpenAPI, webhooks",
      "vanFilter": "Express deliveries 3,5 t · 26 t",
      "regions": "29 стран Европы",
      "evidence": "П"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "Terms of service и Platform rules существуют, текст не читал",
      "quote": "[—]",
      "termsUrl": "https://www.rahtis.eu/en",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "Объём не указан; 'пустая шапка' 40 ТС, 25 городов",
      "ratesVisible": "[—]",
      "price": "См. выше",
      "evidence": "П"
    },
    "precedents": {
      "note": "[—]",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.rahtis.eu/en",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "цены, API, 29 стран"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Заявлены бесплатный API с ключом в панели и express до 3,5 т, но поиск заданий для перевозчика в описании не подтверждён, документация и условия не читались.",
    "note": "Расхождений между исследователями нет. Страница прочитана по главной, документация и условия не открывались."
  },
  {
    "id": "carriby",
    "serviceId": null,
    "name": "Carriby (HTG Express)",
    "group": "новая; биржа для фургонов, ES",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "[—] публичных модулей API не найдено"
      ],
      "docsUrl": "[—]",
      "version": "[—]",
      "evidence": "—",
      "note": "[—] API в статье не упомянут; статья Eurotransport от 16.09.2020 (В). Сайт carriby.com не читал."
    },
    "access": {
      "who": "Перевозчики на малых ТС",
      "process": "Регистрация бесплатная",
      "fee": "Комиссия",
      "minRequirements": "[—]",
      "sandbox": "[—]",
      "evidence": "В"
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "Лёгкие и малые фургоны",
      "regions": "Европа",
      "evidence": "В"
    },
    "terms": {
      "automatedAccess": "unknown",
      "clause": "[—]",
      "quote": "[—]",
      "termsUrl": "[—] не указано в отчёте исследователя",
      "termsDate": "[—]",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "—"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—]",
      "ratesVisible": "[—]",
      "price": "Комиссионная модель",
      "evidence": "В",
      "note": "Статья 2020 года, актуальность не проверена."
    },
    "precedents": {
      "note": "[—]",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://www.eurotransport.de/logistik/spedition-und-logistik/frachtenboerse-carriby-plattform-fuer-kleintransporter-europa-htg-express-kep-europa/",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "статья 16.09.2020"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Единственный источник статья 2020 года, об API там не сказано, условий нет.",
    "note": "Расхождений между исследователями нет. Источник один (статья Eurotransport от 2020-09-16), актуальность не проверена."
  },
  {
    "id": "courier-net",
    "serviceId": null,
    "name": "courier.net",
    "group": "новая; DE биржа только для курьеров и экспресса",
    "verifiedAt": "2026-12-23",
    "api": {
      "exists": "unknown",
      "carrierSearch": "unknown",
      "modules": [
        "[—] публичных модулей API не найдено"
      ],
      "docsUrl": "[—]",
      "version": "[—]",
      "evidence": "—",
      "note": "[—] не искал глубоко: в AGB и в поиске API не найдено."
    },
    "access": {
      "who": "Только перевозчики экспресс/курьерских сервисов (AGB §2)",
      "process": "Регистрация; тест 3 месяца (главная) или 4 месяца (AGB) - расхождение",
      "fee": "Premium €59/мес (rates_neu) против €54 в тарифе 2018 (В/П разной даты)",
      "minRequirements": "Экспресс или курьер",
      "sandbox": "[—]",
      "evidence": "В"
    },
    "tech": {
      "auth": "[—]",
      "rateLimits": "[—]",
      "format": "[—]",
      "vanFilter": "[—]",
      "regions": "Германия/Европа",
      "evidence": "В"
    },
    "terms": {
      "automatedAccess": "silent",
      "clause": "AGB от 29.07.2010: упоминается только раздел 9 про передачу данных; о ботах и API нет",
      "quote": "Couriernet GmbH reserves the right to share personal details to external companies",
      "termsUrl": "https://courier.net/agb_neu.php?lang=en",
      "termsDate": "29.07.2010",
      "aiProcessing": "[—]",
      "resale": "[—]",
      "evidence": "П"
    },
    "data": {
      "freshness": "[—]",
      "vanOffers": "[—]",
      "ratesVisible": "[—]",
      "price": "см. access.fee",
      "evidence": "В"
    },
    "precedents": {
      "note": "[—]",
      "evidence": "—"
    },
    "sources": [
      {
        "url": "https://courier.net/agb_neu.php?lang=en",
        "readAt": "2026-12-23",
        "label": "П",
        "what": "AGB от 2010"
      },
      {
        "url": "https://webwiki.de/courier.net",
        "readAt": "2026-12-23",
        "label": "В",
        "what": "общее описание"
      }
    ],
    "suitability": 1,
    "suitabilityWhy": "Данных об API нет, AGB от 2010 года об автоматизации молчат, площадка только для курьеров и экспресса.",
    "note": "Тест: 3 месяца (главная) против 4 месяцев (AGB). Цена Premium: 59 € (rates_neu) против 54 € (тариф 2018). AGB датированы 29.07.2010."
  }
]);
