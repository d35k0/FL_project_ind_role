
// leadRole и checks — критерии внутреннего аудита, не элементы интерфейса.
const TALENT_SECTIONS = [
  {
    "id": "overview",
    "label": "Обзор",
    "title": "Обзор",
    "icon": "▦",
    "leadRole": "HR Analytics Lead",
    "purpose": "Контроль охвата, завершения, просрочек и замечаний",
    "checks": [
      "Сверять KPI с назначениями",
      "Открывать проблемные записи",
      "Не путать комментарий и задачу"
    ],
    "related": [
      "advanced",
      "reports"
    ]
  },
  {
    "id": "paths",
    "label": "Траектории",
    "title": "Траектории обучения",
    "icon": "⇢",
    "leadRole": "Learning Architect",
    "purpose": "Последовательности курсов с назначением по должностям и функциям",
    "checks": [
      "Создать траекторию из нескольких курсов",
      "Изменить порядок этапов",
      "Назначить сотруднику без дублей"
    ],
    "related": [
      "courses",
      "enrollments"
    ]
  },
  {
    "id": "courses",
    "label": "Курсы",
    "title": "Каталог курсов",
    "icon": "▤",
    "leadRole": "Instructional Designer",
    "purpose": "Единый каталог и параметры учебных курсов",
    "checks": [
      "Создать и отредактировать курс",
      "Опубликовать вопросы, пояснения и проходной балл",
      "Проверить связанные назначения"
    ],
    "related": [
      "paths",
      "enrollments"
    ]
  },
  {
    "id": "enrollments",
    "label": "Назначения",
    "title": "Назначения обучения",
    "icon": "☑",
    "leadRole": "LMS Administrator",
    "purpose": "Назначения, сроки и результаты прохождения",
    "checks": [
      "Назначить нескольким сотрудникам",
      "Открыть тест назначения и проверить историю попыток",
      "Проверить, что дубликаты исключены"
    ],
    "related": [
      "rules",
      "reports"
    ]
  },
  {
    "id": "onboarding",
    "label": "Адаптация",
    "title": "Адаптация 30 / 60 / 90",
    "icon": "♙",
    "leadRole": "Onboarding Manager",
    "purpose": "Адаптация 1/30/60/90 и контроль наставников",
    "checks": [
      "Выбрать наставника из сотрудников",
      "Сохранить контрольные точки и заметки",
      "Создать задачу по замечанию на Обзоре"
    ],
    "related": [
      "assessment",
      "idp"
    ]
  },
  {
    "id": "knowledge",
    "label": "База знаний",
    "title": "База знаний",
    "icon": "▥",
    "leadRole": "Knowledge Manager",
    "purpose": "Корпоративные инструкции и материалы",
    "checks": [
      "Создать и опубликовать материал",
      "Проверить редактирование и статус",
      "Найти статью по содержанию"
    ],
    "related": [
      "courses",
      "onboarding"
    ]
  },
  {
    "id": "assessment",
    "label": "Оценка",
    "title": "Оценка компетенций",
    "icon": "◇",
    "leadRole": "Assessment Specialist",
    "purpose": "Оценка компетенций и документирование результата",
    "checks": [
      "Выбрать оценщика из справочника",
      "Указать наблюдение и балл",
      "Создать ИПР по оценке"
    ],
    "related": [
      "idp",
      "360"
    ]
  },
  {
    "id": "idp",
    "label": "ИПР",
    "title": "Индивидуальные планы развития",
    "icon": "◎",
    "leadRole": "Talent Development Manager",
    "purpose": "Индивидуальные цели и действия развития",
    "checks": [
      "Привязать курс и срок",
      "Проверить прогресс выполнения",
      "Открыть связанные замечания"
    ],
    "related": [
      "assessment",
      "reserve"
    ]
  },
  {
    "id": "rules",
    "label": "Планирование обучения",
    "title": "Планирование обучения",
    "icon": "⚙",
    "leadRole": "Learning Planning Manager",
    "purpose": "Планирование обучения по периоду, аудитории и программе",
    "checks": [
      "Создать план и ответственного HR",
      "Утвердить план до запуска",
      "Сверить план-факт и отсутствие дублей"
    ],
    "related": [
      "enrollments",
      "reports"
    ]
  },
  {
    "id": "360",
    "label": "Оценка 360°",
    "title": "Оценка 360°",
    "icon": "◉",
    "leadRole": "Organizational Psychologist",
    "purpose": "Опросные циклы обратной связи и порог результатов",
    "checks": [
      "Выбрать аудиторию из списка",
      "Настроить срок и порог ответов",
      "Проверить ограничение демонстрационной анонимности"
    ],
    "related": [
      "assessment",
      "idp"
    ]
  },
  {
    "id": "reserve",
    "label": "Кадровый резерв",
    "title": "Кадровый резерв",
    "icon": "♧",
    "leadRole": "Succession Planning Expert",
    "purpose": "Кандидаты, готовность и развитие преемников",
    "checks": [
      "Выбрать сотрудника и наставника",
      "Оценить готовность к роли",
      "Зафиксировать решение"
    ],
    "related": [
      "idp",
      "360"
    ]
  },
  {
    "id": "scorm",
    "label": "SCORM",
    "title": "SCORM",
    "icon": "▣",
    "leadRole": "LMS Integration Engineer",
    "purpose": "Локальная инспекция ZIP-манифеста SCORM",
    "checks": [
      "Проверить пакет с imsmanifest.xml",
      "Проверить отсутствие манифеста",
      "Не считать инспектор SCORM-плеером"
    ],
    "related": [
      "courses",
      "knowledge"
    ]
  },
  {
    "id": "advanced",
    "label": "Расширенная аналитика",
    "title": "Расширенная аналитика",
    "icon": "▥",
    "leadRole": "People Analytics Engineer",
    "purpose": "Контроль результатов на основе фактов обучения",
    "checks": [
      "Сравнить KPI и реестры",
      "Проверить фильтр срока назначений",
      "Не трактовать данные как помесячную историю завершения"
    ],
    "related": [
      "reports",
      "overview"
    ]
  },
  {
    "id": "reports",
    "label": "Отчёты",
    "title": "Отчёты LMS",
    "icon": "▧",
    "leadRole": "HR Reporting Specialist",
    "purpose": "Рабочие реестры с фильтрами и CSV",
    "checks": [
      "Сверить попытки тестирования с карточкой назначения",
      "Проверить сортировку и страницы",
      "Выгрузить фильтрованную выборку в Excel"
    ],
    "related": [
      "advanced",
      "rules"
    ]
  }
];

const talentSectionsById = new Map(TALENT_SECTIONS.map(section => [section.id, section]));
