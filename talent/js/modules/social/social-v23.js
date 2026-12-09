/* v23 social layer: notifications, news, course reviews, Q&A, points and badges.
   Demo-only: all records live in the same LocalStorage database. */
(function (root) {
  'use strict';

  const E = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => (typeof id === 'function' ? id(p || 'SOC') : (p || 'SOC') + '-' + Math.random().toString(36).slice(2, 8).toUpperCase());
  const now = () => new Date().toISOString();
  const iso = d => new Date(Date.now() + d * 86400000).toISOString();
  const people = () => (typeof db !== 'undefined' && Array.isArray(db.people) ? db.people : []);
  const activePeople = () => people().filter(p => p.status !== 'Уволен');
  const courses = () => (typeof db !== 'undefined' && Array.isArray(db.courses) ? db.courses : []);
  const enrollments = () => (typeof db !== 'undefined' && Array.isArray(db.enrollments) ? db.enrollments : []);
  const isAdmin = () => !root.FL20 || (root.FL20.currentWorkspace && root.FL20.currentWorkspace() === 'admin');
  const selfId = () => isAdmin() ? null : (root.FL20 && root.FL20.selfId ? root.FL20.selfId() : null) || activePeople()[0]?.id || null;
  const unitOf = id => people().find(p => p.id === id)?.unit || '';
  const nameOf = id => people().find(p => p.id === id)?.name || 'Сотрудник';
  const courseTitle = id => courses().find(c => c.id === id)?.title || 'Курс';
  const fmtDate = v => {
    const d = new Date(v);
    return isNaN(d) ? '—' : d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const btn = (label, onclick, cls = '') => `<button class="btn ${cls}" onclick="${onclick}">${E(label)}</button>`;
  const head = (title, subtitle, actions = '') => `<div class="hrow"><div><h2>${E(title)}</h2><div class="sub">${E(subtitle)}</div></div><div class="quick">${actions}</div></div>`;
  const empty = text => `<div class="card v23-empty">${E(text)}</div>`;
  const field = (name, label, type = 'text', value = '', extra = '') => `<label class="v23-field"><span>${E(label)}</span><input class="field" name="${E(name)}" type="${E(type)}" value="${E(value)}" ${extra}></label>`;
  const area = (name, label, value = '', extra = '') => `<label class="v23-field"><span>${E(label)}</span><textarea class="field" name="${E(name)}" ${extra}>${E(value)}</textarea></label>`;
  const select = (name, label, options, value = '') => `<label class="v23-field"><span>${E(label)}</span><select class="field" name="${E(name)}">${options.map(([v, t]) => `<option value="${E(v)}" ${String(v) === String(value) ? 'selected' : ''}>${E(t)}</option>`).join('')}</select></label>`;
  const val = (f, k) => f.elements[k]?.value?.trim() || '';
  const form = (handler, body, label = 'Сохранить') => `<form class="v23-form" onsubmit="event.preventDefault();FLSocial.${handler}(this)">${body}<div class="v23-form-actions"><button class="btn primary" type="submit">${E(label)}</button></div></form>`;

  const RULES = [
    { id: 'B-01', title: 'Первый шаг', icon: '🌱', type: 'courses', value: 1 },
    { id: 'B-02', title: 'Уверенный старт', icon: '🚀', type: 'courses', value: 3 },
    { id: 'B-03', title: 'Пятёрка', icon: '🏅', type: 'courses', value: 5 },
    { id: 'B-04', title: 'Марафонец', icon: '🏃', type: 'courses', value: 10 },
    { id: 'B-05', title: 'Сто баллов', icon: '💯', type: 'points', value: 100 },
    { id: 'B-06', title: 'Голос команды', icon: '💬', type: 'reviews', value: 3 },
    { id: 'B-07', title: 'Наставник', icon: '🧭', type: 'answers', value: 3 }
  ];
  const RULE_LABEL = { courses: 'курсов', points: 'баллов', reviews: 'отзывов', answers: 'ответов' };

  function defaultRules() { return RULES.map(r => ({ ...r })); }

  function seed() {
    const p = activePeople();
    const p1 = p[0], p2 = p[1] || p1, p3 = p[2] || p1;
    const c = courses().filter(x => !x.archived);
    const c1 = c[0], c2 = c[1] || c1;
    const done = enrollments().filter(e => e.status === 'Завершено');
    const reviews = done.slice(0, 3).map((e, i) => ({
      id: 'REV-' + (i + 1), courseId: e.courseId, employeeId: e.employeeId, at: iso(-6 + i),
      rating: 4 + (i % 2),
      text: ['Курс помог систематизировать знания.', 'Полезные примеры, но хотелось бы больше практики.', 'Понятная структура и хорошие чек-листы.'][i] || 'Полезный курс.',
      status: 'published'
    }));
    const questions = [
      { id: 'QST-001', courseId: c1?.id, employeeId: p2?.id, at: iso(-4), text: 'Как применять стандарт на практике, если партия смешанная?', status: 'answered', answer: 'Сначала разделите партию по признакам качества, затем оформите акт. Если сомневаетесь — пригласите ответственного за качество.', answeredBy: p1?.id, answeredAt: iso(-3) },
      { id: 'QST-002', courseId: c2?.id, employeeId: p3?.id, at: iso(-2), text: 'Будет ли продолжение курса?', status: 'open', answer: '', answeredBy: null, answeredAt: null }
    ];
    const news = [
      { id: 'NEWS-001', at: iso(-3), title: 'Стартовал сезон обучения', body: 'В календаре появились новые курсы и мероприятия. Проверьте свои назначения и ближайшие сроки.', audience: 'Все подразделения', status: 'published', pinned: true, banner: '🎓', author: 'HR-отдел', comments: [{ id: 'CMT-001', employeeId: p2?.id, author: p2?.name, at: iso(-2), text: 'Спасибо! Уже посмотрела календарь.' }] },
      { id: 'NEWS-002', at: iso(-1), title: 'Новые стандарты качества', body: 'Обновлён курс по приёмке свежей продукции. Если курс уже назначен, откройте новую версию в разделе «Моё обучение».', audience: 'Все подразделения', status: 'published', pinned: false, banner: '📦', author: 'Отдел качества', comments: [] },
      { id: 'NEWS-003', at: iso(-8), title: 'Итоги месяца', body: 'Команда продаж завершила 80% обязательных курсов. Спасибо за включённость!', audience: 'Продажи', status: 'published', pinned: false, banner: '🏆', author: 'HR-отдел', comments: [] }
    ];
    return { version: 1, notifications: [], news, reviews, questions, points: [], badges: [], badgeRules: defaultRules() };
  }

  function ensure() {
    if (typeof db === 'undefined') return seed();
    if (!db.socialV23) {
      db.socialV23 = db._flCleanDemoV23 ? {version:1,notifications:[],news:[],reviews:[],questions:[],points:[],badges:[],badgeRules:[]} : seed();
      if (typeof persist === 'function') persist();
    }
    const s = db.socialV23;
    s.notifications ||= [];
    s.news ||= [];
    s.reviews ||= [];
    s.questions ||= [];
    s.points ||= [];
    s.badges ||= [];
    s.badgeRules ||= defaultRules();
    return s;
  }

  function pushNotification(n) {
    const s = ensure();
    if (n.key && s.notifications.some(x => x.key === n.key && x.employeeId === (n.employeeId ?? null))) return null;
    const item = {
      id: uid('NTF'), at: n.at || now(), employeeId: n.employeeId ?? null,
      type: n.type || 'system', title: n.title || 'Уведомление', body: n.body || '',
      link: n.link || '', key: n.key || '', read: false, author: n.author || 'Система'
    };
    s.notifications.unshift(item);
    return item;
  }

  function notify(employeeId, type, title, body, link = '', key = '') {
    const item = pushNotification({ employeeId, type, title, body, link, key });
    if (item && typeof persist === 'function') persist();
    return item;
  }

  function manualPoints(empId) {
    return ensure().points.filter(p => p.employeeId === empId).reduce((a, b) => a + Number(b.amount || 0), 0);
  }

  function statsFor(empId) {
    const s = ensure();
    const completed = enrollments().filter(e => e.employeeId === empId && e.status === 'Завершено').length;
    const st = {
      courses: completed,
      points: completed * 10 + manualPoints(empId),
      reviews: s.reviews.filter(r => r.employeeId === empId).length,
      answers: s.questions.filter(q => q.answeredBy === empId).length
    };
    st.badges = s.badgeRules.filter(r => (st[r.type] ?? 0) >= r.value).length;
    return st;
  }

  function syncBadges(empId, write = true) {
    if (!empId) return false;
    const s = ensure();
    const st = statsFor(empId);
    let changed = false;
    for (const r of s.badgeRules) {
      const v = st[r.type] ?? 0;
      if (v >= r.value && !s.badges.some(b => b.employeeId === empId && b.ruleId === r.id)) {
        s.badges.push({ id: uid('BDG'), employeeId: empId, ruleId: r.id, at: now() });
        pushNotification({
          employeeId: empId, type: 'badge', title: 'Новый бейдж',
          body: `${r.icon} ${r.title}`, link: 'gamification', key: `badge:${empId}:${r.id}`
        });
        changed = true;
      }
    }
    if (changed && write && typeof persist === 'function') persist();
    return changed;
  }

  function sync() {
    const s = ensure();
    let changed = false;
    const me = selfId();
    if (me) {
      for (const e of enrollments()) {
        if (e.employeeId === me && e.status === 'Завершено') {
          const key = 'completed:' + e.id;
          if (!s.notifications.some(n => n.key === key && n.employeeId === e.employeeId)) {
            pushNotification({
              key, employeeId: e.employeeId, type: 'course', title: 'Курс завершён',
              body: `${courseTitle(e.courseId)} · +10 баллов`, link: 'gamification', at: e.completedAt || now()
            });
            changed = true;
          }
        } else if (e.due && e.status !== 'Отменено' && e.employeeId === me) {
          const days = Math.ceil((new Date(e.due + 'T12:00:00') - new Date()) / 86400000);
          if (days >= 0 && days <= 7) {
            const key = 'due:' + e.id + ':' + e.due;
            if (!s.notifications.some(n => n.key === key && n.employeeId === e.employeeId)) {
              pushNotification({
                key, employeeId: e.employeeId, type: 'due', title: 'Приближается срок',
                body: `${courseTitle(e.courseId)} — до ${e.due}`, link: 'learning', at: now()
              });
              changed = true;
            }
          }
        }
      }
      if (syncBadges(me, false)) changed = true;
    }
    if (changed && typeof persist === 'function') persist();
  }

  function visibleNews() {
    const s = ensure();
    const unit = isAdmin() ? null : unitOf(selfId());
    return s.news
      .filter(n => isAdmin() || (n.status === 'published' && (n.audience === 'Все подразделения' || n.audience === unit)))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.at).localeCompare(String(a.at)));
  }

  function visiblePeople() {
    if (typeof state !== 'undefined' && state.unit && state.unit !== 'Все подразделения') {
      return activePeople().filter(p => p.unit === state.unit);
    }
    if (isAdmin()) return activePeople();
    if (root.FL20 && root.FL20.currentWorkspace && root.FL20.currentWorkspace() === 'manager' && root.FL20Core && db.enterpriseV20?.relations) {
      return root.FL20Core.team(people(), db.enterpriseV20.relations, selfId()).filter(p => p.status !== 'Уволен');
    }
    const me = activePeople().find(p => p.id === selfId());
    return me ? [me] : [];
  }

  function leaderboardScope() {
    if (isAdmin()) return visiblePeople();
    if (root.FL20 && root.FL20.currentWorkspace && root.FL20.currentWorkspace() === 'manager') return visiblePeople();
    const unit = unitOf(selfId());
    return activePeople().filter(p => p.unit === unit);
  }

  function leaderboard() {
    const rows = leaderboardScope().map(p => ({ p, ...statsFor(p.id) })).sort((a, b) => b.points - a.points || a.p.name.localeCompare(b.p.name, 'ru'));
    let rank = 0, prev = null;
    return rows.map((r, i) => {
      if (prev === null || r.points !== prev) { rank = i + 1; prev = r.points; }
      return { ...r, rank };
    });
  }

  function badgeCard(rule, earned, st) {
    const v = st[rule.type] ?? 0;
    const pct = Math.min(100, Math.round(v / rule.value * 100));
    return `<div class="v23-badge ${earned ? 'earned' : 'locked'}">
      <div class="v23-badge-icon">${E(rule.icon)}</div>
      <strong>${E(rule.title)}</strong>
      <small>${earned ? 'Получен' : `${Math.min(v, rule.value)} / ${rule.value} ${RULE_LABEL[rule.type]}`}</small>
      ${earned ? '' : `<div class="track"><div class="fill" style="width:${pct}%"></div></div>`}
    </div>`;
  }

  function newsCard(n) {
    const comments = (n.comments || []).map(c => `<div class="v23-comment-item"><div><strong>${E(c.author || nameOf(c.employeeId))}</strong><span class="tiny">${E(fmtDate(c.at))}</span></div><p>${E(c.text)}</p></div>`).join('');
    const actions = isAdmin() ? `<div class="v23-actions">
      ${btn(n.status === 'published' ? 'В черновик' : 'Опубликовать', `FLSocial.toggleNews('${E(n.id)}')`)}
      ${btn('Изменить', `FLSocial.openNews('${E(n.id)}')`)}
      ${btn('Удалить', `FLSocial.removeNews('${E(n.id)}')`, 'danger')}
    </div>` : '';
    return `<article class="card v23-news ${n.pinned ? 'pinned' : ''}">
      <div class="v23-news-head">
        <div class="v23-banner">${E(n.banner || '📰')}</div>
        <div class="v23-news-title"><h2>${E(n.title)}</h2><div class="tiny">${E(fmtDate(n.at))} · ${E(n.author || 'HR')} · ${E(n.audience)}${n.status !== 'published' ? ' · черновик' : ''}</div></div>
        ${actions}
      </div>
      <p class="v23-news-body">${E(n.body)}</p>
      <div class="v23-comments">
        ${comments || '<p class="tiny">Комментариев пока нет.</p>'}
        <form class="v23-comment-form" onsubmit="event.preventDefault();FLSocial.addComment(this,'${E(n.id)}')">
          <input class="field" name="text" placeholder="Написать комментарий…" required maxlength="500">
          <button class="btn mini" type="submit">Отправить</button>
        </form>
      </div>
    </article>`;
  }

  function newsPage() {
    sync();
    const list = visibleNews();
    return head('Лента новостей', isAdmin() ? 'Новости, баннеры, черновики и комментарии' : 'Новости компании и обсуждение',
      isAdmin() ? btn('＋ Новость', 'FLSocial.openNews()', 'primary') : '')
      + (list.length ? list.map(newsCard).join('') : empty('Пока нет опубликованных новостей.'));
  }

  function notificationsPage() {
    sync();
    const s = ensure();
    const me = selfId();
    const list = isAdmin() ? s.notifications.slice() : s.notifications.filter(n => n.employeeId === me);
    const unread = list.filter(n => !n.read).length;
    const cards = list.slice(0, 100).map(n => `<article class="card v23-notification ${n.read ? '' : 'unread'} ${n.type}">
      <div class="v23-notification-head">
        <div><strong>${E(n.title)}</strong><div class="tiny">${E(fmtDate(n.at))} · ${E(n.author)}${isAdmin() && n.employeeId ? ' · ' + E(nameOf(n.employeeId)) : ''}</div></div>
        ${n.read ? '<span class="badge">Прочитано</span>' : `<button class="btn mini" onclick="FLSocial.markRead('${E(n.id)}')">Отметить прочитанным</button>`}
      </div>
      <p>${E(n.body)}</p>
      ${n.link ? `<button class="btn mini" onclick="FLSocial.openLink('${E(n.link)}')">Перейти →</button>` : ''}
    </article>`).join('');
    return head('Уведомления', isAdmin() ? 'Все системные и пользовательские уведомления' : `Непрочитанных: ${unread}`,
      isAdmin() ? btn('＋ Уведомление', 'FLSocial.openNotify()', 'primary') + btn('Прочитать все', 'FLSocial.markAllRead()') : btn('Прочитать все', 'FLSocial.markAllRead()'))
      + (cards || empty('Уведомлений пока нет.'));
  }

  function reviewsPage() {
    sync();
    const s = ensure();
    if (isAdmin()) {
      const list = s.reviews.slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
      const avg = list.length ? (list.reduce((n, r) => n + Number(r.rating || 0), 0) / list.length).toFixed(1) : '—';
      const byCourse = courses().map(c => {
        const rs = list.filter(r => r.courseId === c.id && r.status === 'published');
        return { c, n: rs.length, avg: rs.length ? (rs.reduce((x, r) => x + Number(r.rating || 0), 0) / rs.length).toFixed(1) : '—' };
      }).filter(x => x.n);
      return head('Отзывы о курсах', 'Средняя оценка, тексты и модерация')
        + `<div class="v23-kpis">
          <div class="card kpi"><div class="label">Отзывов</div><div class="value">${list.length}</div><div class="hint">Всего в системе</div></div>
          <div class="card kpi"><div class="label">Средняя оценка</div><div class="value">${avg}</div><div class="hint">По всем отзывам</div></div>
          <div class="card kpi"><div class="label">Курсов с отзывами</div><div class="value">${byCourse.length}</div><div class="hint">Из ${courses().length}</div></div>
        </div>`
        + `<div class="card v23-split"><div>${byCourse.map(x => `<div class="v23-bar-row"><span>${E(x.c.title)}</span><strong>${x.avg} · ${x.n}</strong></div>`).join('') || '<p class="tiny">Отзывов пока нет.</p>'}</div></div>`
        + rows(['Сотрудник', 'Курс', 'Оценка', 'Отзыв', 'Статус', 'Дата', 'Действие'], list.map(r => `<tr>
          <td>${E(nameOf(r.employeeId))}</td><td>${E(courseTitle(r.courseId))}</td>
          <td title="${Number(r.rating)} из 5">${'★'.repeat(Number(r.rating) || 0)}${'☆'.repeat(5 - (Number(r.rating) || 0))}</td>
          <td>${E(r.text || '—')}</td><td>${E(r.status === 'published' ? 'Опубликован' : 'Скрыт')}</td><td>${E(fmtDate(r.at))}</td>
          <td><button class="btn mini" onclick="FLSocial.toggleReview('${E(r.id)}')">${r.status === 'published' ? 'Скрыть' : 'Опубликовать'}</button> <button class="btn mini danger" onclick="FLSocial.removeReview('${E(r.id)}')">Удалить</button></td>
        </tr>`));
    }
    const me = selfId();
    const reviewed = new Set(s.reviews.filter(r => r.employeeId === me).map(r => r.courseId));
    const completed = enrollments().filter(e => e.employeeId === me && e.status === 'Завершено');
    const pending = completed.filter(e => !reviewed.has(e.courseId));
    const mine = s.reviews.filter(r => r.employeeId === me);
    return head('Мои отзывы', 'Отзыв можно оставить после завершения курса')
      + (pending.length ? `<h3 class="v23-section-title">Курсы без отзыва</h3>${pending.map(e => `<article class="card v23-review-form">
          <h3>${E(courseTitle(e.courseId))}</h3>
          ${form('saveReview', `<input type="hidden" name="courseId" value="${E(e.courseId)}">
            ${select('rating', 'Оценка', [['5', '★★★★★'], ['4', '★★★★☆'], ['3', '★★★☆☆'], ['2', '★★☆☆☆'], ['1', '★☆☆☆☆']], '5')}
            ${area('text', 'Комментарий', '', 'maxlength="800" placeholder="Что было полезно, чего не хватило?"')}`, 'Оставить отзыв')}
        </article>`).join('')}` : '')
      + `<h3 class="v23-section-title">Мои отзывы</h3>`
      + (mine.length ? mine.map(r => `<article class="card v23-review-item"><div class="v23-review-head"><strong>${E(courseTitle(r.courseId))}</strong><span>${'★'.repeat(Number(r.rating) || 0)}${'☆'.repeat(5 - (Number(r.rating) || 0))}</span></div><p>${E(r.text || '—')}</p><div class="tiny">${E(fmtDate(r.at))} · ${r.status === 'published' ? 'Опубликован' : 'Скрыт модератором'}</div></article>`).join('') : empty('Вы ещё не оставляли отзывов.'));
  }

  function questionsPage() {
    sync();
    const s = ensure();
    if (isAdmin()) {
      const list = s.questions.slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
      return head('Вопросы по курсам', 'Вопросы обучающихся и ответы авторов')
        + rows(['Сотрудник', 'Курс', 'Вопрос', 'Статус', 'Ответ', 'Дата', 'Действие'], list.map(q => `<tr>
          <td>${E(nameOf(q.employeeId))}</td><td>${E(courseTitle(q.courseId))}</td><td>${E(q.text)}</td>
          <td>${E(q.status === 'answered' ? 'Отвечен' : 'Открыт')}</td><td>${E(q.answer || '—')}</td><td>${E(fmtDate(q.at))}</td>
          <td><button class="btn mini" onclick="FLSocial.openAnswer('${E(q.id)}')">${q.status === 'answered' ? 'Изменить ответ' : 'Ответить'}</button></td>
        </tr>`));
    }
    const me = selfId();
    const mine = s.questions.filter(q => q.employeeId === me).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return head('Мои вопросы', 'Задайте вопрос по курсу — ответ появится в этом разделе')
      + `<article class="card v23-ask">${form('askQuestion', `${select('courseId', 'Курс', courses().filter(c => !c.archived).map(c => [c.id, c.title]))}${area('text', 'Вопрос', '', 'required maxlength="1000" placeholder="Что осталось непонятным?"')}`, 'Задать вопрос')}</article>`
      + (mine.length ? mine.map(q => `<article class="card v23-question"><div class="v23-question-head"><strong>${E(courseTitle(q.courseId))}</strong><span class="badge ${q.status === 'answered' ? '' : 'orange'}">${q.status === 'answered' ? 'Отвечен' : 'Открыт'}</span></div><p>${E(q.text)}</p>${q.answer ? `<div class="v23-answer"><strong>Ответ:</strong> ${E(q.answer)}<div class="tiny">${E(nameOf(q.answeredBy))} · ${E(fmtDate(q.answeredAt))}</div></div>` : '<p class="tiny">Ответа пока нет.</p>'}</article>`).join('') : empty('Вы ещё не задавали вопросов.'));
  }

  function gamificationPage() {
    sync();
    const s = ensure();
    const st = selfId() ? statsFor(selfId()) : null;
    if (isAdmin()) {
      const board = leaderboard();
      const totalPoints = activePeople().reduce((n, p) => n + statsFor(p.id).points, 0);
      const totalBadges = activePeople().reduce((n, p) => n + statsFor(p.id).badges, 0);
      return head('Геймификация', 'Баллы, бейджи и рейтинг сотрудников')
        + `<div class="v23-kpis">
          <div class="card kpi"><div class="label">Участников</div><div class="value">${board.length}</div><div class="hint">Активные сотрудники</div></div>
          <div class="card kpi"><div class="label">Баллов начислено</div><div class="value">${totalPoints}</div><div class="hint">Курсы + ручные начисления</div></div>
          <div class="card kpi"><div class="label">Бейджей выдано</div><div class="value">${totalBadges}</div><div class="hint">По правилам</div></div>
          <div class="card kpi"><div class="label">Правил</div><div class="value">${s.badgeRules.length}</div><div class="hint">Условия выдачи</div></div>
        </div>`
        + `<div class="v23-split">
          <article class="card"><h3>Начислить или списать баллы</h3>${form('awardPoints', `${select('employeeId', 'Сотрудник', activePeople().map(p => [p.id, p.name + ' · ' + p.unit]))}${field('amount', 'Баллы (+ / −)', 'number', '', 'step="1" required')}${field('reason', 'Основание', 'text', '', 'required maxlength="200"')}`, 'Применить')}</article>
          <article class="card"><h3>Правила бейджей</h3>${s.badgeRules.map(r => `<div class="v23-bar-row"><span>${E(r.icon)} ${E(r.title)}</span><strong>${r.value} ${E(RULE_LABEL[r.type])}</strong></div>`).join('')}</article>
        </div>`
        + `<h3 class="v23-section-title">Рейтинг</h3>`
        + rows(['#', 'Сотрудник', 'Подразделение', 'Баллы', 'Курсов', 'Бейджи'], board.map(r => `<tr><td>${r.rank}</td><td><strong>${E(r.p.name)}</strong></td><td>${E(r.p.unit)}</td><td>${r.points}</td><td>${r.courses}</td><td>${r.badges}</td></tr>`));
    }
    const board = leaderboard();
    const my = board.find(x => x.p.id === selfId());
    const earned = new Set(s.badges.filter(b => b.employeeId === selfId()).map(b => b.ruleId));
    return head('Мои достижения', 'Баллы, бейджи и место в рейтинге')
      + `<div class="v23-kpis">
        <div class="card kpi"><div class="label">Мои баллы</div><div class="value">${st.points}</div><div class="hint">10 за завершённый курс</div></div>
        <div class="card kpi"><div class="label">Место в рейтинге</div><div class="value">${my ? my.rank : '—'}</div><div class="hint">Из ${board.length} сотрудников</div></div>
        <div class="card kpi"><div class="label">Бейджи</div><div class="value">${earned.size}</div><div class="hint">Из ${s.badgeRules.length}</div></div>
        <div class="card kpi"><div class="label">Завершено курсов</div><div class="value">${st.courses}</div><div class="hint">В этом браузере</div></div>
      </div>`
      + `<h3 class="v23-section-title">Бейджи</h3><div class="v23-badges">${s.badgeRules.map(r => badgeCard(r, earned.has(r.id), st)).join('')}</div>`
      + `<h3 class="v23-section-title">Рейтинг подразделения</h3>`
      + rows(['#', 'Сотрудник', 'Баллы', 'Курсов', 'Бейджи'], board.map(r => `<tr class="${r.p.id === selfId() ? 'v23-me' : ''}"><td>${r.rank}</td><td>${E(r.p.name)}${r.p.id === selfId() ? ' · вы' : ''}</td><td>${r.points}</td><td>${r.courses}</td><td>${r.badges}</td></tr>`));
  }

  const PAGES = { news: newsPage, notifications: notificationsPage, reviews: reviewsPage, questions: questionsPage, gamification: gamificationPage };

  function page(route) {
    const fn = PAGES[route];
    return fn ? fn() : empty('Раздел не найден.');
  }

  function openNews(id) {
    if (!isAdmin()) return;
    const n = id ? ensure().news.find(x => x.id === id) : null;
    const audiences = ['Все подразделения', ...(typeof db !== 'undefined' && Array.isArray(db.units) ? db.units.map(u => u.name) : [])];
    if (typeof modal !== 'function') return;
    modal(n ? 'Редактирование новости' : 'Новая новость', `<form class="v23-form" onsubmit="event.preventDefault();FLSocial.saveNews(this,'${n ? E(n.id) : ''}')">
      ${field('title', 'Заголовок', 'text', n?.title || '', 'required maxlength="160"')}
      ${area('body', 'Текст', n?.body || '', 'required maxlength="2000"')}
      ${select('audience', 'Аудитория', audiences.map(a => [a, a]), n?.audience || 'Все подразделения')}
      ${select('status', 'Статус', [['published', 'Опубликована'], ['draft', 'Черновик']], n?.status || 'published')}
      ${field('banner', 'Эмодзи-баннер', 'text', n?.banner || '📰', 'maxlength="4"')}
      <label class="v23-check"><input type="checkbox" name="pinned" ${n?.pinned ? 'checked' : ''}> Закрепить сверху</label>
      <div class="v23-form-actions"><button class="btn primary" type="submit">Сохранить</button></div>
    </form>`);
  }

  function saveNews(f, id) {
    if (!isAdmin()) return;
    const title = val(f, 'title'), body = val(f, 'body');
    if (!title || !body) return typeof toast === 'function' && toast('Заполните заголовок и текст');
    const s = ensure();
    const data = {
      title, body, audience: val(f, 'audience') || 'Все подразделения',
      status: val(f, 'status') || 'published', pinned: !!f.elements.pinned?.checked,
      banner: val(f, 'banner') || '📰', author: 'HR-отдел', at: now()
    };
    if (id) {
      const n = s.news.find(x => x.id === id);
      if (!n) return;
      Object.assign(n, data);
    } else {
      const n = { id: uid('NEWS'), comments: [], ...data };
      s.news.unshift(n);
      if (n.status === 'published') {
        for (const p of activePeople()) {
          if (n.audience === 'Все подразделения' || p.unit === n.audience) {
            pushNotification({ employeeId: p.id, type: 'news', title: 'Новая новость', body: n.title, link: 'news', key: 'news:' + n.id + ':' + p.id });
          }
        }
      }
    }
    if (typeof persist === 'function') persist();
    if (typeof closeDrawer === 'function') closeDrawer();
    if (typeof renderContent === 'function') renderContent();
    if (typeof toast === 'function') toast(id ? 'Новость обновлена' : 'Новость опубликована');
  }

  function toggleNews(id) {
    if (!isAdmin()) return;
    const n = ensure().news.find(x => x.id === id);
    if (!n) return;
    n.status = n.status === 'published' ? 'draft' : 'published';
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function removeNews(id) {
    if (!isAdmin()) return;
    if (typeof confirm === 'function' && !confirm('Удалить новость и комментарии?')) return;
    const s = ensure();
    s.news = s.news.filter(n => n.id !== id);
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function addComment(f, id) {
    const text = val(f, 'text');
    if (!text) return;
    const n = ensure().news.find(x => x.id === id);
    if (!n) return;
    n.comments = n.comments || [];
    n.comments.push({ id: uid('CMT'), employeeId: selfId(), author: isAdmin() ? 'HR-отдел' : nameOf(selfId()), at: now(), text });
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function saveReview(f) {
    const courseId = val(f, 'courseId');
    const rating = Number(val(f, 'rating'));
    const text = val(f, 'text');
    if (!courseId || !(rating >= 1 && rating <= 5)) return typeof toast === 'function' && toast('Выберите оценку');
    const me = selfId();
    if (!me) return;
    const done = enrollments().some(e => e.employeeId === me && e.courseId === courseId && e.status === 'Завершено');
    if (!done && !isAdmin()) return typeof toast === 'function' && toast('Отзыв доступен после завершения курса');
    const s = ensure();
    const existing = s.reviews.find(r => r.employeeId === me && r.courseId === courseId);
    if (existing) Object.assign(existing, { rating, text, at: now(), status: 'published' });
    else s.reviews.push({ id: uid('REV'), courseId, employeeId: me, at: now(), rating, text, status: 'published' });
    pushNotification({ employeeId: null, type: 'review', title: 'Новый отзыв о курсе', body: `${nameOf(me)} · ${courseTitle(courseId)} · ${rating}/5`, link: 'reviews', key: `review:${me}:${courseId}:${now()}` });
    syncBadges(me, false);
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
    if (typeof toast === 'function') toast('Спасибо за отзыв');
  }

  function toggleReview(id) {
    if (!isAdmin()) return;
    const r = ensure().reviews.find(x => x.id === id);
    if (!r) return;
    r.status = r.status === 'published' ? 'hidden' : 'published';
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function removeReview(id) {
    if (!isAdmin()) return;
    if (typeof confirm === 'function' && !confirm('Удалить отзыв?')) return;
    const s = ensure();
    s.reviews = s.reviews.filter(r => r.id !== id);
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function askQuestion(f) {
    const courseId = val(f, 'courseId');
    const text = val(f, 'text');
    const me = selfId();
    if (!courseId || !text || !me) return typeof toast === 'function' && toast('Выберите курс и напишите вопрос');
    const q = { id: uid('QST'), courseId, employeeId: me, at: now(), text, status: 'open', answer: '', answeredBy: null, answeredAt: null };
    ensure().questions.unshift(q);
    pushNotification({ employeeId: null, type: 'question', title: 'Новый вопрос по курсу', body: `${nameOf(me)} · ${courseTitle(courseId)}`, link: 'questions', key: 'question:' + q.id });
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
    if (typeof toast === 'function') toast('Вопрос отправлен');
  }

  function openAnswer(id) {
    if (!isAdmin()) return;
    const q = ensure().questions.find(x => x.id === id);
    if (!q) return;
    if (typeof modal !== 'function') return;
    modal('Ответ на вопрос', `<div class="v23-question"><strong>${E(nameOf(q.employeeId))}</strong><p>${E(q.text)}</p><div class="tiny">${E(courseTitle(q.courseId))}</div></div>
      <form class="v23-form" onsubmit="event.preventDefault();FLSocial.saveAnswer(this,'${E(q.id)}')">
        ${area('answer', 'Ответ', q.answer || '', 'required maxlength="2000"')}
        <div class="v23-form-actions"><button class="btn primary" type="submit">Сохранить ответ</button></div>
      </form>`);
  }

  function saveAnswer(f, id) {
    if (!isAdmin()) return;
    const answer = val(f, 'answer');
    if (!answer) return;
    const q = ensure().questions.find(x => x.id === id);
    if (!q) return;
    q.answer = answer;
    q.answeredBy = selfId() || activePeople()[0]?.id || null;
    q.answeredAt = now();
    q.status = 'answered';
    pushNotification({ employeeId: q.employeeId, type: 'answer', title: 'Ответ на ваш вопрос', body: `${courseTitle(q.courseId)}: ${answer.slice(0, 140)}`, link: 'questions', key: 'answer:' + q.id + ':' + q.answeredAt });
    syncBadges(q.answeredBy, false);
    if (typeof persist === 'function') persist();
    if (typeof closeDrawer === 'function') closeDrawer();
    if (typeof renderContent === 'function') renderContent();
    if (typeof toast === 'function') toast('Ответ сохранён');
  }

  function openNotify() {
    if (!isAdmin()) return;
    if (typeof modal !== 'function') return;
    const audiences = ['Все сотрудники', ...(typeof db !== 'undefined' && Array.isArray(db.units) ? db.units.map(u => u.name) : []), ...activePeople().map(p => p.name)];
    modal('Новое уведомление', `<form class="v23-form" onsubmit="event.preventDefault();FLSocial.saveNotify(this)">
      ${select('audience', 'Получатели', audiences.map(a => [a, a]))}
      ${field('title', 'Заголовок', 'text', '', 'required maxlength="160"')}
      ${area('body', 'Текст', '', 'required maxlength="1000"')}
      <div class="v23-form-actions"><button class="btn primary" type="submit">Отправить</button></div>
    </form>`);
  }

  function saveNotify(f) {
    if (!isAdmin()) return;
    const title = val(f, 'title'), body = val(f, 'body'), audience = val(f, 'audience');
    if (!title || !body) return;
    const targets = audience === 'Все сотрудники' ? activePeople() : activePeople().filter(p => p.unit === audience || p.name === audience);
    for (const p of targets) {
      pushNotification({ employeeId: p.id, type: 'manual', title, body, link: '', key: `manual:${Date.now()}:${p.id}` });
    }
    if (typeof persist === 'function') persist();
    if (typeof closeDrawer === 'function') closeDrawer();
    if (typeof renderContent === 'function') renderContent();
    if (typeof toast === 'function') toast(`Уведомление отправлено: ${targets.length}`);
  }

  function markRead(id) {
    const n = ensure().notifications.find(x => x.id === id);
    if (!n) return;
    n.read = true;
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function markAllRead() {
    const me = selfId();
    for (const n of ensure().notifications) {
      if (isAdmin() || n.employeeId === me) n.read = true;
    }
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function awardPoints(f) {
    if (!isAdmin()) return;
    const empId = val(f, 'employeeId');
    const amount = Number(val(f, 'amount'));
    const reason = val(f, 'reason');
    if (!empId || !Number.isFinite(amount) || amount === 0 || !reason) return typeof toast === 'function' && toast('Заполните сотрудника, сумму и основание');
    ensure().points.push({ id: uid('PNT'), employeeId: empId, at: now(), amount, reason, source: 'manual' });
    pushNotification({ employeeId: empId, type: 'points', title: amount > 0 ? 'Начислены баллы' : 'Списаны баллы', body: `${amount > 0 ? '+' : ''}${amount} · ${reason}`, link: 'gamification', key: `points:${empId}:${Date.now()}` });
    syncBadges(empId, false);
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
    if (typeof toast === 'function') toast('Баллы обновлены');
  }

  function openLink(link) {
    if (typeof window === 'undefined') return;
    if (isAdmin() && typeof go === 'function') return go('talent', link);
    if (root.FL20 && root.FL20.page) return root.FL20.page(link);
  }

  function unreadCount() {
    const s = ensure();
    const me = selfId();
    return s.notifications.filter(n => !n.read && (isAdmin() ? n.employeeId == null : n.employeeId === me)).length;
  }

  function ensureBell() {
    if (typeof document === 'undefined') return;
    const topbar = document.querySelector('.topbar');
    if (!topbar || topbar.querySelector('.v23-bell')) return;
    const count = unreadCount();
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn mini v23-bell';
    b.title = 'Уведомления';
    b.setAttribute('aria-label', 'Уведомления');
    b.innerHTML = `🔔${count ? `<span class="v23-bell-count">${count}</span>` : ''}`;
    b.onclick = () => openLink('notifications');
    topbar.append(b);
  }

  const api = {
    ensure, seed, sync, page, notify, statsFor, leaderboard, unreadCount,
    openNews, saveNews, toggleNews, removeNews, addComment,
    saveReview, toggleReview, removeReview,
    askQuestion, openAnswer, saveAnswer,
    openNotify, saveNotify, markRead, markAllRead, awardPoints, openLink
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FLSocial = api;

  if (typeof document === 'undefined' || typeof talent !== 'function') return;

  if (typeof talentSectionsById !== 'undefined') {
    for (const [id, title] of [['news', 'Лента новостей'], ['notifications', 'Уведомления'], ['gamification', 'Геймификация'], ['reviews', 'Отзывы о курсах'], ['questions', 'Вопросы по курсам']]) {
      talentSectionsById.set(id, { title, label: title });
    }
  }

  const oldTalent = talent;
  talent = function (embedded = false) {
    if (!embedded && PAGES[state.tab]) return page(state.tab);
    return oldTalent(embedded);
  };

  const oldRender = renderContent;
  renderContent = function () {
    if (!isAdmin() && root.FL20 && root.FL20.currentTab) {
      const tab = root.FL20.currentTab();
      if (PAGES[tab]) {
        const main = document.querySelector('#main');
        if (main) {
          main.innerHTML = page(tab) + '<div class="footer">ДЕМО · данные локальные · без сервера</div>';
          if (typeof WorkspaceUI !== 'undefined') WorkspaceUI.finish();
          return;
        }
      }
    }
    return oldRender();
  };

  if (typeof WorkspaceUI !== 'undefined' && WorkspaceUI.finish) {
    const oldFinish = WorkspaceUI.finish;
    WorkspaceUI.finish = function () {
      oldFinish();
      ensureBell();
    };
  }

  if (document.querySelector('.topbar')) ensureBell();
})(globalThis);
