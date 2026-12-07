
/* Talent LMS v14 — Analytics and reporting over the shared local demo database. */
(function(){
'use strict';
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=id=>document.getElementById(id);
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const P=id=>(db.people||[]).find(p=>p.id===id);
const C=id=>(db.courses||[]).find(c=>c.id===id);
const percent=(n,d)=>FLAnalytics.percent(n,d)??0;
const clamp=n=>Math.max(0,Math.min(100,n));
const units=()=>['Все подразделения',...(db.units||[]).map(u=>u.name)];
let period='all',unit='Все подразделения',course='all',reportType='enrollments',status='all',query='',pageIndex=0,sort='name',descending=false;
const pageSize=25;
const opts=(items,current)=>items.map(([v,label])=>`<option value="${E(v)}" ${String(v)===String(current)?'selected':''}>${E(label)}</option>`).join('');
const year=()=>new Date().getFullYear();
function dateBounds(){const y=year(),m=new Date().getMonth();if(period==='all')return null;if(period==='year')return [`${y}-01-01`,`${y}-12-31`];if(period==='prevyear')return [`${y-1}-01-01`,`${y-1}-12-31`];if(period==='month'){const n=String(m+1).padStart(2,'0'),last=new Date(y,m+1,0).getDate();return [`${y}-${n}-01`,`${y}-${n}-${last}`]};if(period==='quarter'){const start=Math.floor(m/3)*3;return [`${y}-${String(start+1).padStart(2,'0')}-01`,`${y}-${String(start+3).padStart(2,'0')}-${new Date(y,start+3,0).getDate()}`]};return null}
function inPeriod(d){const b=dateBounds();return !b||!!d&&(d>=b[0]&&d<=b[1])}
const activePeople=()=>db.people.filter(p=>unit==='Все подразделения'||p.unit===unit);
const peopleIds=()=>new Set(activePeople().map(p=>p.id));
function enrollments(){const ids=peopleIds();return db.enrollments.filter(e=>ids.has(e.employeeId)&&e.status!=='Отменено'&&(course==='all'||e.courseId===course)&&inPeriod(e.due))}
const late=e=>FLAnalytics.status(e,today())==='late';
const completed=e=>FLAnalytics.status(e,today())==='done';
const prog=e=>clamp(Number(e.progress)||0);
const unitOf=e=>P(e.employeeId)?.unit||'Не указано';
function totals(){const ppl=activePeople(),ens=enrollments(),m=FLAnalytics.metrics(ppl,ens,today());return {ppl,ens,covered:m.covered,done:m.done,over:m.late,progress:ens.length?Math.round(ens.reduce((sum,e)=>sum+prog(e),0)/ens.length):0}};
function perUnit() {
  const rows = new Map(db.units.filter(u => unit === 'Все подразделения' || u.name === unit)
    .map(u => [u.name, {name: u.name, staff: 0, assign: 0, done: 0, late: 0, employees: new Set()}]));
  const employeeUnits = new Map();
  for (const employee of db.people) {
    const row = rows.get(employee.unit);
    if (!row) continue;
    row.staff++;
    employeeUnits.set(employee.id, row);
  }
  for (const enrollment of enrollments()) {
    const row = employeeUnits.get(enrollment.employeeId);
    if (!row) continue;
    if (completed(enrollment)) row.employees.add(enrollment.employeeId);
    row.assign++;
    if (completed(enrollment)) row.done++;
    if (late(enrollment)) row.late++;
  }
  return Array.from(rows.values(), ({employees, ...row}) => ({
    ...row, covered: employees.size, coverage: percent(employees.size, row.staff),
    completion: percent(row.done, row.assign)
  }));
}
function courses() {
  const rows = new Map(db.courses.filter(c => course === 'all' || c.id === course)
    .map(c => [c.id, {id: c.id, name: c.title, category: c.category || '—', assign: 0, done: 0, late: 0}]));
  for (const enrollment of enrollments()) {
    const row = rows.get(enrollment.courseId);
    if (!row) continue;
    row.assign++;
    if (completed(enrollment)) row.done++;
    if (late(enrollment)) row.late++;
  }
  return [...rows.values()].filter(row => row.assign || course !== 'all')
    .map(row => ({...row, rate: percent(row.done, row.assign)}));
}
const caption=()=>period==='all'?'Все назначения, включая записи без срока':`Назначения со сроком в выбранном периоде (${dateBounds()?.join(' — ')})`;
function controls(){return `<div class="s4-controls"><label>${state.tab==='reports' && reportType==='attempts' ? 'Период по дате попытки' : 'Период (по сроку назначения)'}<select class="field" onchange="s4Set('period',this.value)">${opts([['all','Всё время'],['month','Текущий месяц'],['quarter','Текущий квартал'],['year','Текущий год'],['prevyear','Прошлый год']],period)}</select></label><label>Подразделение<select class="field" onchange="s4Set('unit',this.value)">${opts(units().map(x=>[x,x]),unit)}</select></label><label>Курс<select class="field" onchange="s4Set('course',this.value)">${opts([['all','Все курсы'],...db.courses.map(c=>[c.id,c.title])],course)}</select></label></div>`}
function metric(label,value,extra){return `<div class="s4-metric"><span>${E(label)}</span><strong>${E(value)}</strong><small>${E(extra)}</small></div>`}
const bar=(n,variant='')=>`<div class="s4-progress" role="img" aria-label="${clamp(n)}%"><i class="${variant}" style="width:${clamp(n)}%"></i></div>`;
function analytics(){const t=totals(),u=perUnit(),cs=courses();const plans=(db.learningPlans||[]).filter(p=>(unit==='Все подразделения'||p.audience==='Все подразделения'||p.audience===unit)&&(!dateBounds()||!(p.end<dateBounds()[0]||p.start>dateBounds()[1])));return `<section class="s4-workspace" data-lms-tab="advanced"><div class="s4-intro"><p>Показатели обучения и развития на основе текущих записей LMS</p><button class="btn primary" onclick="s4Jump('reports')">Открыть отчёты →</button></div>${controls()}<div class="s4-context">${E(caption())}</div><div class="s4-metrics">${metric('Фактический охват',percent(t.covered,t.ppl.length)+'%',`${t.covered} из ${t.ppl.length} сотрудников`)}${metric('Завершено назначений',percent(t.done,t.ens.length)+'%',`${t.done} из ${t.ens.length} назначений`)}${metric('Просрочено',t.over,'Назначений с истёкшим сроком')}${metric('Средний прогресс',t.progress+'%','По выбранным назначениям')}</div><div class="s4-columns"><div class="s4-card"><div class="s4-card-title"><h2>Охват и завершение по подразделениям</h2><span>Доля сотрудников / доля назначений</span></div>${u.map(x=>`<div class="s4-unit-row"><div><strong>${E(x.name)}</strong><small>${x.covered}/${x.staff} сотрудников · ${x.done}/${x.assign} назначений</small></div><div><span>Охват ${x.coverage}%</span>${bar(x.coverage)}</div><div><span>Завершено ${x.completion}%</span>${bar(x.completion,'s4-soft')}</div></div>`).join('')||'<p class="s4-empty">Нет данных по выбранному подразделению.</p>'}</div><div class="s4-card"><div class="s4-card-title"><h2>Контроль сроков</h2><span>Что требует реакции</span></div><div class="s4-risk"><strong>${t.over}</strong><span>Просроченных назначений</span></div><div class="s4-risk-list">${t.ens.filter(late).slice(0,7).map(e=>`<div><div><b>${E(P(e.employeeId)?.name||'Сотрудник не найден')}</b><small>${E(C(e.courseId)?.title||'Курс не найден')}</small></div><span>${E(e.due)}</span></div>`).join('')||'<p class="s4-empty">В текущей выборке нет просроченных назначений.</p>'}</div><button class="btn" onclick="s4SetReport('overdue')">Открыть список просроченных →</button></div></div><div class="s4-columns"><div class="s4-card"><div class="s4-card-title"><h2>Результативность курсов</h2><span>Завершено / назначено</span></div><div class="s4-table-scroll"><table class="s4-table"><thead><tr><th>Курс</th><th>Назначено</th><th>Завершено</th><th>Доля</th></tr></thead><tbody>${cs.sort((a,b)=>b.assign-a.assign).slice(0,12).map(c=>`<tr><td>${E(c.name)}</td><td>${c.assign}</td><td>${c.done}</td><td><div class="s4-inlinebar">${bar(c.rate)}<span>${c.rate}%</span></div></td></tr>`).join('')||'<tr><td colspan="4">Нет назначений в выбранном периоде</td></tr>'}</tbody></table></div></div><div class="s4-card"><div class="s4-card-title"><h2>Планирование и развитие</h2><span>Текущая локальная база</span></div><div class="s4-mini-facts">${metric('Планы обучения',plans.length,'Пересекают выбранный период')}${metric('Планы в работе',plans.filter(x=>x.status==='В работе').length,'Статус «В работе»')}${metric('ИПР', (db.lmsPlans||[]).filter(x=>peopleIds().has(x.employeeId)).length,'По выбранным сотрудникам')}${metric('Оценки компетенций',(db.lmsAssessments||[]).filter(x=>peopleIds().has(x.employeeId)).length,'По выбранным сотрудникам')}</div><p class="s4-footnote">Период для планов определяется пересечением дат начала и окончания; ИПР и оценки показаны за всё время.</p></div></div><p class="s4-disclaimer">Методика: охват — уникальные сотрудники с завершённым назначением / сотрудники подразделения; завершение — назначения со статусом «Завершено» / все назначения. Период фильтрует дату <b>планового срока</b>, а не дату фактического прохождения. В демобазе нет надёжной истории завершений, поэтому динамика по месяцам не рассчитывается.</p></section>`}
function rowData(){const ids=peopleIds(),ens=enrollments();switch(reportType){
case 'attempts': {
  const rows = [];
  for (const enrollment of db.enrollments) {
    if (!ids.has(enrollment.employeeId) || (course !== 'all' && enrollment.courseId !== course)) continue;
    for (const attempt of enrollment.quizAttempts || []) {
      const date = new Date(attempt.at);
      if (!inPeriod(date.toLocaleDateString('sv-SE'))) continue;
      rows.push([P(enrollment.employeeId)?.name || '—', unitOf(enrollment), C(enrollment.courseId)?.title || '—',
        attempt.at, attempt.version, attempt.correct, attempt.total, attempt.score, attempt.threshold, attempt.passed ? 'Сдан' : 'Не сдан']);
    }
  }
  return {headers:['Сотрудник','Подразделение','Курс','Дата попытки (UTC)','Версия','Верно','Вопросов','Балл %','Порог %','Итог'], rows};
}
case 'units':return {headers:['Подразделение','Сотрудников','Обучено сотрудников','Фактический охват %','Назначений','Завершено','Завершение %','Просрочено'],rows:perUnit().map(x=>[x.name,x.staff,x.covered,x.coverage,x.assign,x.done,x.completion,x.late])};
case 'courses':return {headers:['Курс','Категория','Назначений','Завершено','Завершение %','Просрочено'],rows:courses().map(x=>[x.name,x.category,x.assign,x.done,x.rate,x.late])};
case 'plans':return {headers:['План','Программа','Аудитория','Дата начала','Дата окончания','Ответственный','Статус'],rows:(db.learningPlans||[]).filter(p=>(unit==='Все подразделения'||p.audience==='Все подразделения'||p.audience===unit)&&(!dateBounds()||!(p.end<dateBounds()[0]||p.start>dateBounds()[1]))).map(p=>[p.title,(p.kind==='path'?(db.lmsPaths||[]):db.courses).find(x=>x.id===p.targetId)?.title||'—',p.audience,p.start,p.end,P(p.ownerId)?.name||'—',p.status])};
case 'followups':return {headers:['Сотрудник','Подразделение','Источник','Комментарий','Ответственный','Приоритет','Срок','Статус','Действие'],rows:(db.talentFollowups||[]).map(t=>{const parts=String(t.key||'').split(':'),source=parts[0],sourceItem=source==='onboarding'?(db.lmsOnboarding||[]).find(x=>x.id===parts[1]):source==='assessment'?(db.lmsAssessments||[]).find(x=>x.id===parts[1]):source==='idp'?(db.lmsPlans||[]).find(x=>x.id===parts[1]):null;const employee=P(sourceItem?.employeeId),comment=source==='onboarding'?sourceItem?.notes?.[Number(parts[2])]||'':source==='assessment'?sourceItem?.evidence||'':sourceItem?.note||'';return {who:employee,values:[employee?.name||'—',employee?.unit||'—',source==='onboarding'?'Адаптация':source==='assessment'?'Оценка':'ИПР',comment,P(t.ownerId)?.name||'—',t.priority||'Обычный',t.due||'',t.status||'Новая',t.description||'']}}).filter(x=>x.who&&ids.has(x.who.id)&&inPeriod(x.values[6])).map(x=>x.values)};
case 'idp':return {headers:['Сотрудник','Подразделение','Цель','Действие','Срок','Прогресс %'],rows:(db.lmsPlans||[]).filter(x=>ids.has(x.employeeId)&&inPeriod(x.due)).map(x=>[P(x.employeeId)?.name||'—',P(x.employeeId)?.unit||'—',x.goal,x.action,x.due,Number(x.progress)||0])};
case 'assessments':return {headers:['Сотрудник','Подразделение','Компетенция','Баллы','Максимум','Дата','Оценщик'],rows:(db.lmsAssessments||[]).filter(x=>ids.has(x.employeeId)&&inPeriod(x.date)).map(x=>[P(x.employeeId)?.name||'—',P(x.employeeId)?.unit||'—',x.skill,x.score,x.max,x.date,P(x.assessorId)?.name||x.assessor||'—'])};
default:return {headers:['Сотрудник','Подразделение','Курс','Плановый срок','Статус','Прогресс %','Баллы'],rows:ens.filter(e=>reportType!=='overdue'||late(e)).map(e=>[P(e.employeeId)?.name||'—',P(e.employeeId)?.unit||'—',C(e.courseId)?.title||'—',e.due||'',late(e)?'Просрочено':e.status||'Назначено',prog(e),e.score??''])};
}}
const types=[['enrollments','Назначения'],['attempts','Попытки тестирования'],['overdue','Просроченные'],['units','Подразделения'],['courses','Курсы'],['plans','Планы обучения'],['idp','ИПР'],['assessments','Оценки'],['followups','Задачи по замечаниям']];
function reportFiltered(){const {headers,rows}=rowData();const q=query.trim().toLocaleLowerCase('ru');const result=rows.filter(r=>(!q||r.some(c=>String(c??'').toLocaleLowerCase('ru').includes(q)))&&(status==='all'||r.some(c=>String(c)===status)));result.sort((a,b)=>{let ix=sort==='name'?0:sort==='date'?Math.max(0,headers.findIndex(h=>h.includes('срок')||h.includes('Дата'))):0;return (String(a[ix]??'').localeCompare(String(b[ix]??''),'ru',{numeric:true}))*(descending?-1:1)});return {headers,rows:result}}
function reports(){const {headers,rows}=reportFiltered(),pages=Math.max(1,Math.ceil(rows.length/pageSize));if(pageIndex>=pages)pageIndex=pages-1;const start=pageIndex*pageSize,pageRows=rows.slice(start,start+pageSize);return `<section class="s4-workspace" data-lms-tab="reports"><div class="s4-intro"><p>Единый реестр выгрузок на основе текущих данных LMS. Экспорт учитывает фильтры.</p><button class="btn primary" onclick="s4Download()">↓ Экспорт CSV</button></div><div class="s4-report-nav" role="group" aria-label="Тип отчёта">${types.map(([id,text])=>`<button class="${reportType===id?'active':''}" onclick="s4Set('reportType','${id}')" aria-pressed="${reportType===id}">${text}</button>`).join('')}</div>${controls()}<div class="s4-report-filters"><label>Поиск в отчёте <input class="field" id="s4-query" value="${E(query)}" placeholder="ФИО, курс, программа..." oninput="s4Query(this.value)"></label><label>Сортировка<select class="field" onchange="s4Set('sort',this.value)">${opts([['name','По первому столбцу'],['date','По дате / сроку']],sort)}</select></label><button class="btn" onclick="s4Order()">${descending?'По убыванию ↓':'По возрастанию ↑'}</button><button class="btn" onclick="s4Reset()">Сбросить</button></div><div class="s4-context">${reportType==='attempts' ? 'По фактической дате попытки' : E(caption())} · ${rows.length} строк · ${E(types.find(x=>x[0]===reportType)?.[1])}</div><div class="s4-card"><div class="s4-table-scroll"><table class="s4-table s4-report-table"><thead><tr>${headers.map(h=>`<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${pageRows.map(r=>`<tr>${r.map(c=>`<td title="${E(c)}">${E(c)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${headers.length}" class="s4-empty">Нет записей. Измените период или фильтры.</td></tr>`}</tbody></table></div><div class="s4-pager"><span>Строки ${rows.length?start+1:0}–${Math.min(start+pageSize,rows.length)} из ${rows.length}</span><div><button class="btn mini" ${pageIndex===0?'disabled':''} onclick="s4Page(-1)">← Назад</button><span>Страница ${pageIndex+1} / ${pages}</span><button class="btn mini" ${pageIndex>=pages-1?'disabled':''} onclick="s4Page(1)">Далее →</button></div></div></div><p class="s4-disclaimer">CSV: UTF-8 c BOM, разделитель «;» для Excel. Экспортирует <b>все отфильтрованные строки</b>, а не только открытую страницу. Для назначений фильтр периода применяется к плановому сроку; в ИПР — к сроку цели; для оценок — к дате оценки. Данные не отправляются на сервер.</p></section>`}
window.s4Set=(key,value)=>{if(key==='period')period=value;else if(key==='unit'){unit=value;state.unit=value;}else if(key==='course')course=value;else if(key==='reportType')reportType=value;else if(key==='sort')sort=value;pageIndex=0;renderContent()};
window.s4Order=()=>{descending=!descending;pageIndex=0;renderContent()};
window.s4Page=n=>{pageIndex=Math.max(0,pageIndex+n);renderContent()};
window.s4Reset=()=>{period='all';unit='Все подразделения';state.unit='Все подразделения';course='all';status='all';query='';pageIndex=0;sort='name';descending=false;renderContent()};
window.s4Query=v=>{query=v;pageIndex=0;renderContent();const input=get('s4-query');input?.focus();try{input?.setSelectionRange(v.length,v.length)}catch(_e){}};
window.s4Jump=tab=>{state.tab=tab;state.query='';renderContent()};
window.s4SetReport=type=>{reportType=type;query='';pageIndex=0;window.s4Jump('reports')};
window.s4Download=()=>{const {headers,rows}=reportFiltered();const csvCell=v=>{let s=String(v??'');if(/^[\s]*[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const data='\uFEFF'+[headers,...rows].map(r=>r.map(csvCell).join(';')).join('\r\n');const blob=new Blob([data],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`FL_Talent_${reportType}_${today()}.csv`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)};
const base=talent;
talent=function(embedded=false){if(!embedded&&['advanced','reports'].includes(state.tab))unit=state.unit;if(!embedded&&state.tab==='advanced')return `<div class="lms-pro s4-outer">${analytics()}</div>`;if(!embedded&&state.tab==='reports')return `<div class="lms-pro s4-outer">${reports()}</div>`;return base(embedded)};

})();
