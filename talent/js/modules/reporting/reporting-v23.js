/* v23 reporting: report builder, saved templates, CSV/XLSX export, print-to-PDF.
   Demo-only: schedules are executed when the app is opened, not by a server. */
(function (root) {
  'use strict';

  const E = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => (typeof id === 'function' ? id(p || 'RPT') : (p || 'RPT') + '-' + Math.random().toString(36).slice(2, 8).toUpperCase());
  const now = () => new Date().toISOString();
  const btn = (label, onclick, cls = '') => `<button class="btn ${cls}" type="button" onclick="${onclick}">${E(label)}</button>`;
  const head = (title, subtitle, actions = '') => `<div class="hrow"><div><h2>${E(title)}</h2><div class="sub">${E(subtitle)}</div></div><div class="quick">${actions}</div></div>`;
  const field = (name, label, type = 'text', value = '', extra = '') => `<label class="v23-field"><span>${E(label)}</span><input class="field" name="${E(name)}" type="${E(type)}" value="${E(value)}" ${extra}></label>`;
  const select = (name, label, options, value = '') => `<label class="v23-field"><span>${E(label)}</span><select class="field" name="${E(name)}">${options.map(([v, t]) => `<option value="${E(v)}" ${String(v) === String(value) ? 'selected' : ''}>${E(t)}</option>`).join('')}</select></label>`;
  const val = (f, k) => f.elements[k]?.value?.trim() || '';
  const empty = text => `<div class="card v23-empty">${E(text)}</div>`;
  const fmtDate = v => {
    const d = new Date(v);
    return isNaN(d) ? '—' : d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const people = () => (typeof db !== 'undefined' && Array.isArray(db.people) ? db.people : []);
  const courses = () => (typeof db !== 'undefined' && Array.isArray(db.courses) ? db.courses : []);
  const enrollments = () => (typeof db !== 'undefined' && Array.isArray(db.enrollments) ? db.enrollments : []);
  const person = id => people().find(p => p.id === id);
  const course = id => courses().find(c => c.id === id);

  const SOURCES = {
    enrollments: {
      label: 'Назначения и прогресс',
      columns: [
        ['id', 'ID назначения'], ['employee', 'Сотрудник'], ['unit', 'Подразделение'], ['position', 'Должность'],
        ['course', 'Курс'], ['category', 'Тематика'], ['status', 'Статус'], ['progress', 'Прогресс, %'],
        ['due', 'Срок'], ['assignedAt', 'Назначено'], ['completedAt', 'Завершено'], ['source', 'Источник']
      ],
      default: ['id', 'employee', 'unit', 'course', 'status', 'progress', 'due'],
      dateField: 'due',
      rows() {
        return enrollments().map(e => {
          const p = person(e.employeeId) || {};
          const c = course(e.courseId) || {};
          return {
            id: e.id, employee: p.name || e.employeeId, unit: p.unit || '', position: p.position || '',
            course: c.title || e.courseId, category: c.category || '', status: e.status || '',
            progress: Number(e.progress || 0), due: e.due || '', assignedAt: e.assignedAt || '',
            completedAt: e.completedAt || '', source: e.source || ''
          };
        });
      }
    },
    people: {
      label: 'Сотрудники',
      columns: [
        ['id', 'ID'], ['name', 'ФИО'], ['unit', 'Подразделение'], ['position', 'Должность'],
        ['status', 'Статус'], ['start', 'Дата приёма'], ['location', 'Локация'], ['employment', 'Занятость'],
        ['manager', 'Руководитель'], ['personnelNumber', 'Табельный номер']
      ],
      default: ['id', 'name', 'unit', 'position', 'status', 'start'],
      dateField: 'start',
      rows() {
        return people().map(p => ({
          id: p.id, name: p.name || '', unit: p.unit || '', position: p.position || '',
          status: p.status || '', start: p.start || '', location: p.location || '',
          employment: p.employment || '', manager: p.manager || '', personnelNumber: p.personnelNumber || ''
        }));
      }
    },
    courses: {
      label: 'Курсы',
      columns: [
        ['id', 'ID'], ['title', 'Курс'], ['category', 'Тематика'], ['duration', 'Длительность'],
        ['required', 'Обязательный'], ['archived', 'Состояние'], ['assignments', 'Назначений'], ['completed', 'Завершено']
      ],
      default: ['id', 'title', 'category', 'duration', 'required', 'assignments'],
      dateField: '',
      rows() {
        return courses().map(c => {
          const all = enrollments().filter(e => e.courseId === c.id);
          return {
            id: c.id, title: c.title || '', category: c.category || '', duration: c.duration || '',
            required: c.required ? 'Да' : 'Нет', archived: c.archived ? 'Архив' : 'Действует',
            assignments: all.length, completed: all.filter(e => e.status === 'Завершено').length
          };
        });
      }
    },
    knowledge: {
      label: 'База знаний',
      columns: [['id', 'ID'], ['category', 'Категория'], ['title', 'Материал'], ['updated', 'Обновлён'], ['size', 'Символов']],
      default: ['id', 'category', 'title', 'updated', 'size'],
      dateField: 'updated',
      rows() {
        return (typeof db !== 'undefined' && Array.isArray(db.lmsKnowledge) ? db.lmsKnowledge : []).map(k => ({
          id: k.id, category: k.category || '', title: k.title || '', updated: k.updated || '', size: String(k.body || '').length
        }));
      }
    },
    tasks: {
      label: 'Задачи и согласования',
      columns: [['id', 'ID'], ['title', 'Задача'], ['owner', 'Ответственный'], ['kind', 'Тип'], ['status', 'Статус'], ['priority', 'Приоритет'], ['due', 'Срок'], ['relatedId', 'Связанный объект']],
      default: ['id', 'title', 'owner', 'status', 'priority', 'due'],
      dateField: 'due',
      rows() {
        return (typeof db !== 'undefined' && Array.isArray(db.tasks) ? db.tasks : []).map(t => ({
          id: t.id, title: t.title || '', owner: t.owner || '', kind: t.kind || '', status: t.status || '',
          priority: t.priority || '', due: t.due || '', relatedId: t.relatedId || ''
        }));
      }
    }
  };

  function ensure() {
    if (typeof db === 'undefined') return { version: 1, templates: [], runs: [] };
    if (!db.reportingV23) {
      db.reportingV23 = { version: 1, templates: [], runs: [] };
      if (typeof persist === 'function') persist();
    }
    db.reportingV23.templates ||= [];
    db.reportingV23.runs ||= [];
    return db.reportingV23;
  }

  let view = {
    source: 'enrollments',
    columns: SOURCES.enrollments.default.slice(),
    filters: { unit: '', status: '', course: '', query: '', from: '', to: '' },
    schedule: 'none',
    title: 'Назначения и прогресс'
  };

  function isAdmin() {
    return !root.FL20 || !root.FL20.currentWorkspace || root.FL20.currentWorkspace() === 'admin';
  }

  function filterRows(rows, f, source) {
    let out = rows;
    if (f.unit) out = out.filter(r => r.unit === f.unit);
    if (f.status) out = out.filter(r => String(r.status) === f.status);
    if (f.course) out = out.filter(r => r.course === f.course);
    if (f.query) {
      const q = f.query.toLocaleLowerCase('ru');
      out = out.filter(r => Object.values(r).join(' ').toLocaleLowerCase('ru').includes(q));
    }
    const dateField = SOURCES[source]?.dateField;
    if (dateField && (f.from || f.to)) {
      out = out.filter(r => {
        const raw = String(r[dateField] || '').slice(0, 10);
        if (!raw) return false;
        return (!f.from || raw >= f.from) && (!f.to || raw <= f.to);
      });
    }
    return out;
  }

  function current() {
    const src = SOURCES[view.source] || SOURCES.enrollments;
    const cols = view.columns.map(k => src.columns.find(c => c[0] === k)).filter(Boolean);
    const rows = filterRows(src.rows(), view.filters, view.source);
    return { src, cols, rows };
  }

  function tableHtml(cols, rows) {
    const headers = cols.map(c => c[1]);
    const items = rows.map(r => `<tr>${cols.map(c => `<td>${E(r[c[0]])}</td>`).join('')}</tr>`);
    if (typeof rows === 'function') return rows(headers, items);
    return `<table><thead><tr>${headers.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${items.join('')}</tbody></table>`;
  }

  function builderPage() {
    const src = SOURCES[view.source] || SOURCES.enrollments;
    const all = src.rows();
    const units = [...new Set(all.map(r => r.unit).filter(Boolean))].sort();
    const statuses = [...new Set(all.map(r => r.status).filter(Boolean))].sort();
    const courseNames = [...new Set(all.map(r => r.course).filter(Boolean))].sort();
    const cols = current().cols;
    const rows = current().rows;
    const preview = tableHtml(cols, rows.slice(0, 50));
    return head('Конструктор отчётов', 'Выберите источник, колонки и фильтры. Шаблон сохраняется локально.',
      btn('Мои отчёты', "FLReport.go('reportTemplates')") + btn('＋ Шаблон', 'FLReport.saveTemplateFromPage()', 'primary'))
      + `<div class="v23-report-layout">
        <form class="card v23-report-form" onsubmit="event.preventDefault();FLReport.apply(this)">
          ${field('title', 'Название отчёта', 'text', view.title, 'maxlength="120"')}
          ${select('source', 'Источник данных', Object.entries(SOURCES).map(([k, v]) => [k, v.label]), view.source)}
          <fieldset class="v23-cols"><legend>Колонки</legend>${src.columns.map(([k, label]) => `<label class="v23-check"><input type="checkbox" name="cols" value="${E(k)}" ${view.columns.includes(k) ? 'checked' : ''}> ${E(label)}</label>`).join('')}</fieldset>
          <fieldset class="v23-filters"><legend>Фильтры</legend>
            ${units.length ? select('unit', 'Подразделение', [['', 'Все подразделения'], ...units.map(u => [u, u])], view.filters.unit) : ''}
            ${statuses.length ? select('status', 'Статус', [['', 'Все статусы'], ...statuses.map(s => [s, s])], view.filters.status) : ''}
            ${courseNames.length ? select('course', 'Курс', [['', 'Все курсы'], ...courseNames.map(c => [c, c])], view.filters.course) : ''}
            ${field('from', 'Период с', 'date', view.filters.from)}
            ${field('to', 'Период по', 'date', view.filters.to)}
            ${field('query', 'Поиск по строкам', 'search', view.filters.query)}
          </fieldset>
          ${select('schedule', 'Расписание', [['none', 'Без расписания'], ['weekly', 'Еженедельно'], ['monthly', 'Ежемесячно']], view.schedule || 'none')}
          <div class="v23-form-actions">
            <button class="btn primary" type="submit">Обновить предпросмотр</button>
            ${btn('Экспорт CSV', 'FLReport.exportCurrent("csv")')}
            ${btn('Экспорт XLSX', 'FLReport.exportCurrent("xlsx")')}
            ${btn('Печать / PDF', 'FLReport.exportCurrent("pdf")')}
          </div>
        </form>
        <div class="v23-report-preview">
          <div class="v23-preview-head"><h3>${E(view.title || src.label)}</h3><span class="badge">${rows.length} строк</span></div>
          <div class="v23-no-grid">${preview}</div>
          <p class="tiny">Показаны первые 50 строк. Экспорт и печать используют все строки выборки.</p>
        </div>
      </div>`;
  }

  function readForm(f) {
    const source = val(f, 'source') || view.source;
    const columns = [...f.querySelectorAll('input[name="cols"]:checked')].map(x => x.value);
    return {
      title: val(f, 'title') || SOURCES[source].label,
      source,
      columns: columns.length ? columns : SOURCES[source].default.slice(),
      schedule: f.elements.schedule?.value || view.schedule || 'none',
      filters: {
        unit: f.elements.unit?.value || '', status: f.elements.status?.value || '',
        course: f.elements.course?.value || '', query: val(f, 'query'),
        from: val(f, 'from'), to: val(f, 'to')
      }
    };
  }

  function apply(f) {
    view = readForm(f);
    if (typeof renderContent === 'function') renderContent();
  }

  function setSource(source) {
    if (!SOURCES[source]) return;
    view.source = source;
    view.columns = SOURCES[source].default.slice();
    view.filters = { unit: '', status: '', course: '', query: '', from: '', to: '' };
    if (typeof renderContent === 'function') renderContent();
  }

  function dataFor(tpl) {
    const src = SOURCES[tpl.source] || SOURCES.enrollments;
    const cols = tpl.columns.map(k => src.columns.find(c => c[0] === k)).filter(Boolean);
    const rows = filterRows(src.rows(), tpl.filters || {}, tpl.source);
    return { cols, rows };
  }

  function fileName(tpl, ext) {
    const base = String(tpl.title || 'otchet').replace(/[^\wа-яёА-ЯЁ\- ]+/g, '').trim().replace(/\s+/g, '_') || 'otchet';
    return `FL_${base}_${new Date().toISOString().slice(0, 10)}.${ext}`;
  }

  function exportCurrent(kind) {
    const { cols, rows } = current();
    exportData({ title: view.title || 'Отчёт', cols, rows }, kind);
  }

  function exportData(tpl, kind) {
    const data = [tpl.cols.map(c => c[1]), ...tpl.rows.map(r => tpl.cols.map(c => r[c[0]]))];
    if (kind === 'csv') {
      downloadCSV(data, fileName(tpl, 'csv'));
      if (typeof toast === 'function') toast('CSV сформирован');
    } else if (kind === 'xlsx') {
      downloadBytes(xlsxBytes(data, tpl.title || 'Отчёт'), fileName(tpl, 'xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      if (typeof toast === 'function') toast('XLSX сформирован');
    } else {
      printData(tpl);
    }
  }

  function saveTemplateFromPage() {
    const f = document.querySelector('.v23-report-form');
    if (!f) return typeof toast === 'function' && toast('Откройте конструктор отчётов');
    const data = readForm(f);
    const schedule = f.elements.schedule?.value || 'none';
    const s = ensure();
    const tpl = {
      id: uid('RPT'), title: data.title, source: data.source, columns: data.columns, filters: data.filters,
      schedule, createdAt: now(), updatedAt: now(), nextRun: schedule === 'none' ? '' : nextRunFor(schedule)
    };
    s.templates.unshift(tpl);
    if (typeof persist === 'function') persist();
    if (typeof toast === 'function') toast('Шаблон сохранён');
    nav('reportTemplates');
  }

  function openTemplate(id) {
    const t = ensure().templates.find(x => x.id === id);
    if (!t) return;
    view = { source: t.source, columns: t.columns.slice(), filters: { ...t.filters }, schedule: t.schedule || 'none', title: t.title };
    nav('reportBuilder');
  }

  function removeTemplate(id) {
    if (typeof confirm === 'function' && !confirm('Удалить шаблон отчёта?')) return;
    const s = ensure();
    s.templates = s.templates.filter(x => x.id !== id);
    if (typeof persist === 'function') persist();
    if (typeof renderContent === 'function') renderContent();
  }

  function exportTemplate(id, kind) {
    const t = ensure().templates.find(x => x.id === id);
    if (!t) return;
    const { cols, rows } = dataFor(t);
    exportData({ title: t.title, cols, rows }, kind);
  }

  function nextRunFor(schedule) {
    const d = new Date();
    d.setDate(d.getDate() + (schedule === 'weekly' ? 7 : 30));
    return d.toISOString();
  }

  function runDueReports() {
    const s = ensure();
    let changed = false;
    for (const t of s.templates) {
      if (!t.schedule || t.schedule === 'none') continue;
      if (t.nextRun && t.nextRun > now()) continue;
      const { rows } = dataFor(t);
      s.runs.unshift({ id: uid('RUN'), templateId: t.id, title: t.title, at: now(), rows: rows.length, note: 'Сформирован при открытии приложения (без сервера)' });
      t.nextRun = nextRunFor(t.schedule);
      changed = true;
      if (root.FLSocial) root.FLSocial.notify(null, 'report', 'Отчёт по расписанию', `«${t.title}» сформирован: ${rows.length} строк.`, 'reportTemplates', `report:${t.id}:${t.nextRun}`);
    }
    if (s.runs.length > 100) s.runs = s.runs.slice(0, 100);
    if (changed && typeof persist === 'function') persist();
  }

  function templatesPage() {
    runDueReports();
    const s = ensure();
    const list = s.templates.slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const cards = list.map(t => `<article class="card v23-template">
      <div><h3>${E(t.title)}</h3><div class="tiny">${E(SOURCES[t.source]?.label || t.source)} · ${t.columns.length} колонок · ${t.schedule === 'none' ? 'без расписания' : (t.schedule === 'weekly' ? 'еженедельно' : 'ежемесячно')}</div>
      ${t.nextRun ? `<div class="tiny">Следующий запуск: ${E(fmtDate(t.nextRun))}</div>` : ''}</div>
      <div class="v23-actions">${btn('Открыть', `FLReport.openTemplate('${E(t.id)}')`)}${btn('CSV', `FLReport.exportTemplate('${E(t.id)}','csv')`)}${btn('XLSX', `FLReport.exportTemplate('${E(t.id)}','xlsx')`)}${btn('Удалить', `FLReport.removeTemplate('${E(t.id)}')`, 'danger')}</div>
    </article>`).join('');
    const runs = s.runs.slice(0, 20).map(r => `<tr><td>${E(fmtDate(r.at))}</td><td>${E(r.title)}</td><td>${r.rows}</td><td>${E(r.note)}</td></tr>`);
    return head('Мои отчёты', 'Сохранённые шаблоны и история запусков',
      btn('＋ Новый отчёт', "FLReport.go('reportBuilder')", 'primary'))
      + `<div class="v23-notice">Отчёты по расписанию формируются при открытии приложения. Фонового планировщика без сервера нет; это демонстрационный режим.</div>`
      + (cards || empty('Сохранённых шаблонов пока нет. Соберите отчёт в конструкторе и сохраните.'))
      + `<h3 class="v23-section-title">История запусков</h3>`
      + (runs.length ? rows(['Дата', 'Отчёт', 'Строк', 'Примечание'], runs) : empty('История пуста.'));
  }

  function page(route) {
    if (route === 'reportBuilder') return builderPage();
    if (route === 'reportTemplates') return templatesPage();
    return empty('Раздел не найден.');
  }

  function nav(route) {
    if (typeof go === 'function') go('talent', route);
  }

  /* ---------- export helpers ---------- */

  function csvCell(v) {
    let s = String(v ?? '');
    if (/^[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function downloadCSV(data, name) {
    const csv = '\uFEFF' + data.map(r => r.map(csvCell).join(';')).join('\r\n');
    downloadBytes(new TextEncoder().encode(csv), name, 'text/csv;charset=utf-8');
  }

  function downloadBytes(bytes, name, mime) {
    if (typeof document === 'undefined') return;
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printData(tpl) {
    if (typeof window === 'undefined') return;
    const esc = E;
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${esc(tpl.title)}</title>
      <style>body{font:13px/1.45 Arial,sans-serif;margin:24px;color:#111}h1{font-size:20px;margin:0 0 4px}p{color:#666;margin:0 0 16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f2f2f2}tr:nth-child(even) td{background:#fafafa}</style>
      </head><body><h1>${esc(tpl.title)}</h1><p>Сформировано ${esc(fmtDate(now()))} · строк: ${tpl.rows.length} · демо-данные</p>
      <table><thead><tr>${tpl.cols.map(c => `<th>${esc(c[1])}</th>`).join('')}</tr></thead>
      <tbody>${tpl.rows.map(r => `<tr>${tpl.cols.map(c => `<td>${esc(r[c[0]])}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <script>window.onload=()=>{window.print()}<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) return typeof toast === 'function' && toast('Разрешите всплывающие окна для печати');
    w.document.write(html);
    w.document.close();
  }

  /* ---------- minimal XLSX writer (store-only ZIP) ---------- */

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zipStore(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name);
      const data = f.data;
      const crc = crc32(data);
      const lh = new Uint8Array(30 + name.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x21, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      lh.set(name, 30);
      parts.push(lh, data);

      const cd = new Uint8Array(46 + name.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x21, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(name, 46);
      central.push(cd);
      offset += lh.length + data.length;
    }
    const cdSize = central.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    const out = new Uint8Array(offset + cdSize + 22);
    let p = 0;
    for (const part of parts) { out.set(part, p); p += part.length; }
    for (const c of central) { out.set(c, p); p += c.length; }
    out.set(eocd, p);
    return out;
  }

  function xlsxBytes(data, sheetName = 'Отчёт') {
    const enc = new TextEncoder();
    const clean = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
    const xml = s => clean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
    const col = i => {
      let s = '', n = i + 1;
      while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
      return s;
    };
    const sheetRows = data.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => `<c r="${col(ci)}${ri + 1}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`).join('')}</row>`).join('');
    const safeSheet = (clean(sheetName).replace(/[\\\/\?\*\[\]:]/g, ' ').trim().slice(0, 31) || 'Отчёт');
    const files = [
      {
        name: '[Content_Types].xml',
        data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
      },
      {
        name: '_rels/.rels',
        data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
      },
      {
        name: 'xl/workbook.xml',
        data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xml(safeSheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`)
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`)
      }
    ];
    return zipStore(files);
  }

  const api = {
    ensure, page, apply, setSource, saveTemplateFromPage, openTemplate, removeTemplate, exportTemplate,
    exportCurrent, runDueReports, xlsxBytes, _zipStore: zipStore,
    go(route) {
      if (!isAdmin()) return;
      nav(route);
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FLReport = api;

  if (typeof document === 'undefined' || typeof talent !== 'function') return;

  if (typeof talentSectionsById !== 'undefined') {
    for (const [id, title] of [['reportBuilder', 'Конструктор отчётов'], ['reportTemplates', 'Мои отчёты']]) {
      talentSectionsById.set(id, { title, label: title });
    }
  }

  const oldTalent = talent;
  talent = function (embedded = false) {
    if (!embedded && (state.tab === 'reportBuilder' || state.tab === 'reportTemplates')) return page(state.tab);
    return oldTalent(embedded);
  };
})(globalThis);
