/* Presentation only. Route ids and business records belong to the existing modules. */
const WorkspaceUI = (() => {
  const admin = [
    ['Обзор', 'overview', [['overview','Обзор']]],
    ['Обучение', 'courses', [['courses','Курсы'],['scorm','SCORM'],['paths','Траектории'],['enrollments','Назначения'],['surveys','Опросы'],['knowledge','База знаний'],['materials','Материалы'],['archive','Архив'],['learner','Предпросмотр']]],
    ['Планирование', 'rules', [['v20calendar','Календарь'],['rules','Годовой план'],['needs','Потребности'],['assignmentRules','Правила назначения']]],
    ['Оценка', 'assessment', [['assessment','Оценки'],['testing','Тестирование'],['practice','Практическая аттестация'],['campaigns','Кампании'],['360','Оценка 360°'],['assessmentMaterials','Оценочные материалы']]],
    ['Развитие', 'idp', [['v20assessment','Компетенции'],['idp','ИПР'],['v20development','Планы по оценкам'],['onboarding','Адаптация'],['reserve','Кадровый резерв']]],
    ['Организация', 'people', [['people','Сотрудники'],['units','Подразделения'],['positions','Должности'],['managers','Руководители'],['inbox','Входящие'],['tasks','Задачи']]],
    ['Сообщество', 'news', [['news','Лента новостей'],['notifications','Уведомления'],['reviews','Отзывы о курсах'],['questions','Вопросы по курсам'],['gamification','Геймификация']]],
    ['Аналитика', 'advanced', [['advanced','Исполнение'],['matrix','Матрица обученности'],['heatmap','Тепловая карта'],['discipline','Дисциплина'],['problemCourses','Проблемные курсы'],['quizReport','Тестирование'],['activity','Активность'],['nps','NPS'],['csat','CSAT'],['effectiveness','Эффективность'],['reports','Отчёты'],['reportBuilder','Конструктор отчётов'],['reportTemplates','Мои отчёты']]],
    ['Бюджет', 'budget', [['budget','Обзор'],['plan','Планирование'],['request','Заявки'],['fact','Расходы'],['commitment','Обязательства'],['vendors','Провайдеры']]],
    ['Настройки', 'settings', [['settings','Системные параметры'],['v20accounts','Аккаунты и роли'],['directories','Справочники и импорт'],['backup','Резервное копирование']]]
  ];
  const manager = [
    ['Обзор','overview',[['home','Обзор']]],['Моя команда','people',[['team','Моя команда']]],
    ['Обучение','courses',[['learning','Обучение команды'],['practice','Проверка практики']]],
    ['Календарь','rules',[['calendar','Календарь']]],['Оценка','assessment',[['assessment','Оценка команды']]],
    ['Развитие','idp',[['development','ИПР команды']]],
    ['Сообщество','news',[['news','Лента новостей'],['notifications','Уведомления'],['gamification','Геймификация']]]
  ];
  const employee = [
    ['Главная','overview',[['home','Главная']]],['Моё обучение','courses',[['learning','Моё обучение']]],
    ['Мой календарь','rules',[['calendar','Мой календарь']]],['Моё развитие','idp',[['development','Мой план развития'],['assessment','Моя оценка']]],
    ['Мои опросы','assessment',[['surveys','Мои опросы']]],['Сертификаты','reports',[['certificates','Сертификаты']]],
    ['Сообщество','news',[['news','Лента новостей'],['notifications','Уведомления'],['reviews','Мои отзывы'],['questions','Мои вопросы'],['gamification','Мои достижения']]]
  ];
  const menus = {admin, manager, employee};
  const servicePages = new Set(['people','units','tasks','inbox']);
  const searchDisplayedValues = new Set(['positions','managers','activity','effectiveness','csat','nps','vendors','v20accounts','testing','v20calendar','v20assessment','v20development','campaigns']);
  const remembered = new Map();
  const pageState = new Map();
  let context;
  const key = () => `${context.account}:${context.workspace}:${context.route}`;
  const label = id => admin.flatMap(group => group[2]).find(([route]) => route === id)?.[1];
  const navigationButton = (route, text, active, icon='') => `<button type="button" class="${active?'active':''}" ${active?'aria-current="page"':''} title="${esc(text)}" data-route="${esc(route)}">${icon ? workspaceIcon(icon) : ''}<span>${esc(text)}</span></button>`;

  function Sidebar(groups, group, profile) {
    const buttons = groups.map(g => navigationButton(remembered.get(`${context.workspace}:${g[0]}`) || g[2][0][0],g[0],g===group,g[1]));
    const settings = context.workspace === 'admin' ? buttons.pop() : '';
    return `<aside id="sidebar" aria-label="Рабочие разделы"><div class="brand"><b>Фруктовая Лавка</b><button type="button" data-toggle aria-label="Свернуть или развернуть меню">☰</button></div>
      <nav class="primary-nav">${buttons.join('')}</nav><div class="sidebar-bottom">${settings}
      <details class="profile-menu"><summary title="Профиль пользователя">${workspaceIcon('people')}<span>Профиль</span></summary>${profile}</details></div></aside>`;
  }
  function Tabs(items, route) {
    return items.length < 2 ? '' : `<nav class="context-tabs" aria-label="Вкладки раздела">${items.map(([id,text])=>navigationButton(id,text,id===route)).join('')}</nav>`;
  }
  function AppShell(options) {
    context = options;
    const groups = menus[context.workspace];
    const group = groups.find(g => g[2].some(([id]) => id===context.route)) || groups[0];
    remembered.set(`${context.workspace}:${group[0]}`,context.route);
    const app = document.querySelector('#app');
    app.classList.toggle('collapsed',isTalentSidebarCollapsed());
    app.innerHTML = `${Sidebar(groups,group,options.profile())}<div class="layout"><header class="topbar"><button class="mobile-nav" data-toggle aria-label="Меню">☰</button>
      <h1>${esc(group[0])}</h1><span class="space-name">${({admin:'Администратор обучения',manager:'Руководитель',employee:'Сотрудник'})[context.workspace]}</span><small class="demo">ДЕМО</small></header>
      <div id="work-area">${Tabs(group[2],context.route)}<div id="S02"></div><main id="main"></main></div></div>`;
    app.onclick = event => {
      if (event.target.closest('.profile-menu summary')) {
        const panel = app.querySelector('.profile-menu');
        if (!panel.open) panel.querySelector('.v20-switch').outerHTML = options.profile();
      }
      if (event.target.closest('[data-toggle]')) {
        if (matchMedia('(max-width:760px)').matches) app.classList.toggle('menu-open');
        else localStorage.setItem(TALENT_SIDEBAR_KEY,app.classList.toggle('collapsed')?'1':'0');
        return;
      }
      const link = event.target.closest('[data-route]');
      if (!link) return;
      app.classList.remove('menu-open');
      const id = link.dataset.route;
      if (context.workspace !== 'admin') return FL20.page(id);
      servicePages.has(id) ? go(id) : go('talent',id);
    };
    app.classList.remove('menu-open');
    document.title = `${group[0]} · Фруктовая Лавка`;
  }
  function remember() {
    if (context) pageState.set(key(),{scroll:document.querySelector('#work-area')?.scrollTop || 0,query:state.query});
  }
  function restore() {
    const saved = pageState.get(key());
    if (saved) document.querySelector('#work-area').scrollTop = saved.scroll;
  }
  function FilterBar() {
    return `<div class="filter-bar"><input class="search field" aria-label="Поиск по разделу" placeholder="Поиск по разделу" value="${esc(state.query)}" oninput="setSearch(this.value)">
      <select class="field" aria-label="Подразделение" onchange="setUnit(this.value)">${unitOptions()}</select></div>`;
  }
  function finish() {
    if (!context) return;
    const main = document.querySelector('#main');
    if (context.workspace === 'admin') {
      const analytical = ['overview','heatmap','problemCourses','discipline'].includes(context.route);
      const localControls = ['advanced','reports','quizReport','settings','backup','news','notifications','reviews','questions','gamification','reportBuilder','reportTemplates'].includes(context.route);
      document.querySelector('#S02').innerHTML = analytical ? FLDashboard.filters() : localControls ? '' : FilterBar();
    }
    main.querySelectorAll('table').forEach((table,i) => {
      if (table.closest('#D07,#D08') || !table.tHead || table.querySelector('.v17-heat')) return;
      const columns = [...table.tHead.rows[0].cells].map(cell=>cell.textContent).join('|');
      const query=searchDisplayedValues.has(context.route)?document.querySelector('#S02 .search')?.value:'';
      DataGrid.mount(table,`${key()}:${i}:${columns}`,query);
    });
  }
  function openForm(trigger) {
    modal(esc(trigger.textContent),trigger.nextElementSibling.innerHTML);
  }
  function prepareDrawer() {
    const drawer=document.querySelector('.drawer');
    drawer.addEventListener('input',()=>drawer.dataset.dirty='true');
    drawer.querySelectorAll('button[onclick="closeDrawer()"]').forEach(button=>button.onclick=dismiss);
    const save=drawer.querySelector('form button[type=submit],form button.primary,.s1-form > button.primary');
    if (!save) return;
    const actions=document.createElement('footer');
    actions.className='drawer-actions';
    const cancel=drawer.querySelector('button[onclick="closeDrawer()"]')||document.createElement('button');
    cancel.type='button';cancel.textContent='Отменить';cancel.onclick=dismiss;
    save.after(actions);actions.append(cancel,save);
  }
  function canDismiss() {
    return !document.querySelector('.drawer[data-dirty=true]') || confirm('Закрыть без сохранения изменений?');
  }
  function dismiss() { if(canDismiss()) closeDrawer(); }
  return {AppShell, Sidebar, Tabs, FilterBar, finish, remember, restore, label, pageState, openForm, prepareDrawer, canDismiss, dismiss};
})();
