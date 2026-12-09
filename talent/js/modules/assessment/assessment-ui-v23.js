/* Presentation layer for Assessment v23. Uses only FLAssessment API and existing app shell helpers. */
(function (root) {
  'use strict';
  var A = root.FLAssessment;
  if (!A || typeof document === 'undefined') return;

  var PAGE_ID = 'assessmentMaterials';
  var view = { tab: 'overview', query: '', filters: {} };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function T(title, body) { return '<section class="card v20-section"><h2>' + esc(title) + '</h2>' + body + '</section>'; }
  function table(headers, rows) {
    return '<div class="tablewrap"><table><thead><tr>' + headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.map(function (row) { return '<tr>' + row.map(function (cell) { return '<td>' + (cell == null ? '' : cell) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + headers.length + '">Нет данных</td></tr>') +
      '</tbody></table></div>';
  }
  function fmt(v) { return v == null || v === '' ? '—' : esc(v); }
  function btn(label, onClick, cls) { return '<button type="button" class="btn ' + (cls || '') + '" onclick="' + esc(onClick) + '">' + esc(label) + '</button>'; }
  function toast(msg) { if (typeof root.toast === 'function') root.toast(msg); else console.warn(msg); }
  function reload() { if (typeof root.renderContent === 'function') root.renderContent(); }

  function searchBar(placeholder, oninput) {
    return '<input class="field" type="search" placeholder="' + esc(placeholder) + '" value="' + esc(view.query) + '" oninput="FLAssessmentUI.search(this.value)" aria-label="Поиск">';
  }

  function overviewPage() {
    var s = A.summarize(db);
    var metrics = [
      ['Компетенции', s.competencies], ['Профили должностей', s.roleProfiles], ['Вопросы 180°/360°', s.questions],
      ['Модули профоценки', s.modules], ['Задания банка', s.tasks], ['Импорты', s.imports], ['Конфликты', s.conflicts]
    ].map(function (x) { return '<div class="card v20-metric"><small>' + esc(x[0]) + '</small><strong>' + esc(x[1]) + '</strong></div>'; }).join('');
    var a = A.ensure(db);
    var authors = (a.imports || []).slice(0, 10).map(function (b) {
      return [fmt(b.importedAt), fmt(b.sourceFileName), fmt(b.kind), fmt(b.status), Object.keys(b.stats || {}).map(function (k) { var st = b.stats[k] || {}; return esc(k) + ':+' + esc(st.added || 0) + '/~' + esc(st.updated || 0); }).join(', ') || '—'];
    });
    return '<div class="v20-metrics">' + metrics + '</div>' +
      T('Загрузка оценочных материалов (Этап 1)',
        '<p>Два независимых источника: <b>общая матрица компетенций</b> (компетенции, профили должностей, утверждения 180°/360°) и <b>банк вопросов</b> (модули, контексты, задания, ключи, ветки, индикаторы). Файлы обрабатываются отдельно, связи — только по ID. Конфликты HR не разрешаются автоматически.</p>' +
        '<input type="file" accept=".xlsx" multiple onchange="FLAssessmentUI.upload(this.files)">' +
        '<p class="tiny">Демо: импорт идёт в LocalStorage. Для реальных кампаний требуется серверная auth/permissions/БД/аудит. ИИ не подключается.</p>') +
      T('Журнал импортов', table(['Дата', 'Файл', 'Тип', 'Статус', 'Изменения'], authors)) +
      T('Конфликты и QA', table(['Тип', 'Сущность', 'ID', 'Сообщение', 'Источник'], A.getConflicts(db, 30).map(function (c) {
        return [fmt(c.type), fmt(c.entity), fmt(c.id), fmt(c.message), fmt(c.source && (c.source.fileName + ':' + c.source.sheet + '!' + c.source.row))];
      })));
  }

  function competenciesPage() {
    var rows = A.listCompetencies(db, view.query).map(function (c) {
      return [fmt(c.competencyId), fmt(c.name), fmt(c.category), fmt(c.direction), fmt(c.defaultMethod), esc(c.description || '').slice(0, 160), fmt(c.source && c.source.fileName)];
    });
    return T('Реестр компетенций', '<p class="tiny">Источник — общая матрица. ID стабилен;的名称 не используется как первичный ключ.</p>' + searchBar('Поиск по ID, названию, категории, описанию', 'FLAssessmentUI.search(this.value)') + table(['ID', 'Компетенция', 'Категория', 'Направление', 'Метод', 'Описание', 'Файл'], rows));
  }

  function profilesPage() {
    var rows = A.listRoleProfiles(db, view.query).map(function (p) {
      return [fmt(p.position), fmt(p.competencyId), fmt(p.competencyName), fmt(p.subcompetencyName), fmt(p.targetLevel), fmt(p.assessmentMethod), fmt(p.developmentMethod), fmt(p.matchStatus)];
    });
    return T('Профили должностей / целевые уровни', '<p class="tiny">Целевые уровни подтягиваются из матрицы; уровень 1–4 из матрицы не смешивается с частотным баллом 0–3 из 180°/360°.</p>' + searchBar('Поиск по должности, компетенции, методу', 'FLAssessmentUI.search(this.value)') + table(['Должность', 'ID компетенции', 'Компетенция', 'Подкомпетенция', 'Цель', 'Метод оценки', 'Метод развития', 'Сопоставление'], rows));
  }

  function questionsPage() {
    var rows = A.listQuestions(db, view.query).map(function (q) {
      return [fmt(q.questionId), fmt(q.competencyId), fmt(q.competencyName), esc(q.indicatorText || '').slice(0, 180), fmt(q.self), fmt(q.manager), fmt(q.peers), fmt(q.subordinates), fmt(q.minRaters), fmt(q.source && q.source.fileName)];
    });
    return T('Утверждения 180°/360°', '<p class="tiny">Шкала ответов: Никогда=0, Редко=1, Часто=2, Всегда=3, «Не могу оценить»=NULL. NULL исключается, 0 учитывается.</p>' + searchBar('Поиск по ID, компетенции, утверждению', 'FLAssessmentUI.search(this.value)') + table(['ID вопроса', 'ID компетенции', 'Компетенция', 'Утверждение', 'Само', 'Рук.', 'Коллеги', 'Подч.', 'Мин.', 'Файл'], rows));
  }

  function bankPage() {
    var a = A.ensure(db);
    var b = a.questionBank;
    var modules = b.modules.map(function (m) { return [fmt(m.moduleId), fmt(m.group), fmt(m.taskCount), fmt(m.expertCount), fmt(m.agreed)]; });
    var tasks = b.tasks.filter(function (t) { return !view.query || String(t.taskId + t.competencyName + t.prompt).toLowerCase().indexOf(view.query.toLowerCase()) >= 0; }).slice(0, 120).map(function (t) {
      return [fmt(t.taskId), fmt(t.contextGroupId), fmt(t.competencyId), fmt(t.type), fmt(t.targetLevel), fmt(t.indicatorId), esc(t.prompt || '').slice(0, 140), fmt(t.scoringMode)];
    });
    return T('Банк вопросов профоценки',
      searchBar('Поиск по заданию, компетенция, тексту', 'FLAssessmentUI.search(this.value)') +
      '<h3>Модули</h3>' + table(['ID', 'Группа', 'Всего', 'Эксперт', 'Статус'], modules) +
      '<h3>Задания (' + b.tasks.length + ')</h3>' + table(['ID задания', 'Группа', 'ID компетенции', 'Тип', 'Уровень', 'Индикатор', 'Условие', 'Проверка'], tasks) +
      '<p class="tiny">Ключи, ветки и индикаторы импортируются в модель; выдача заданий и автопроверка появятся в следующем этапе. В демо ключи не выдаются до отправки.</p>');
  }

  function page(route) {
    if (route !== PAGE_ID) return null;
    if (!root.FL20 || !root.FL20.currentWorkspace || root.FL20.currentWorkspace() !== 'admin') {
      return T('Оценочные материалы', '<p>Раздел доступен администратору демо.</p>');
    }
    var tabs = [
      ['overview', 'Обзор и загрузка'], ['competencies', 'Компетенции'], ['profiles', 'Профили должностей'],
      ['questions', 'Вопросы 180°/360°'], ['bank', 'Банк профоценки']
    ];
    var body = '';
    if (view.tab === 'competencies') body = competenciesPage();
    else if (view.tab === 'profiles') body = profilesPage();
    else if (view.tab === 'questions') body = questionsPage();
    else if (view.tab === 'bank') body = bankPage();
    else body = overviewPage();
    return '<nav class="context-tabs">' + tabs.map(function (t) {
      return '<button type="button" class="' + (view.tab === t[0] ? 'active' : '') + '" onclick="FLAssessmentUI.tab(\'' + t[0] + '\')">' + esc(t[1]) + '</button>';
    }).join('') + '</nav>' + body;
  }

  var api = {
    page: page,
    tab: function (t) { view.tab = t; view.query = ''; reload(); },
    search: function (q) { view.query = q; reload(); },
    upload: async function (files) {
      try {
        if (!root.FL20 || root.FL20.currentWorkspace() !== 'admin') throw Error('Только администратор демо');
        var results = await A.importFiles(files, db, { importedBy: root.FL20 && root.FL20.accountId ? root.FL20.accountId() : null });
        if (typeof persist === 'function') persist();
        reload();
        toast('Импорт завершён: ' + results.map(function (r) { return r.fileName + ' (' + r.kind + ')'; }).join(', '));
      } catch (e) { toast('Ошибка импорта: ' + e.message); }
    },
    _test: { view: view }
  };
  root.FLAssessmentUI = api;

  if (typeof talentSectionsById !== 'undefined') talentSectionsById.set(PAGE_ID, { title: 'Оценочные материалы', label: 'Оценочные материалы' });
  if (typeof talent === 'function') {
    var oldTalent = talent;
    talent = function (embedded) {
      if (!embedded && state.tab === PAGE_ID) return page(PAGE_ID);
      return oldTalent(embedded);
    };
  }
})(globalThis);
