/* Assessment & competency management v23 - Stage 1 (demo, LocalStorage). */
(function (root) {
  'use strict';

  var SCALE_360 = {
    id: 'behavior_0_3_na_v1',
    kind: 'behavior_frequency',
    label: 'Частотная шкала 180°/360°',
    values: [
      { value: 0, label: 'Никогда' },
      { value: 1, label: 'Редко' },
      { value: 2, label: 'Часто' },
      { value: 3, label: 'Всегда' },
      { value: null, label: 'Не могу оценить', na: true }
    ]
  };

  var WEIGHTS = {
    '360_with_subordinates': { manager: 0.4, peers: 0.3, subordinates: 0.3, self: 0 },
    '360_no_subordinates': { manager: 0.5, peers: 0.5, subordinates: 0, self: 0 },
    '180': { manager: 1, peers: 0, subordinates: 0, self: 0 }
  };
  var MIN_GROUP_RATERS = 3;

  function nowIso() { return new Date().toISOString(); }
  function uid(prefix) { return (prefix || 'AS') + '-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36); }
  function txt(v) { return v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); }
  function lower(v) { return txt(v).toLowerCase(); }
  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    var s = String(v).trim().replace(',', '.');
    if (!s) return null;
    var n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  function boolRu(v) {
    var s = lower(v);
    if (['да', 'yes', 'true', '1', 'y'].indexOf(s) >= 0) return true;
    if (['нет', 'no', 'false', '0', 'n'].indexOf(s) >= 0) return false;
    return null;
  }
  function arr(v) {
    if (Array.isArray(v)) return v.map(txt).filter(Boolean);
    return txt(v).split(/[\n;,]+/).map(txt).filter(Boolean);
  }
  function key() { return Array.prototype.slice.call(arguments).map(lower).join('||'); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function ensure(db) {
    if (!db.assessmentV23) {
      db.assessmentV23 = {
        version: 1,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        scales: [clone(SCALE_360)],
        imports: [],
        competencyLibrary: [],
        roleProfiles: [],
        behavioralQuestions: [],
        questionBank: { modules: [], contexts: [], tasks: [], closedKeys: [], branches: [], indicators: [], coverage: [] },
        conflicts: [],
        audit: []
      };
    }
    var a = db.assessmentV23;
    ['imports','competencyLibrary','roleProfiles','behavioralQuestions','conflicts','audit','scales'].forEach(function (k) { if (!Array.isArray(a[k])) a[k] = []; });
    a.questionBank = a.questionBank || {};
    ['modules','contexts','tasks','closedKeys','branches','indicators','coverage'].forEach(function (k) { if (!Array.isArray(a.questionBank[k])) a.questionBank[k] = []; });
    if (!a.scales.length) a.scales.push(clone(SCALE_360));
    return a;
  }

  function findSheet(book, wanted) {
    var names = (book.sheets || []).map(function (s) { return s.name; });
    var wantedLower = wanted.map(lower);
    for (var i = 0; i < names.length; i++) {
      if (wantedLower.indexOf(lower(names[i])) >= 0) return book.sheets[i];
    }
    // fuzzy contains
    for (i = 0; i < names.length; i++) {
      var n = lower(names[i]);
      for (var j = 0; j < wantedLower.length; j++) if (n.indexOf(wantedLower[j]) >= 0 || wantedLower[j].indexOf(n) >= 0) return book.sheets[i];
    }
    return null;
  }

  function rowsToObjects(sheet, headerRowIndex) {
    var idx = headerRowIndex == null ? 0 : headerRowIndex;
    var rows = (sheet.rows || []);
    if (!rows[idx]) return { headers: [], items: [] };
    var headers = rows[idx].map(function (h, i) { return txt(h) || ('col_' + (i + 1)); });
    var items = [];
    for (var r = idx + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      var obj = { __row: r + 1 };
      var any = false;
      for (var c = 0; c < headers.length; c++) {
        var val = row[c] == null ? '' : row[c];
        if (typeof val === 'string') val = val.trim();
        obj[headers[c]] = val;
        if (val !== '' && val !== null && val !== undefined) any = true;
      }
      if (any) items.push(obj);
    }
    return { headers: headers, items: items };
  }

  function headerIndex(sheet) {
    // detect first row that looks like a header: contains ID/Компетен/Должность/Вопрос etc
    var rows = sheet.rows || [];
    for (var i = 0; i < Math.min(rows.length, 5); i++) {
      var line = (rows[i] || []).map(lower).join(' | ');
      if (/id|компетен|должност|вопрос|профил|модул|контекст|задани|индикатор|ветк|ключ|параметр/.test(line)) return i;
    }
    return 0;
  }

  function byHeader(obj, names) {
    var keys = Object.keys(obj);
    for (var i = 0; i < names.length; i++) {
      var needle = lower(names[i]);
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        if (k === '__row') continue;
        if (lower(k) === needle) return obj[k];
      }
    }
    // contains
    for (i = 0; i < names.length; i++) {
      needle = lower(names[i]);
      for (j = 0; j < keys.length; j++) {
        k = keys[j]; if (k === '__row') continue;
        if (lower(k).indexOf(needle) >= 0) return obj[k];
      }
    }
    return '';
  }

  function pick(obj, aliases) { return byHeader(obj, aliases); }

  function normalizeCompetencyRow(obj, source, fileName, sheetName) {
    var id = txt(pick(obj, ['ID компетенции','competencyId','ID']));
    var name = txt(pick(obj, ['Компетенция','Название компетенции','Компетенция (имя)']));
    var category = txt(pick(obj, ['Категория']));
    var direction = txt(pick(obj, ['Направление']));
    var method = txt(pick(obj, ['Метод оценки','Метод оценки (процесс)']));
    var description = txt(pick(obj, ['Описание компетенции','Описание']));
    var levels = {};
    [0,1,2,3,4,5].forEach(function (n) {
      var v = txt(pick(obj, ['Уровень '+n,'Уровень '+n+' ']));
      if (v) levels[String(n)] = v;
    });
    if (!Object.keys(levels).length) {
      [1,2,3,4].forEach(function (n) { var v = txt(pick(obj, ['Уровень '+n])); if (v) levels[String(n)] = v; });
    }
    var indicators = [1,2,3,4,5,6].map(function (n) { return txt(pick(obj, ['Индикатор '+n,'Утверждение '+n])); }).filter(Boolean);
    return { competencyId:id, name:name, category:category, direction:direction, defaultMethod:method, description:description, levelDescriptions:levels, indicators:indicators, source:{fileName:fileName,sheet:sheetName,row:obj.__row,system:source} };
  }

  function normalizeRoleProfileRow(obj, source, fileName, sheetName) {
    return {
      profileId:'',
      position: txt(pick(obj, ['Должность','Должность / роль','Позиция'])),
      positionId:'',
      competencyId: txt(pick(obj, ['ID компетенции (проект)','ID компетенции','competencyId'])),
      competencyName: txt(pick(obj, ['Компетенция (имя)','Компетенция','Название компетенции'])),
      subcompetencyName: txt(pick(obj, ['Подкомпетенция','Подкомпетенция (исходная)'])),
      targetLevel: num(pick(obj, ['Требуемый уровень','Целевой уровень'])),
      targetSystem: txt(pick(obj, ['Целевая/ Опорная система','Целевая система'])),
      developmentMethod: txt(pick(obj, ['Метод развития','Методы развития'])),
      assessmentMethod: txt(pick(obj, ['Методы оценки','Метод оценки'])),
      matchStatus: txt(pick(obj, ['Статус сопоставления'])),
      source: { fileName:fileName, sheet:sheetName, row:obj.__row, system:source }
    };
  }

  function normalizeQuestionRow(obj, fileName, sheetName) {
    return {
      questionId: txt(pick(obj, ['ID вопроса','questionId'])),
      competencyId: txt(pick(obj, ['ID компетенции','competencyId'])),
      competencyName: txt(pick(obj, ['Компетенция'])),
      indicatorText: txt(pick(obj, ['Утверждение для оценки','Индикатор / утверждение'])),
      levelSource: txt(pick(obj, ['Источник описания','Источник уровня'])),
      expectedLevelDescription: txt(pick(obj, ['Исходное описание уровня (условно)','Описание уровня'])),
      self: boolRu(pick(obj, ['Самооценка'])),
      manager: boolRu(pick(obj, ['Руководитель'])),
      peers: boolRu(pick(obj, ['Коллеги'])),
      subordinates: boolRu(pick(obj, ['Подчинённые'])),
      minRaters: num(pick(obj, ['Условие публикации'])),
      focus: txt(pick(obj, ['Пример подтверждения'])),
      answerOptions: arr(pick(obj, ['Шкала ответов','Ответы'])),
      answerValues: arr(pick(obj, ['Коды ответов','Значения'])),
      note: txt(pick(obj, ['Примечание'])),
      source: { fileName:fileName, sheet:sheetName, row:obj.__row, system:'matrix' }
    };
  }

  function normalizeModuleRow(obj, fileName, sheetName) {
    return { moduleId: txt(pick(obj,['Модуль','ID модуля'])), group: txt(pick(obj,['Группа'])), casesOrNodes: txt(pick(obj,['Сценарии / узлы'])), taskCount: num(pick(obj,['Всего'])), expertCount: num(pick(obj,['Эксперт'])), agreed: txt(pick(obj,['HR согласование / статус','Статус'])), selectionRule: txt(pick(obj,['Правила выборки'])), source:{fileName:fileName,sheet:sheetName,row:obj.__row,system:'bank'} };
  }
  function normalizeContextRow(obj, fileName, sheetName) {
    return { contextId: txt(pick(obj,['ID группы','ID контекста','contextId'])), moduleId: txt(pick(obj,['Модуль','ID модуля'])), name: txt(pick(obj,['Название','Сценарий'])), position: txt(pick(obj,['Должность','Целевая должность'])), caseText: txt(pick(obj,['Исходные данные','Контекст / кейс','Кейс'])), taskType: txt(pick(obj,['Тип сценария','Тип'])), nodeIds: arr(pick(obj,['ID этапов','Узлы'])), comment: txt(pick(obj,['Примечание','Комментарий'])), source:{fileName:fileName,sheet:sheetName,row:obj.__row,system:'bank'} };
  }
  function normalizeTaskRow(obj, fileName, sheetName) {
    return { taskId: txt(pick(obj,['ID','ID задания','taskId'])), contextGroupId: txt(pick(obj,['Группа','ID группы','contextGroupId'])), moduleId: txt(pick(obj,['Модуль'])), competencyId: txt(pick(obj,['ID компетенции','competencyId'])), competencyName: txt(pick(obj,['Компетенция'])), targetLevel: num(pick(obj,['Уровень показателя','Уровень'])), indicatorId: txt(pick(obj,['ID индикатора','indicatorId'])), indicatorAction: txt(pick(obj,['Проверяемое действие','Индикатор'])), position: txt(pick(obj,['Целевая должность','Должность'])), type: txt(pick(obj,['Тип','Тип задания'])), prompt: txt(pick(obj,['Условие кандидата','Формулировка','Вопрос'])), correctAnswerId: txt(pick(obj,['Эталонный ответ (ID)','Правильный ответ'])), scoringMode: txt(pick(obj,['Проверка','Способ проверки'])), levelSource: txt(pick(obj,['Источник уровня'])), weight: num(pick(obj,['Макс. балл','Вес'])), rule: txt(pick(obj,['Правила проверки'])), source:{fileName:fileName,sheet:sheetName,row:obj.__row,system:'bank'} };
  }
  function normalizeKeyRow(obj, fileName, sheetName) {
    return { taskId: txt(pick(obj,['ID задания','taskId'])), type: txt(pick(obj,['Тип'])), answer: txt(pick(obj,['Ключ (кандидат)','Ключ','Ответ'])), rationale: txt(pick(obj,['Обоснование / пример'])), maxScore: num(pick(obj,['Макс. балл'])), rule: txt(pick(obj,['Правила проверки'])), source:{fileName:fileName,sheet:sheetName,row:obj.__row,system:'bank'} };
  }
  function normalizeBranchRow(obj, fileName, sheetName) {
    return { contextGroupId: txt(pick(obj,['Группа','ID группы'])), fromNode: txt(pick(obj,['Из узла'])), choice: txt(pick(obj,['Вариант ответа'])), toNode: txt(pick(obj,['Следующий узел'])), source:{fileName:fileName,sheet:sheetName,row:obj.__row,system:'bank'} };
  }
  function normalizeIndicatorRow(obj, fileName, sheetName) {
    return { indicatorId: txt(pick(obj,['ID индикатора','indicatorId'])), competencyId: txt(pick(obj,['ID компетенции','competencyId'])), competencyName: txt(pick(obj,['Компетенция'])), level: num(pick(obj,['Уровень'])), action: txt(pick(obj,['Проверяемое действие','Индикатор'])), sourceRef: txt(pick(obj,['Источник'])), description: txt(pick(obj,['Описание уровня индикатора'])), observability: txt(pick(obj,['Наблюдаемость'])), source:{fileName:fileName,sheet:sheetName,row:obj.__row,system:'bank'} };
  }

  function mergeById(existing, incoming, idField, conflicts, label, batchId) {
    var map = new Map(existing.map(function (x) { return [txt(x[idField]), x]; }));
    var stats = { added: 0, updated: 0, unchanged: 0, skipped: 0 };
    incoming.forEach(function (item) {
      var id = txt(item[idField]);
      if (!id) { stats.skipped++; conflicts.push({ type: 'missing_id', entity: label, row: item.source && item.source.row, message: 'Пустой ID', source: item.source, importBatchId: batchId, at: nowIso() }); return; }
      var prev = map.get(id);
      if (!prev) { map.set(id, item); stats.added++; return; }
      var prevCmp = Object.assign({}, prev); delete prevCmp.source; delete prevCmp.previousSource; delete prevCmp.updatedAt;
      var nextCmp = Object.assign({}, item); delete nextCmp.source;
      var changed = JSON.stringify(prevCmp) !== JSON.stringify(nextCmp);
      if (changed) {
        var prevName = txt(prev.name || prev.competencyName || prev.position || prev.prompt || prev.action || prev.indicatorText);
        var nextName = txt(item.name || item.competencyName || item.position || item.prompt || item.action || item.indicatorText);
        var identityMismatch = !!(prevName && nextName && lower(prevName) !== lower(nextName));
        conflicts.push({ type: identityMismatch ? 'id_conflict' : 'data_conflict', entity: label, id: id, message: (identityMismatch ? 'Один ID, разные данные' : 'Один ID, данные отличаются') + ': "' + (prevName||id) + '" vs "' + (nextName||id) + '". Автослияние не выполнено.', source: item.source, incoming: nextCmp, importBatchId: batchId, at: nowIso() });
        map.set(id, prev);
        stats.skipped++;
      } else {
        map.set(id, Object.assign({}, prev, { source: item.source || prev.source }));
        stats.unchanged++;
      }
    });
    return { list: Array.from(map.values()), stats: stats };
  }


  function isMatrixBook(book){
    var names=(book.sheets||[]).map(function(x){return lower(x.name);});
    return names.some(function(n){return n.indexOf('competency_library')>=0 || n.indexOf('role_profiles')>=0;});
  }
  function isBankBook(book){
    var names=(book.sheets||[]).map(function(x){return lower(x.name);});
    return names.some(function(n){return n.indexOf('контекст')>=0 || n.indexOf('задани')>=0 || n.indexOf('ветк')>=0 || n.indexOf('ключ')>=0;});
  }

  function parseSheet(sheet){
    var idx=headerIndex(sheet);
    return rowsToObjects(sheet, idx);
  }

  function importMatrixWorkbook(book, fileName) {
    var conflicts=[]; var stats={};
    var libSheet=findSheet(book,['Competency_Library','Компетенции']);
    var profileSheet=findSheet(book,['Role_Profiles','Профили должностей']);
    var qSheet=findSheet(book,['Вопросы_180_360','180_360','Вопросы 180_360']);
    var comp=[]; var profiles=[]; var questions=[];
    if (libSheet) {
      var parsed=parseSheet(libSheet);
      comp = parsed.items.map(function(r){ return normalizeCompetencyRow(r,'matrix',fileName,libSheet.name); })
        .filter(function(r){ return r.competencyId || r.name; });
    } else conflicts.push({type:'missing_sheet',entity:'competency_library',message:'Не найден лист Competency_Library/Компетенции',source:{fileName:fileName}});
    if (profileSheet) {
      parsed=parseSheet(profileSheet);
      profiles = parsed.items.map(function(r){ return normalizeRoleProfileRow(r,'matrix',fileName,profileSheet.name); })
        .filter(function(r){ return r.position || r.competencyId || r.competencyName; });
    } else conflicts.push({type:'missing_sheet',entity:'role_profiles',message:'Не найден лист Role_Profiles',source:{fileName:fileName}});
    if (qSheet) {
      parsed=parseSheet(qSheet);
      questions = parsed.items.map(function(r){ return normalizeQuestionRow(r,fileName,qSheet.name); })
        .filter(function(r){ return r.questionId || r.indicatorText; });
    }
    comp.forEach(function(c){ if(!c.competencyId) conflicts.push({type:'missing_id',entity:'competency',row:c.source.row,message:'Компетенция без ID: '+(c.name||'(без имени)'),source:c.source}); });
    questions.forEach(function(q){ if(!q.questionId) conflicts.push({type:'missing_id',entity:'question',row:q.source.row,message:'Вопрос 180/360 без ID',source:q.source}); });
    profiles.forEach(function(p){ if(!p.position) conflicts.push({type:'missing_field',entity:'role_profile',row:p.source.row,message:'Строка профиля без должности',source:p.source}); if(!p.competencyId && p.competencyName) conflicts.push({type:'unresolved_ref',entity:'role_profile',row:p.source.row,message:'Профиль без ID компетенции: '+p.competencyName,source:p.source}); });
    return {kind:'matrix', fileName:fileName, sheets:(book.sheets||[]).map(function(s){return s.name;}), competencies:comp, roleProfiles:profiles, questions:questions, conflicts:conflicts, stats:{}};
  }

  function importBankWorkbook(book, fileName) {
    var conflicts=[];
    var modulesSheet=findSheet(book,['Модули']);
    var ctxSheet=findSheet(book,['Контексты']);
    var taskSheet=findSheet(book,['Задания','Вопросник']);
    var keySheet=findSheet(book,['Ключи_закрыто','Ключи','Ключи_ответов']);
    var branchSheet=findSheet(book,['Ветки','Ветви']);
    var indSheet=findSheet(book,['Индикаторы']);
    var covSheet=findSheet(book,['Покрытие_74','Покрытие']);
    var qSheet=findSheet(book,['180_360','Вопросы_180_360']);
    function map(sheet, norm, reqIdField, entity){
      if(!sheet) return [];
      var parsed=parseSheet(sheet);
      return parsed.items.map(function(r){ return norm(r,fileName,sheet.name); }).filter(function(r){
        if(reqIdField && !txt(r[reqIdField])) { conflicts.push({type:'missing_id',entity:entity,row:r.source.row,message:'Пустой ID в '+entity,source:r.source}); return false; }
        return true;
      });
    }
    var modules=map(modulesSheet,normalizeModuleRow,'moduleId','module');
    var contexts=map(ctxSheet,normalizeContextRow,'contextId','context');
    var tasks=map(taskSheet,normalizeTaskRow,'taskId','task');
    var keys=map(keySheet,normalizeKeyRow,'taskId','answer_key');
    var branches=map(branchSheet,normalizeBranchRow,null,'branch');
    var indicators=map(indSheet,normalizeIndicatorRow,'indicatorId','indicator');
    var coverage=[];
    if(covSheet){ var parsed=parseSheet(covSheet); coverage = parsed.items.map(function(r){ return Object.assign({source:{fileName:fileName,sheet:covSheet.name,row:r.__row,system:'bank'}}, r); }); }
    var questions=[];
    if(qSheet){ parsed=parseSheet(qSheet); questions=parsed.items.map(function(r){ return normalizeQuestionRow(r,fileName,qSheet.name); }).filter(function(r){ if(!r.questionId){ conflicts.push({type:'missing_id',entity:'question',row:r.source.row,message:'Вопрос 180/360 без ID',source:r.source}); return false;} return true; }); }
    var taskIds=new Set(tasks.map(function(t){return t.taskId;}));
    keys.forEach(function(k){ if(k.taskId && !taskIds.has(k.taskId)) conflicts.push({type:'broken_ref',entity:'answer_key',id:k.taskId,message:'Ключ ссылается на отсутствующее задание '+k.taskId,source:k.source}); });
    var ctxIds=new Set(contexts.map(function(c){return c.contextId;}));
    tasks.forEach(function(t){ if(t.contextGroupId && !ctxIds.has(t.contextGroupId)) conflicts.push({type:'broken_ref',entity:'task',id:t.taskId,message:'Задание '+t.taskId+' ссылается на отсутствующую группу '+t.contextGroupId,source:t.source}); });
    var indIds=new Set(indicators.map(function(i){return i.indicatorId;}));
    tasks.forEach(function(t){ if(t.indicatorId && !indIds.has(t.indicatorId)) conflicts.push({type:'broken_ref',entity:'task',id:t.taskId,message:'Задание '+t.taskId+' ссылается на отсутствующий индикатор '+t.indicatorId,source:t.source}); });
    branches.forEach(function(b){ if(b.contextGroupId && !ctxIds.has(b.contextGroupId)) conflicts.push({type:'broken_ref',entity:'branch',id:b.contextGroupId,message:'Ветка ссылается на отсутствующую группу '+b.contextGroupId,source:b.source}); });
    if(!taskSheet) conflicts.push({type:'missing_sheet',entity:'tasks',message:'Не найден лист Задания/Вопросник',source:{fileName:fileName}});
    return {kind:'bank', fileName:fileName, sheets:(book.sheets||[]).map(function(s){return s.name;}), modules:modules, contexts:contexts, tasks:tasks, closedKeys:keys, branches:branches, indicators:indicators, coverage:coverage, questions:questions, conflicts:conflicts, stats:{}};
  }

  function detectAndImport(book, fileName) {
    if (isBankBook(book)) return importBankWorkbook(book, fileName);
    if (isMatrixBook(book)) return importMatrixWorkbook(book, fileName);
    var names=(book.sheets||[]).map(function(s){return lower(s.name);});
    if (names.some(function(n){return n.indexOf('вопрос')>=0 || n.indexOf('компет')>=0;})) return importMatrixWorkbook(book, fileName);
    return {kind:'unknown',fileName:fileName,sheets:names,conflicts:[{type:'unknown_format',message:'Не удалось определить тип файла (ожидается матрица компетенций или банк вопросов).',source:{fileName:fileName}}],stats:{}};
  }

  function applyImport(db, payload, meta) {
    var a = ensure(db);
    var batch = {
      importBatchId: uid('IMP'),
      importedAt: nowIso(),
      importedBy: meta && meta.importedBy || null,
      sourceFileName: payload.fileName,
      kind: payload.kind,
      sheets: payload.sheets || [],
      status: (payload.conflicts||[]).some(function(c){return c.type==='missing_id'||c.type==='id_conflict'||c.type==='unknown_format';}) ? 'imported_with_conflicts' : 'imported',
      stats: {},
      conflicts: payload.conflicts || []
    };
    var conflicts = a.conflicts || [];
    function pushConflicts(list){ (list||[]).forEach(function(c){ conflicts.push(Object.assign({importBatchId:batch.importBatchId,at:batch.importedAt}, c)); }); }
    pushConflicts(payload.conflicts);

    if (payload.kind === 'matrix') {
      var cRes = mergeById(a.competencyLibrary, payload.competencies||[], 'competencyId', conflicts, 'competency', batch.importBatchId);
      a.competencyLibrary = cRes.list;
      batch.stats.competencies = cRes.stats;

      var rpMap = new Map(a.roleProfiles.map(function(x){ return [key(x.position,x.competencyId||x.competencyName,x.subcompetencyName), x]; }));
      var rpStats={added:0,updated:0,unchanged:0,skipped:0};
      (payload.roleProfiles||[]).forEach(function(item){
        var k = key(item.position,item.competencyId||item.competencyName,item.subcompetencyName);
        if(!txt(item.position) || (!txt(item.competencyId) && !txt(item.competencyName))) { rpStats.skipped++; return; }
        var prev=rpMap.get(k);
        if(!prev){ rpMap.set(k,item); rpStats.added++; }
        else {
          var same = JSON.stringify(prev.targetLevel)===JSON.stringify(item.targetLevel) && txt(prev.assessmentMethod)===txt(item.assessmentMethod) && txt(prev.developmentMethod)===txt(item.developmentMethod);
          if(!same){ rpMap.set(k,Object.assign({},prev,item,{updatedAt:nowIso()})); rpStats.updated++; } else rpStats.unchanged++;
        }
      });
      a.roleProfiles = Array.from(rpMap.values());
      batch.stats.roleProfiles = rpStats;

      var qRes = mergeById(a.behavioralQuestions, payload.questions||[], 'questionId', conflicts, 'question_180_360', batch.importBatchId);
      a.behavioralQuestions = qRes.list;
      batch.stats.questions = qRes.stats;
    }

    if (payload.kind === 'bank') {
      var b=a.questionBank;
      var modRes=mergeById(b.modules,payload.modules||[],'moduleId',conflicts,'module', batch.importBatchId); b.modules=modRes.list; batch.stats.modules=modRes.stats;
      var ctxRes=mergeById(b.contexts,payload.contexts||[],'contextId',conflicts,'context', batch.importBatchId); b.contexts=ctxRes.list; batch.stats.contexts=ctxRes.stats;
      var tRes=mergeById(b.tasks,payload.tasks||[],'taskId',conflicts,'task', batch.importBatchId); b.tasks=tRes.list; batch.stats.tasks=tRes.stats;
      var kRes=mergeById(b.closedKeys,payload.closedKeys||[],'taskId',conflicts,'answer_key', batch.importBatchId); b.closedKeys=kRes.list; batch.stats.closedKeys=kRes.stats;
      var brMap=new Map(b.branches.map(function(x){return [key(x.contextGroupId,x.fromNode,x.choice,x.toNode),x];}));
      (payload.branches||[]).forEach(function(x){ brMap.set(key(x.contextGroupId,x.fromNode,x.choice,x.toNode),x); }); b.branches=Array.from(brMap.values()); batch.stats.branches={added:b.branches.length};
      var iRes=mergeById(b.indicators,payload.indicators||[],'indicatorId',conflicts,'indicator', batch.importBatchId); b.indicators=iRes.list; batch.stats.indicators=iRes.stats;
      var qRes2=mergeById(a.behavioralQuestions,payload.questions||[],'questionId',conflicts,'question_180_360', batch.importBatchId); a.behavioralQuestions=qRes2.list; batch.stats.questions=qRes2.stats;
      if(payload.coverage && payload.coverage.length) a.questionBank.coverage=payload.coverage;
    }

    var newConflicts = conflicts.filter(function(c){return c.importBatchId===batch.importBatchId;});
    if (newConflicts.some(function(c){return ['missing_id','id_conflict','data_conflict','unknown_format','broken_ref','missing_sheet','unresolved_ref'].indexOf(c.type)>=0;})) batch.status='imported_with_conflicts';
    batch.conflicts = newConflicts;
    a.imports.unshift(batch);
    a.conflicts = conflicts.slice(-500);
    a.updatedAt = nowIso();
    a.audit.unshift({at:a.updatedAt,action:'import',kind:payload.kind,fileName:payload.fileName,batchId:batch.importBatchId,by:batch.importedBy,status:batch.status});
    a.audit = a.audit.slice(0,200);
    return batch;
  }

  // ---- calculations (Stage 1 core) ----
  function normalizeBehaviorAnswer(v) {
    if (v === null || v === undefined || v === '') return null;
    var s = String(v).trim().toLowerCase();
    if (s === 'null' || s === 'n/a' || s === 'na' || s === 'не могу оценить' || s === 'не могу') return null;
    var n = Number(s.replace(',', '.'));
    if (!Number.isFinite(n)) return null;
    if (n < 0 || n > 3) return { invalid: true, value: v };
    return n;
  }

  function average(values) {
    var valid = values.filter(function (v) { return typeof v === 'number' && Number.isFinite(v); });
    if (!valid.length) return null;
    return valid.reduce(function (a, b) { return a + b; }, 0) / valid.length;
  }

  function evaluatorCompetencyScore(answerValues) {
    var normalized = [];
    for (var i=0;i<answerValues.length;i++) {
      var n = normalizeBehaviorAnswer(answerValues[i]);
      if (n && n.invalid) return { score: null, invalid: true };
      if (typeof n === 'number') normalized.push(n);
    }
    return { score: average(normalized), validCount: normalized.length, total: answerValues.length };
  }

  function groupScore(evaluatorScores) {
    var valid = evaluatorScores.filter(function (v) { return typeof v === 'number' && Number.isFinite(v); });
    return { score: average(valid), validCount: valid.length };
  }

  function calc360(competencyInput, opts) {
    opts = opts || {};
    var hasSubordinates = (competencyInput.subordinates && competencyInput.subordinates.length > 0);
    var mode = hasSubordinates ? '360_with_subordinates' : '360_no_subordinates';
    var weights = WEIGHTS[mode];
    var groups = ['manager','peers','subordinates','self'];
    var groupResults = {};
    groups.forEach(function (g) {
      var scores = (competencyInput[g] || []).filter(function(v){ return typeof v === 'number' && Number.isFinite(v); });
      groupResults[g] = { score: average(scores), validCount: scores.length };
    });
    var anonymousGroups = hasSubordinates ? ['peers','subordinates'] : ['peers'];
    anonymousGroups.forEach(function (g) {
      if (groupResults[g].validCount < MIN_GROUP_RATERS) {
        groupResults[g].published = false;
        groupResults[g].insufficient = true;
        groupResults[g].score = null;
      } else {
        groupResults[g].published = true;
        groupResults[g].insufficient = false;
      }
    });
    if (groupResults.manager.validCount < 1) {
      return { mode: mode, status: 'insufficient_data', reason: 'missing_manager', weights: weights, groups: groupResults, finalScore: null };
    }
    for (var i=0;i<anonymousGroups.length;i++) {
      var g = anonymousGroups[i];
      if (groupResults[g].insufficient) {
        return { mode: mode, status: 'insufficient_data', reason: 'insufficient_group_' + g, weights: weights, groups: groupResults, finalScore: null };
      }
    }
    var finalScore = 0;
    groups.forEach(function (g) {
      var w = weights[g] || 0;
      if (w === 0) return;
      finalScore += w * groupResults[g].score;
    });
    return { mode: mode, status: 'ok', weights: weights, groups: groupResults, finalScore: finalScore };
  }

  function calc180(managerEvaluatorScores) {
    var g = groupScore(managerEvaluatorScores || []);
    if (g.validCount < 1) return { mode:'180', status:'insufficient_data', reason:'missing_manager', finalScore:null, groups:{manager:g}};
    return { mode:'180', status:'ok', weights:WEIGHTS['180'], finalScore:g.score, groups:{manager:g, peers:{score:null,validCount:0}, subordinates:{score:null,validCount:0}, self:{score:null,validCount:0}} };
  }

  function summarize(db) {
    var a = ensure(db);
    return {
      competencies: a.competencyLibrary.length,
      roleProfiles: a.roleProfiles.length,
      questions: a.behavioralQuestions.length,
      modules: a.questionBank.modules.length,
      contexts: a.questionBank.contexts.length,
      tasks: a.questionBank.tasks.length,
      indicators: a.questionBank.indicators.length,
      imports: a.imports.length,
      conflicts: a.conflicts.length
    };
  }


  

  async function importFiles(fileList, db, meta) {
    var files = Array.from(fileList || []);
    var results = [];
    for (var i=0;i<files.length;i++) {
      var file = files[i];
      var book = await window.FLReadXlsxWorkbook(file);
      var payload = detectAndImport(book, file.name);
      var batch = applyImport(db, payload, meta || {});
      results.push({ fileName:file.name, kind:payload.kind, batch:batch, payload:payload });
    }
    return results;
  }

  function getConflicts(db, limit) {
    var a=ensure(db); return (a.conflicts||[]).slice(-(limit||100)).reverse();
  }
  function listCompetencies(db, query) {
    var a=ensure(db); var q=lower(query||'');
    return (a.competencyLibrary||[]).filter(function(c){
      if(!q) return true;
      return lower(c.competencyId+' '+c.name+' '+c.category+' '+c.direction+' '+c.description).indexOf(q)>=0;
    }).sort(function(x,y){ return txt(x.competencyId).localeCompare(txt(y.competencyId)) || txt(x.name).localeCompare(txt(y.name),'ru'); });
  }
  function listRoleProfiles(db, query) {
    var a=ensure(db); var q=lower(query||'');
    return (a.roleProfiles||[]).filter(function(r){
      if(!q) return true;
      return lower(r.position+' '+r.competencyId+' '+r.competencyName+' '+r.subcompetencyName+' '+r.assessmentMethod).indexOf(q)>=0;
    }).sort(function(x,y){ return txt(x.position).localeCompare(txt(y.position),'ru') || txt(x.competencyId||x.competencyName).localeCompare(txt(y.competencyId||y.competencyName),'ru'); });
  }
  function listQuestions(db, query) {
    var a=ensure(db); var q=lower(query||'');
    return (a.behavioralQuestions||[]).filter(function(r){
      if(!q) return true;
      return lower(r.questionId+' '+r.competencyId+' '+r.competencyName+' '+r.indicatorText).indexOf(q)>=0;
    }).sort(function(x,y){ return txt(x.competencyId).localeCompare(txt(y.competencyId)) || txt(x.questionId).localeCompare(txt(y.questionId)); });
  }

  var api = {
    SCALE_360: SCALE_360,
    WEIGHTS: WEIGHTS,
    MIN_GROUP_RATERS: MIN_GROUP_RATERS,
    ensure: ensure,
    detectAndImport: detectAndImport,
    applyImport: applyImport,
    importFiles: importFiles,
    summarize: summarize,
    getConflicts: getConflicts,
    listCompetencies: listCompetencies,
    listRoleProfiles: listRoleProfiles,
    listQuestions: listQuestions,
    normalizeBehaviorAnswer: normalizeBehaviorAnswer,
    evaluatorCompetencyScore: evaluatorCompetencyScore,
    groupScore: groupScore,
    calc360: calc360,
    calc180: calc180,
    _internal: { parseSheet: parseSheet, normalizeCompetencyRow: normalizeCompetencyRow, normalizeRoleProfileRow: normalizeRoleProfileRow, normalizeQuestionRow: normalizeQuestionRow, normalizeTaskRow: normalizeTaskRow, mergeById: mergeById }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FLAssessment = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
