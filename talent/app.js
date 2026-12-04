/* INITIAL загружается из demo-data.js */
const KEY='fl_hr_workspace_v3_state';
let db;try{db=JSON.parse(localStorage.getItem(KEY))||structuredClone(INITIAL)}catch{db=structuredClone(INITIAL)}
const ROLE = (document.documentElement.dataset.role || 'director');
const ROLE_CONFIG={
 director:{label:'HR-директор',person:'Екатерина Волкова',title:'Управление и аналитика',page:'director'},
 hr:{label:'Кадровик',person:'Мария Смирнова',title:'Кадровое администрирование',page:'hr'},
 recruit:{label:'Специалист по подбору',person:'Александр Петров',title:'Подбор и рынок труда',page:'recruit'},
 talent:{label:'Менеджер по развитию',person:'Анна Орлова',title:'Обучение и развитие',page:'talent'}
};
const ACCESS={
 director:['home','director','hr','recruit','talent','inbox','tasks','people','units','reports','audit'],
 hr:['hr','inbox','tasks','people','units','reports'],
 recruit:['recruit','inbox','tasks','people','units','reports'],
 talent:['talent','inbox','tasks','people','units','reports']
};
const ALLOWED=ACCESS[ROLE] || ACCESS.director;
const ENTRY=ROLE_CONFIG[ROLE]?.page||'director';
function isAllowed(page){return ALLOWED.includes(page)}
function logout(){window.location.href='../index.html'}
const state={page:ENTRY,role:ROLE,tab:'overview',query:'',unit:'Все подразделения',drawer:null};
const navHistory=[]; const drawerHistory=[]; let drawerOrigin=null;
const snapshot=()=>({page:state.page,tab:state.tab,query:state.query,unit:state.unit,role:state.role});
const navTitle=p=>(navs.find(n=>n[0]===p)||['','','Главная'])[2];
function restoreNav(s){Object.assign(state,s);closeDrawer(true);appShell();window.scrollTo(0,0)}
function goBack(){if(document.querySelector('.drawerbg')){backDrawer();return}const prev=navHistory.pop();if(prev){restoreNav(prev);return}if(state.page!==ENTRY)go(ENTRY);else toast('Вы на главной странице кабинета')}
function backDrawer(){if(drawerHistory.length){const prev=drawerHistory.pop();if(prev.kind==='form')openForm(prev.key,true);else openDetail(prev.kind,prev.key,true)}else closeDrawer()}
function navTrail(){
 if(state.page==='talent')return '';
 return `<div class="uxtrail"><button class="btn mini uxback" onclick="goBack()" aria-label="Вернуться назад">← Назад</button></div>`;
}

const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=(type)=>type+'-'+Math.random().toString(36).slice(2,8).toUpperCase();
const today=()=>new Date().toISOString().slice(0,10);
const get=(arr,id)=>db[arr].find(x=>x.id===id);
const emp=id=>get('people',id),vac=id=>get('vacancies',id),course=id=>get('courses',id);
const name=id=>emp(id)?.name||'—';
function persist(){localStorage.setItem(KEY,JSON.stringify(db))}
// Schema v4 migration: only known DEMO seeded enrollment IDs get illustrative deadlines.
// Real/user-created legacy assignments without a deadline remain undefined and require review.
const FL_DEMO_DUE_MAP={"ENR-001":"2026-11-15","ENR-002":"2026-11-18","ENR-003":"2026-11-21","ENR-004":"2026-11-24","ENR-005":"2026-11-27","ENR-006":"2026-11-30","ENR-007":"2026-12-03","ENR-008":"2026-12-06","ENR-009":"2026-12-09","ENR-010":"2026-12-12","ENR-011":"2026-12-15","ENR-012":"2026-12-18","ENR-013":"2026-12-21","ENR-014":"2026-12-24","ENR-015":"2026-12-27","ENR-016":"2026-12-30","ENR-017":"2027-01-02","ENR-018":"2027-01-05","ENR-019":"2027-01-08","ENR-020":"2027-01-11","ENR-021":"2027-01-14","ENR-022":"2027-01-17","ENR-023":"2027-01-20","ENR-024":"2027-01-23","ENR-025":"2026-11-17","ENR-026":"2026-11-20","ENR-027":"2026-11-23","ENR-028":"2026-11-26","ENR-029":"2026-11-29","ENR-030":"2026-12-02","ENR-031":"2026-12-05","ENR-032":"2026-12-08","ENR-033":"2026-12-11","ENR-034":"2026-12-14","ENR-035":"2026-12-17","ENR-036":"2026-12-20","ENR-037":"2026-12-23","ENR-038":"2026-12-26","ENR-039":"2026-12-29","ENR-040":"2027-01-01","ENR-041":"2027-01-04","ENR-042":"2027-01-07","ENR-043":"2027-01-10","ENR-044":"2027-01-13","ENR-045":"2027-01-16","ENR-046":"2027-01-19","ENR-047":"2027-01-22","ENR-048":"2026-11-16","ENR-049":"2026-11-19","ENR-050":"2026-11-22","ENR-051":"2026-11-25","ENR-052":"2026-11-28","ENR-053":"2026-12-01","ENR-054":"2026-12-04","ENR-055":"2026-12-07","ENR-056":"2026-12-10","ENR-057":"2026-12-13","ENR-058":"2026-12-16","ENR-059":"2026-12-19","ENR-060":"2026-12-22","ENR-061":"2026-12-25","ENR-062":"2026-12-28","ENR-063":"2026-12-31"};
function migrateTalentDemoSchema(){
 if((db._flSchemaVersion||0)>=4)return;
 const original=JSON.stringify(db);
 try{
   if(!localStorage.getItem('fl_hr_workspace_v3_before_schema4'))localStorage.setItem('fl_hr_workspace_v3_before_schema4',original);
   for(const e of db.enrollments||[]){
     if(!e.due&&FL_DEMO_DUE_MAP[e.id]&&/^ENR-\d{3}$/.test(e.id)){e.due=FL_DEMO_DUE_MAP[e.id];e.demoDue=true;}
   }
   const first=(db.talentReviewCycles||[]).find(c=>c.id==='REV-001');
   if(first?.audience==='Руководители подразделений'&&(db.talentReviewResponses||[]).some(r=>r.cycleId==='REV-001'&&r.employeeId==='EMP-0002')){
     first.audience=db.people.find(p=>p.id==='EMP-0002')?.unit||first.audience;
   }
   db._flSchemaVersion=4;
   persist();
 }catch(error){console.error('Talent migration failed',error);try{db=JSON.parse(original)}catch(_){}}
}
migrateTalentDemoSchema();
function log(message,entity=''){db.audit.unshift({id:id('AUD'),at:new Date().toLocaleString('ru-RU'),message,entity});persist()}
function toast(s){document.querySelector('.toast')?.remove();document.body.insertAdjacentHTML('beforeend',`<div class="toast">${esc(s)}</div>`);setTimeout(()=>document.querySelector('.toast')?.remove(),2600)}
const btn=(s,act,cls='')=>`<button class="btn ${cls}" onclick="${act}">${s}</button>`;
const badge=s=>`<span class="badge ${/Просроч|Отклон|Критич/.test(s)?'red':/проверк|согласован|подпис|Оффер|Высокий/.test(s)?'orange':/Черновик|Новая/.test(s)?'gray':''}">${esc(s)}</span>`;
const kpi=(label,value,hint,click='')=>`<div class="card kpi" ${click?`style="cursor:pointer" onclick="${click}"`:''}><div class="label">${label}</div><div class="value">${value}</div><div class="hint">${hint}</div></div>`;
const head=(title,subtitle,buttons='')=>`<div class="hrow"><div><h1>${title}</h1><div class="sub">${subtitle}</div></div><div class="quick">${buttons}</div></div>`;
const box=(title,body)=>`<section class="card"><h2>${title}</h2>${body}</section>`;
const rows=(headers,items)=>`<div class="card tablewrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${items.join('')||`<tr><td colspan="${headers.length}" class="empty">Записей нет</td></tr>`}</tbody></table></div>`;
const bar=(label,val,max=100)=>`<div class="hbar"><div class="hbar-top"><span>${esc(label)}</span><strong>${val}</strong></div><div class="track"><div class="fill" style="width:${Math.min(100,Math.max(0,val/max*100))}%"></div></div></div>`;
const chart=(values,labels,max=Math.max(...values,1))=>`<div class="bars">${values.map((v,i)=>`<div class="bcol"><span class="tiny">${v}</span><div class="bar" style="height:${Math.max(4,v/max*135)}px"></div><label title="${esc(labels[i])}">${esc(labels[i])}</label></div>`).join('')}</div>`;
const unitOptions=()=>['Все подразделения',...db.units.map(x=>x.name)].map(u=>`<option ${state.unit===u?'selected':''}>${esc(u)}</option>`).join('');
const stages=['Новый','Скрининг','Интервью','Оффер','Принят'];
const roleNames={director:'Директор / аналитик',hr:'Кадровик',recruit:'Подборщик',talent:'Развитие'};
const navs=[['home','◫','Общий обзор'],['inbox','▣','Входящие'],['tasks','☑','Мои задачи'],['people','♙','Сотрудники'],['units','▦','Подразделения'],['divider','','РАБОЧИЕ КАБИНЕТЫ'],['director','▥','Директор / аналитик'],['hr','▤','Кадровик'],['recruit','♧','Подборщик'],['talent','✦','Развитие персонала'],['divider','','СЕРВИСЫ'],['reports','▧','Отчёты и экспорт'],['audit','◷','Журнал изменений']];
// Flat navigation was approved in v9; obsolete A–J menu definition removed.
const TALENT_PRIMARY_NAV=[
 ['overview','Обзор','A'],['paths','Траектории','C'],['courses','Курсы','B'],
 ['enrollments','Назначения','E'],['onboarding','Адаптация','D'],['knowledge','База знаний','B'],
 ['assessment','Оценка','F'],['idp','ИПР','G'],['rules','Планирование обучения','J'],
 ['360','Оценка 360°','F'],['reserve','Кадровый резерв','G'],['scorm','SCORM','J'],
 ['advanced','Расширенная аналитика','I'],['reports','Отчёты','I']
];
const TALENT_SECONDARY_NAV=[
 ['inbox','Входящие','▣'],['tasks','Мои задачи','☑'],['people','Сотрудники','♙'],
 ['units','Подразделения','▦']
];
const TALENT_ICONS={"overview":"▦","paths":"⇢","courses":"▤","enrollments":"☑","onboarding":"♙","knowledge":"▥","assessment":"◇","idp":"◎","rules":"⚙","360":"◉","reserve":"♧","scorm":"▣","advanced":"▥","reports":"▧","inbox":"▣","tasks":"☑","people":"♙","units":"▦"};
function talentSidebar(){const t=state.tab||'overview';return `
 <nav class="talent-primary-nav" aria-label="Разделы Talent LMS">
  <div class="talent-nav-label">РАБОЧИЕ РАЗДЕЛЫ</div>
  ${TALENT_PRIMARY_NAV.map(([id,label,group])=>`<button type="button" class="talent-side-item ${state.page==='talent'&&t===id?'active':''}" ${state.page==='talent'&&t===id?'aria-current="page"':''} title="${esc(label)}" aria-label="${esc(label)}" onclick="go('talent','${id}')"><span class="talent-side-letter" aria-hidden="true">${TALENT_ICONS[id]||group}</span><span class="talent-side-text">${label}</span></button>`).join('')}
 </nav>
 <nav class="talent-secondary-nav" aria-label="Дополнительные сервисы"><div class="talent-nav-label">ДОПОЛНИТЕЛЬНО</div>
 ${TALENT_SECONDARY_NAV.map(([id,label,icon])=>`<button type="button" class="talent-side-item secondary ${state.page===id?'active':''}" ${state.page===id?'aria-current="page"':''} onclick="go('${id}')" title="${esc(label)}" aria-label="${esc(label)}"><span class="talent-side-letter" aria-hidden="true">${TALENT_ICONS[id]||icon}</span><span class="talent-side-text">${label}</span></button>`).join('')}
 </nav>`}
// v9.2: Edge-like compact icon rail. Shared by all Talent pages.
const TALENT_SIDEBAR_KEY='fl_talent_sidebar_collapsed_v2';
function isTalentSidebarCollapsed(){return localStorage.getItem(TALENT_SIDEBAR_KEY)==='1'}
function toggleTalentSidebar(){
 const side=document.getElementById('sidebar');
 const btn=document.getElementById('talent-sidebar-toggle');
 if(!side)return;
 if(window.matchMedia('(max-width:760px)').matches){
   const visible=side.classList.toggle('show');
   if(btn)btn.setAttribute('aria-expanded',String(visible));
   return;
 }
 const collapsed=!side.classList.contains('talent-collapsed');
 side.classList.toggle('talent-collapsed',collapsed);
 localStorage.setItem(TALENT_SIDEBAR_KEY,collapsed?'1':'0');
 if(btn){
   btn.setAttribute('aria-expanded',String(!collapsed));
   btn.setAttribute('aria-label',collapsed?'Развернуть левое меню':'Свернуть левое меню');
   btn.title=collapsed?'Развернуть меню':'Свернуть меню';
   btn.textContent=collapsed?'☰':'☷';
 }
}
const TALENT_PAGE_TITLES={overview:'Обзор',paths:'Траектории обучения',courses:'Каталог курсов',enrollments:'Назначения обучения',onboarding:'Адаптация 30 / 60 / 90',knowledge:'База знаний',assessment:'Оценка компетенций',idp:'Индивидуальные планы развития',rules:'Планирование обучения','360':'Оценка 360°',reserve:'Кадровый резерв',scorm:'SCORM',advanced:'Расширенная аналитика',reports:'Отчёты LMS'};
function talentPageTitle(){return state.page==='talent'?(TALENT_PAGE_TITLES[state.tab]||'Обзор'):(TALENT_SECONDARY_NAV.find(([id])=>id===state.page)?.[1]||'Рабочий кабинет')}
function appShell(){document.title=ROLE_CONFIG[ROLE].label+' · Фруктовая Лавка HR'; $('#app').innerHTML=`<aside class="sidebar talent-sidebar ${isTalentSidebarCollapsed()?'talent-collapsed':''}" id="sidebar"><div class="brand"><span class="talent-brand-full">ФРУКТОВАЯ<br>ЛАВКА<small>РАСТИМ · ОБЪЕДИНЯЕМ · ДОСТАВЛЯЕМ</small></span><span class="talent-brand-mini" aria-label="Фруктовая Лавка">FL</span><button id="talent-sidebar-toggle" class="talent-menu-toggle talent-sidebar-control" type="button" onclick="toggleTalentSidebar()" aria-controls="sidebar" aria-expanded="${!isTalentSidebarCollapsed()}" aria-label="${isTalentSidebarCollapsed()?'Развернуть левое меню':'Свернуть левое меню'}" title="${isTalentSidebarCollapsed()?'Развернуть меню':'Свернуть меню'}">${isTalentSidebarCollapsed()?'☰':'☷'}</button></div><div class="talent-sidebar-scroll">${talentSidebar()}</div><div class="talent-user-panel" title="Демонстрационная учётная запись"><span class="talent-user-avatar" aria-hidden="true">АО</span><span class="talent-user-info"><strong>Анна Орлова</strong><small>Менеджер по развитию</small></span><span class="talent-user-demo">DEMO</span></div></aside><div class="layout"><header class="topbar"><h1 class="talent-topbar-title" id="talent-current-page-title">${talentPageTitle()}</h1><input class="search" placeholder="Поиск по разделу или сотрудникам..." value="${esc(state.query)}" oninput="setSearch(this.value)"><div class="topright"><select class="field" onchange="setUnit(this.value)">${unitOptions()}</select></div></header><main id="main"></main></div>`;renderContent();if(localStorage.getItem('fl_dark')==='1')document.body.classList.add('dark')}
function go(page,tab='overview'){if(!isAllowed(page)){toast('Раздел недоступен для этой демороли');return}if(state.page!==page||state.tab!==tab){navHistory.push(snapshot());if(navHistory.length>60)navHistory.shift()}state.page=page;state.tab=tab;state.query='';state.drawer=null;closeDrawer(true);appShell();window.scrollTo(0,0)}
function setUnit(u){state.unit=u;if(typeof window.s4Set==='function')window.s4Set('unit',u);else renderContent()}
function setSearch(q){state.query=q;renderContent();const input=$('.search');if(input){input.focus();input.setSelectionRange(q.length,q.length)}}
function theme(){document.body.classList.toggle('dark');localStorage.setItem('fl_dark',document.body.classList.contains('dark')?'1':'0')}
function filtUnit(arr){return state.unit==='Все подразделения'?arr:arr.filter(x=>x.unit===state.unit)}
function filtered(arr,fn){return filtUnit(arr).filter(x=>!state.query||fn(x).toLowerCase().includes(state.query.toLowerCase()))}
function roles(){return `<div class="rolecards">${[['director','▥','Управление и аналитика'],['hr','▤','Кадровое администрирование'],['recruit','♧','Подбор и рынок труда'],['talent','✦','Обучение и развитие']].map(x=>`<button class="rolecard ${state.role===x[0]?'active':''}" onclick="setRole('${x[0]}')"><span style="font-size:26px;color:var(--green)">${x[1]}</span><strong>${x[2]}</strong><span class="tiny">Переключить рабочий стол</span></button>`).join('')}</div>`}
function setRole(r){state.role=r;renderContent()}
function home(){
  const people=filtUnit(db.people);
  const units=db.units.filter(u=>state.unit==='Все подразделения'||u.name===state.unit);
  const vacancies=filtUnit(db.vacancies);
  const candidates=db.candidates.filter(c=>vacancies.some(v=>v.id===c.vacancyId));
  const employeeIds=new Set(people.map(p=>p.id));
  const docs=db.docs.filter(d=>employeeIds.has(d.employeeId));
  const leaves=db.leaves.filter(l=>employeeIds.has(l.employeeId));
  const enrollments=db.enrollments.filter(e=>employeeIds.has(e.employeeId));
  const actual=people.length, planned=units.reduce((n,u)=>n+u.plan,0);
  const coverage=planned?Math.round(actual/planned*100):0;
  const done=enrollments.filter(e=>e.status==='Завершено').length;
  const trained= new Set(enrollments.filter(e=>e.status==='Завершено').map(e=>e.employeeId)).size;
  const countBy=units.map(u=>people.filter(p=>p.unit===u.name).length);
  const metricCards=`<div class="grid four">
    ${kpi('Сотрудники',actual,'Записей в выбранном подразделении')}
    ${kpi('Штатный план',planned,'Утверждённые штатные единицы · демо')}
    ${kpi('Укомплектованность',coverage+'%','Численность / штатный план')}
    ${kpi('Открытые вакансии',vacancies.filter(v=>v.status==='Открыта').length,'Текущая потребность')}
    ${kpi('Кандидаты',candidates.length,'В активной демобазе')}
    ${kpi('Кадровые документы',docs.length,'Всего документов в реестре')}
    ${kpi('Заявки на отпуск',leaves.length,'Всего заявок в выборке')}
    ${kpi('Завершено обучений',done,'Назначений; обучено сотрудников: '+trained)}
  </div>`;
  const recruitmentStages=['Новый','Скрининг','Интервью','Оффер','Принят'];
  return head('Общий обзор · KPI','Только аналитика компании · показатели обновляются по демоданным · без переходов в рабочие разделы')+
    `<div class="overview-notice">Обзор предназначен исключительно для аналитики. Для кадровых операций, подбора, обучения и задач используйте отдельные разделы в левом меню.</div>`+
    `<div class="overview-section-label">Ключевые показатели</div>`+metricCards+
    `<div class="overview-section-label">Персонал и штат</div>`+
    `<div class="split">${box('Численность по подразделениям',chart(countBy,units.map(x=>x.name)))}${box('Укомплектованность · факт к плану',units.map(u=>bar(u.name,people.filter(p=>p.unit===u.name).length,u.plan||1)).join('')||'<p class="tiny">Нет данных</p>')}</div>`+
    `<div class="overview-section-label">Подбор и кадровые операции</div>`+
    `<div class="split">${box('Воронка кандидатов',chart(recruitmentStages.map(st=>candidates.filter(c=>c.stage===st).length),recruitmentStages))}${box('Статусы кадровых документов', ['Черновик','На проверке','На подписи','Подписан'].map(st=>bar(st,docs.filter(d=>d.status===st).length,Math.max(1,docs.length))).join(''))}</div>`+
    `<div class="overview-section-label">Развитие персонала</div>`+
    `<div class="split">${box('Прохождение обучения', ['Завершено','В процессе','Назначено'].map(st=>bar(st,enrollments.filter(e=>e.status===st).length,Math.max(1,enrollments.length))).join(''))}${box('Сводка обучения',`<div class="grid two">${kpi('Назначения',enrollments.length,'В выбранной выборке')}${kpi('Завершившие сотрудники',trained,'Уникальных сотрудников')}</div><p class="tiny">Показатели рассчитываются по локальным демонстрационным данным. Историческая текучесть, ФОТ, eNPS и эффективность обучения не подменяются выдуманными значениями.</p>`)}</div>`;
}
function taskSnippet(){return `<div class="activity">${db.tasks.filter(t=>t.status!=='Выполнена').slice(0,5).map(t=>`<article><span class="dot"></span><div style="flex:1"><strong>${esc(t.title)}</strong><div class="tiny">${t.owner} · ${t.priority}</div></div><button class="btn mini" onclick="openDetail('task','${t.id}')">Открыть</button></article>`).join('')}</div>`}
function auditSnippet(){return db.audit.length?`<div class="activity">${db.audit.slice(0,5).map(a=>`<article><span class="dot"></span><div><div>${esc(a.message)}</div><div class="tiny">${esc(a.at)}</div></div></article>`).join('')}</div>`:`<div class="panelalert">Все изменения в демоверсии фиксируются здесь. Выполните действие с задачей, кандидатом, документом или курсом.</div>`}
function director(embedded=false){const people=filtUnit(db.people);const countBy=db.units.filter(u=>state.unit==='Все подразделения'||u.name===state.unit).map(u=>people.filter(e=>e.unit===u.name).length);const units=db.units.filter(u=>state.unit==='Все подразделения'||u.name===state.unit);const sections=`<div class="grid four">${kpi('Численность',people.length,'Списочный реестр')}${kpi('FTE (демо)',Math.round(people.filter(x=>x.employment==='Штат').length+people.filter(x=>x.employment!=='Штат').length*.5),'Условный коэффициент 0,5')}${kpi('Штатный план',units.reduce((s,u)=>s+u.plan,0),'По подразделениям')}${kpi('Вакансии',filtUnit(db.vacancies).filter(x=>x.status==='Открыта').length,'Открытые заявки')}</div><div style="height:14px"></div><div class="split">${box('Структура персонала по подразделениям',chart(countBy,units.map(x=>x.name)))}${box('Укомплектованность: план и факт',units.map(u=>bar(u.name,people.filter(p=>p.unit===u.name).length,u.plan)).join(''))}</div><div style="height:14px"></div><div class="grid two">${box('Подбор и движение',`<div class="grid two">${kpi('Кандидаты',db.candidates.length,'Все этапы')}${kpi('Офферы',db.candidates.filter(x=>x.stage==='Оффер').length,'На согласовании')}</div><p class="tiny">Историческая текучесть, ФОТ, выручка, eNPS и прогнозы не рассчитываются без надёжных исходных данных. Для них предусмотрен аналитический контур.</p>`)}${box('Контроль процессов',taskSnippet())}</div>`;return embedded?sections:head('Управление и HR-аналитика','Headcount · штатный план · организационная структура · контроль HR-процессов',btn('Экспорт CSV',"exportCSV('people')")) + sections}
function peoplePage(){const arr=filtered(db.people,x=>x.name+' '+x.position+' '+x.id+' '+x.location);return head('Сотрудники',`Сквозной реестр сотрудников · ${arr.length} записей`,btn('+ Сотрудник',"openForm('person')",'primary')+btn('CSV',"exportCSV('people')"))+rows(['ID','Сотрудник','Должность','Подразделение','Локация','Дата приёма','Статус'],arr.map(x=>`<tr class="linkrow" onclick="openDetail('person','${x.id}')"><td>${x.id}</td><td><strong>${esc(x.name)}</strong></td><td>${esc(x.position)}</td><td>${esc(x.unit)}</td><td>${esc(x.location)}</td><td>${x.start}</td><td>${badge(x.status)}</td></tr>`))}
function unitsPage(){return head('Подразделения','Кадровая структура и план-факт по отделам')+`<div class="grid three">${db.units.map(u=>{const qty=db.people.filter(p=>p.unit===u.name).length;return `<div class="card" style="cursor:pointer" onclick="setUnit('${u.name}');go('people')"><h2>${u.name}</h2><div class="grid two">${kpi('Факт',qty,'Сотрудников')}${kpi('План',u.plan,'Штатных единиц')}</div>${bar('Укомплектованность',qty,u.plan)}<div class="tiny">${u.location} · открыть сотрудников →</div></div>`}).join('')}</div>`}
const tabs=(items)=>`<div class="tabs">${items.map(([v,n])=>`<button class="tab ${state.tab===v?'active':''}" onclick="go('${state.page}','${v}')">${n}</button>`).join('')}</div>`;
function hr(embedded=false){let h=embedded?'':head('Кадровое администрирование','Документы · отпуска · кадровые события · контроль сроков',btn('+ Кадровый документ',"openForm('doc')",'primary')+btn('+ Заявка на отпуск',"openForm('leave')"))+tabs([['overview','Обзор'],['documents','Документы'],['leaves','Отпуска'],['payroll','Передача в расчёт']]);if(embedded||state.tab==='overview')return h+`<div class="grid four">${kpi('Документы на подписи',db.docs.filter(x=>x.status==='На подписи').length,'Требуют действий')}${kpi('На проверке',db.docs.filter(x=>x.status==='На проверке').length,'Кадровые документы')}${kpi('Заявки на отпуск',db.leaves.filter(x=>x.status==='На согласовании').length,'Ожидают решения')}${kpi('Всего документов',db.docs.length,'Демо-реестр')}</div><div style="height:14px"></div><div class="split">${box('Документы в обработке',db.docs.filter(x=>x.status!=='Подписан').slice(0,6).map(d=>`<div class="hbar-top"><a href="#" onclick="event.preventDefault();openDetail('doc','${d.id}')">${esc(d.type)} · ${esc(name(d.employeeId))}</a>${badge(d.status)}</div>`).join(''))}${box('Отпуска: ближайшие заявки',db.leaves.slice(0,6).map(l=>`<div class="hbar-top"><a href="#" onclick="event.preventDefault();openDetail('leave','${l.id}')">${esc(name(l.employeeId))}</a>${badge(l.status)}</div>`).join(''))}</div>`;
if(state.tab==='documents'){const ds=db.docs.filter(d=>!state.query||(d.type+' '+name(d.employeeId)).toLowerCase().includes(state.query.toLowerCase())).filter(d=>state.unit==='Все подразделения'||emp(d.employeeId)?.unit===state.unit);return h+rows(['Документ','Сотрудник','Дата','Статус','Действие'],ds.map(d=>`<tr class="linkrow" onclick="openDetail('doc','${d.id}')"><td>${d.id} · ${esc(d.type)}</td><td>${esc(name(d.employeeId))}</td><td>${d.date}</td><td>${badge(d.status)}</td><td>Открыть →</td></tr>`))}
if(state.tab==='leaves')return h+rows(['Сотрудник','С','По','Дней','Статус'],db.leaves.filter(l=>state.unit==='Все подразделения'||emp(l.employeeId)?.unit===state.unit).map(l=>`<tr class="linkrow" onclick="openDetail('leave','${l.id}')"><td>${esc(name(l.employeeId))}</td><td>${l.from}</td><td>${l.to}</td><td>${l.days}</td><td>${badge(l.status)}</td></tr>`));return h+box('Контроль передачи сведений для выплат','<div class="panelalert">В этой автономной версии нет начисления зарплаты. Здесь предусмотрен будущий реестр кадровых событий для сверки и передачи в 1С:ЗУП. Реальные суммы не генерируются.</div>')}
function recruit(embedded=false){const vs=filtUnit(db.vacancies),cs=db.candidates.filter(c=>vs.some(v=>v.id===c.vacancyId));let h=embedded?'':head('Подбор персонала','Вакансии · кандидаты · воронка найма · аналитика источников',btn('+ Вакансия',"openForm('vacancy')",'primary')+btn('+ Кандидат',"openForm('candidate')"))+tabs([['overview','Обзор'],['vacancies','Вакансии'],['candidates','Кандидаты'],['pipeline','Канбан ATS'],['market','Рынок труда']]);if(embedded||state.tab==='overview')return h+`<div class="grid four">${kpi('Открытые вакансии',vs.filter(v=>v.status==='Открыта').length,'В работе')}${kpi('Кандидаты',cs.length,'В базе')}${kpi('Интервью',cs.filter(c=>c.stage==='Интервью').length,'На этапе')}${kpi('Офферы',cs.filter(c=>c.stage==='Оффер').length,'Ожидают решения')}</div><div style="height:14px"></div><div class="split">${box('Этапы воронки',chart(['Новый','Скрининг','Интервью','Оффер','Принят'].map(s=>cs.filter(c=>c.stage===s).length),['Новые','Скрининг','Интервью','Оффер','Приняты']))}${box('Источники кандидатов',['hh.ru','Рекомендации','Сайт компании','Кадровое агентство'].map(s=>bar(s,cs.filter(c=>c.source===s).length,cs.length||1)).join(''))}</div>`;
if(state.tab==='vacancies')return h+rows(['Вакансия','Подразделение','Оплата (демо)','Кандидаты','Статус'],vs.filter(x=>x.title.toLowerCase().includes(state.query.toLowerCase())).map(v=>`<tr class="linkrow" onclick="openDetail('vacancy','${v.id}')"><td>${esc(v.title)}</td><td>${esc(v.unit)}</td><td>${esc(v.salary)}</td><td>${cs.filter(c=>c.vacancyId===v.id).length}</td><td>${badge(v.status)}</td></tr>`));
if(state.tab==='candidates')return h+rows(['Кандидат','Вакансия','Этап','Источник','Контакт'],cs.filter(c=>c.name.toLowerCase().includes(state.query.toLowerCase())).map(c=>`<tr class="linkrow" onclick="openDetail('candidate','${c.id}')"><td>${esc(c.name)}</td><td>${esc(vac(c.vacancyId)?.title)}</td><td>${badge(c.stage)}</td><td>${esc(c.source)}</td><td>${esc(c.email)}</td></tr>`));
if(state.tab==='pipeline')return h+`<div class="kanban">${stages.map(s=>`<div class="lane"><h3>${s}<span>${cs.filter(c=>c.stage===s).length}</span></h3>${cs.filter(c=>c.stage===s).slice(0,20).map(c=>`<div class="ticket" onclick="openDetail('candidate','${c.id}')"><strong>${esc(c.name)}</strong><small>${esc(vac(c.vacancyId)?.title)}</small></div>`).join('')}</div>`).join('')}</div><p class="tiny">Перемещение кандидата выполняется через карточку — с фиксацией действия в журнале.</p>`;
return h+box('Зарплатный рынок и конкуренты',`<div class="panelalert">Диапазоны вознаграждения у вакансий — демонстрационные. Для реального бенчмаркинга потребуются подтверждённые источники, регион, график и дата наблюдения.</div>${vs.map(v=>bar(v.title,Number((v.salary.match(/\d+/)||[])[0])||50,200)).join('')}`)}
/* Рендер Talent вынесен в talent-module.js. */
function inbox(){return head('Входящие','Согласования, запросы, эскалации и задачи — единая рабочая очередь',btn('+ Задача',"openForm('task')",'primary'))+rows(['Задача','Ответственный','Тип','Приоритет','Статус','Срок'],db.tasks.filter(t=>t.status!=='Выполнена').filter(t=>!state.query||t.title.toLowerCase().includes(state.query.toLowerCase())).map(t=>`<tr class="linkrow" onclick="openDetail('task','${t.id}')"><td>${esc(t.title)}</td><td>${t.owner}</td><td>${t.kind}</td><td>${badge(t.priority)}</td><td>${badge(t.status)}</td><td>${t.due}</td></tr>`))}
function tasksPage(){return head('Мои задачи','Все задачи в демосистеме · рабочие статусы',btn('+ Задача',"openForm('task')",'primary'))+`<div class="grid three">${['Новая','В работе','Выполнена'].map(s=>`<div class="lane"><h3>${s} (${db.tasks.filter(t=>t.status===s).length})</h3>${db.tasks.filter(t=>t.status===s).map(t=>`<div class="ticket" onclick="openDetail('task','${t.id}')"><strong>${esc(t.title)}</strong><small>${t.owner} · ${t.due}</small></div>`).join('')}</div>`).join('')}</div>`}
function reports(){return head('Отчёты и экспорт','Выгрузки из согласованной демобазы')+`<div class="grid three">${[['people','Сотрудники','163 записи на старте'],['vacancies','Вакансии','Позиции и статусы'],['candidates','Кандидаты','Этапы ATS'],['docs','Кадровые документы','Статусы процессов'],['leaves','Отпуска','Заявки и даты'],['enrollments','Обучение','Программы и прогресс'],['tasks','Задачи','Поручения и согласования'],['audit','Журнал','История локальных действий']].map(r=>`<div class="card"><h2>${r[1]}</h2><p class="sub">${r[2]}</p>${btn('Скачать CSV',`exportCSV('${r[0]}')`,'primary')}</div>`).join('')}</div>`}
function audit(){return head('Журнал изменений','Локальный демонстрационный аудит · не юридически значимый журнал',btn('Экспорт CSV',"exportCSV('audit')")+btn('Сброс демоданных',"resetDemo()"))+rows(['Дата и время','Событие','Объект'],db.audit.map(a=>`<tr><td>${esc(a.at)}</td><td>${esc(a.message)}</td><td>${esc(a.entity)}</td></tr>`))}
function renderContent(){if(!isAllowed(state.page)){state.page=ENTRY;state.tab='overview'}let routes={home,people:peoplePage,units:unitsPage,director,hr,recruit,talent,inbox,tasks:tasksPage,reports,audit};const titleNode=document.getElementById('talent-current-page-title');if(titleNode)titleNode.textContent=talentPageTitle();$('#main').innerHTML=(state.page==='talent'?'':navTrail())+(routes[state.page]||home)()+`<div class="footer">ФРУКТОВАЯ ЛАВКА · интерактивный автономный прототип · вымышленные данные · нет подключения к реальным HRIS, AI или КЭДО</div>`}
let talentModalRestoreFocus=null;
function modal(title,content){talentModalRestoreFocus=document.activeElement;document.querySelector('.drawerbg')?.remove();document.body.insertAdjacentHTML('beforeend',`<div class="drawerbg" role="presentation" onclick="if(event.target===this)closeDrawer()"><div class="drawer" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><div class="drawerhead"><div><button class="btn mini" onclick="backDrawer()">← Назад</button><h2 style="margin:10px 0 0">${title}</h2></div><button class="btn mini" onclick="closeDrawer()">✕ Закрыть</button></div>${content}</div></div>`);requestAnimationFrame(()=>document.querySelector('.drawer .drawerhead button:last-child')?.focus({preventScroll:true}))}
function closeDrawer(silent=false){document.querySelector('.drawerbg')?.remove();if(!silent){drawerHistory.length=0;if(talentModalRestoreFocus?.isConnected)talentModalRestoreFocus.focus({preventScroll:true});talentModalRestoreFocus=null}}
const fld=(label,key,type='text',value='',extra='')=>`<div class="formfull"><label for="f_${key}">${label}</label><input id="f_${key}" class="field" type="${type}" value="${esc(value)}" ${extra}></div>`;
const sel=(label,key,options)=>`<div class="formfull"><label for="f_${key}">${label}</label><select class="field" id="f_${key}">${options.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></div>`;
const val=k=>$('#f_'+k)?.value?.trim()||'';
const unitChoices=()=>db.units.map(u=>[u.name,u.name]);
const peopleChoices=()=>db.people.map(e=>[e.id,e.name+' · '+e.unit]);
const vacancyChoices=()=>db.vacancies.filter(v=>v.status==='Открыта').map(v=>[v.id,v.title+' · '+v.unit]);
function openForm(kind,restoring=false){if(!restoring){if(document.querySelector('.drawerbg')&&drawerOrigin)drawerHistory.push({...drawerOrigin});else drawerHistory.length=0}drawerOrigin={kind:'form',key:kind};let forms={person:fld('Фамилия и имя','name')+fld('Должность','position')+sel('Подразделение','unit',unitChoices())+fld('Дата приёма','start','date',today())+fld('Локация','location','text','Москва'),vacancy:fld('Название вакансии','title')+sel('Подразделение','unit',unitChoices())+fld('Предлагаемый диапазон, ₽','salary','text','По согласованию'),candidate:fld('Имя кандидата','name')+sel('Вакансия','vacancyId',vacancyChoices())+fld('Email','email','email')+sel('Источник','source',['hh.ru','Рекомендации','Сайт компании','Кадровое агентство'].map(x=>[x,x])),doc:sel('Сотрудник','employeeId',peopleChoices())+sel('Тип документа','type',['Заявление на отпуск','Приказ о приёме','Дополнительное соглашение','Приказ о переводе','Другой кадровый документ'].map(x=>[x,x]))+fld('Основание','basis'),leave:sel('Сотрудник','employeeId',peopleChoices())+fld('Дата начала','from','date','2026-11-05')+fld('Дата окончания','to','date','2026-11-09'),course:fld('Название курса','title')+fld('Категория','category')+fld('Продолжительность','duration','text','3 ч'),enrollment:sel('Сотрудник','employeeId',peopleChoices())+sel('Программа','courseId',db.courses.map(c=>[c.id,c.title])),task:fld('Название задачи','title')+sel('Ответственный','owner',['Директор','Кадровик','Подборщик','Развитие'].map(x=>[x,x]))+sel('Приоритет','priority',['Обычный','Средний','Высокий'].map(x=>[x,x]))+fld('Срок','due','date','2026-11-10')};modal('Создание: '+({person:'сотрудник',vacancy:'вакансия',candidate:'кандидат',doc:'кадровый документ',leave:'заявка на отпуск',course:'курс',enrollment:'назначение обучения',task:'задача'}[kind]||kind),`<p class="tiny">Все изменения остаются только в этом браузере. Демоданные не являются реальными.</p><form onsubmit="event.preventDefault();createRecord('${kind}')">${forms[kind]}<button class="btn primary" type="submit">Создать запись</button></form>`)}
function createRecord(k){let a,route,tab;if(k==='person'){if(!val('name')||!val('position'))return toast('Заполните имя и должность');a={id:id('EMP'),name:val('name'),position:val('position'),unit:val('unit'),start:val('start'),location:val('location'),status:'Работает',employment:'Штат',manager:'Не назначен'};db.people.push(a);route='people'}
if(k==='vacancy'){if(!val('title'))return toast('Введите название вакансии');a={id:id('VAC'),title:val('title'),unit:val('unit'),salary:val('salary'),status:'Открыта',created:today(),priority:'Средний'};db.vacancies.push(a);route='recruit';tab='vacancies'}
if(k==='candidate'){if(!val('name'))return toast('Введите имя кандидата');a={id:id('CAN'),name:val('name'),vacancyId:val('vacancyId'),email:val('email'),stage:'Новый',source:val('source'),note:''};db.candidates.push(a);route='recruit';tab='candidates'}
if(k==='doc'){a={id:id('DOC'),employeeId:val('employeeId'),type:val('type'),basis:val('basis'),date:today(),status:'Черновик'};db.docs.push(a);route='hr';tab='documents'}
if(k==='leave'){if(val('to')<val('from')||!val('from'))return toast('Проверьте даты отпуска');let days=Math.round((new Date(val('to'))-new Date(val('from')))/86400000)+1;a={id:id('LEV'),employeeId:val('employeeId'),from:val('from'),to:val('to'),days,status:'На согласовании'};db.leaves.push(a);route='hr';tab='leaves'}
if(k==='course'){if(!val('title'))return toast('Введите название курса');a={id:id('CRS'),title:val('title'),category:val('category'),duration:val('duration'),required:false};db.courses.push(a);route='talent';tab='courses'}
if(k==='enrollment'){a={id:id('ENR'),employeeId:val('employeeId'),courseId:val('courseId'),status:'Назначено',progress:0};db.enrollments.push(a);route='talent';tab='enrollments'}
if(k==='task'){if(!val('title'))return toast('Введите название задачи');a={id:id('TSK'),title:val('title'),owner:val('owner'),priority:val('priority'),due:val('due'),kind:'Задача',status:'Новая',relatedId:''};db.tasks.push(a);route='tasks'}
if(!a)return;log('Создана запись '+a.id+' ('+k+')',a.id);closeDrawer();go(route,tab||'overview');toast('Запись создана')}
function detailLine(k,v){return `<div class="detail"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`}
function dropdown(action,values,current){return `<select class="field" onchange="${action},this.value)" style="width:100%;margin:10px 0">${values.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('')}</select>`}
function openDetail(k,key,restoring=false){if(!restoring){if(document.querySelector('.drawerbg')&&drawerOrigin)drawerHistory.push({...drawerOrigin});else drawerHistory.length=0}drawerOrigin={kind:k,key};const dict={person:'people',vacancy:'vacancies',candidate:'candidates',doc:'docs',leave:'leaves',course:'courses',enrollment:'enrollments',task:'tasks'};const x=get(dict[k],key);if(!x)return toast('Запись не найдена');let content='';if(k==='person'){const relatedDocs=db.docs.filter(d=>d.employeeId===key);const relatedCourses=db.enrollments.filter(d=>d.employeeId===key);content=detailLine('ID',x.id)+detailLine('Должность',x.position)+detailLine('Отдел',x.unit)+detailLine('Локация',x.location)+detailLine('Принят',x.start)+detailLine('Статус',x.status)+`<h3 style="margin-top:25px">Связанные документы (${relatedDocs.length})</h3>${relatedDocs.map(d=>`<div class="hbar-top"><a href="#" onclick="event.preventDefault();openDetail('doc','${d.id}')">${esc(d.type)}</a>${badge(d.status)}</div>`).join('')||'<div class="tiny">Нет документов</div>'}<h3 style="margin-top:24px">Обучение (${relatedCourses.length})</h3>${relatedCourses.map(e=>`<div class="hbar-top"><a href="#" onclick="event.preventDefault();openDetail('enrollment','${e.id}')">${esc(course(e.courseId)?.title)}</a>${badge(e.status)}</div>`).join('')||'<div class="tiny">Нет назначений</div>'}<br>${btn('Назначить вводный курс',`assignOnboarding('${x.id}')`,'primary')}`}
if(k==='vacancy')content=detailLine('Отдел',x.unit)+detailLine('Оплата',x.salary)+detailLine('Дата открытия',x.created)+detailLine('Статус',x.status)+`<h3 style="margin-top:25px">Кандидаты (${db.candidates.filter(c=>c.vacancyId===key).length})</h3>${db.candidates.filter(c=>c.vacancyId===key).map(c=>`<div class="hbar-top"><a href="#" onclick="event.preventDefault();openDetail('candidate','${c.id}')">${esc(c.name)}</a>${badge(c.stage)}</div>`).join('')}${dropdown(`setStatus('vacancies','${key}'`,['Открыта','Приостановлена','Закрыта'],x.status)}`;
if(k==='candidate'){content=detailLine('Вакансия',vac(x.vacancyId)?.title)+detailLine('Источник',x.source)+detailLine('Контакт',x.email)+detailLine('Текущий этап',x.stage)+`<h3 style="margin-top:20px">Перевести на этап</h3>${dropdown(`moveCandidate('${key}'`,stages,x.stage)}<div class="panelalert">При переводе кандидата на этап «Принят» автоматически создаются оформление кадровиком и вводная программа адаптации. Новая карточка сотрудника появляется только после подтверждения кадрового оформления.</div>`}
if(k==='doc')content=detailLine('Сотрудник',name(x.employeeId))+detailLine('Документ',x.type)+detailLine('Дата',x.date)+detailLine('Основание',x.basis)+detailLine('Статус',x.status)+`<h3 style="margin-top:20px">Маршрут документа</h3><div class="workflow">${['Черновик','На проверке','На подписи','Подписан'].map(s=>`<span class="step ${s===x.status?'current':''}">${s}</span>`).join('')}</div><p class="tiny">Этап «Подписан» в демоверсии имитирует подтверждение человеком. Юридически значимой подписи здесь нет.</p>${dropdown(`setStatus('docs','${key}'`,['Черновик','На проверке','На подписи','Подписан'],x.status)}`;
if(k==='leave')content=detailLine('Сотрудник',name(x.employeeId))+detailLine('Начало',x.from)+detailLine('Окончание',x.to)+detailLine('Календарных дней',x.days)+detailLine('Статус',x.status)+dropdown(`setStatus('leaves','${key}'`,['Черновик','На согласовании','Согласован','Отклонён'],x.status);
if(k==='course')content=detailLine('Категория',x.category)+detailLine('Продолжительность',x.duration)+detailLine('Назначений',db.enrollments.filter(e=>e.courseId===key).length)+`<br>${btn('Назначить сотруднику',"openForm('enrollment')",'primary')}`;
if(k==='enrollment')content=detailLine('Сотрудник',name(x.employeeId))+detailLine('Программа',course(x.courseId)?.title)+detailLine('Прогресс',x.progress+'%')+dropdown(`setStatus('enrollments','${key}'`,['Назначено','В процессе','Завершено'],x.status);
if(k==='task')content=detailLine('Ответственный',x.owner)+detailLine('Тип',x.kind)+detailLine('Приоритет',x.priority)+detailLine('Дедлайн',x.due)+detailLine('Связанный объект',x.relatedId||'—')+dropdown(`setStatus('tasks','${key}'`,['Новая','В работе','Выполнена'],x.status);
modal(esc(x.name||x.title||x.type||x.id),`<div class="tiny" style="margin-bottom:13px">${x.id}</div>${content}`)}
function setStatus(table,key,value){let x=get(table,key);if(!x)return; if(table==='docs'&&value==='Подписан'&&!confirm('DEMO: подтвердить имитацию подписания документа человеком? Это не электронная подпись.')){openDetail('doc',key);return}const prev=x.status;x.status=value;if(table==='enrollments')x.progress= value==='Завершено'?100:value==='В процессе'?50:0;log(`${key}: ${prev} → ${value}`,key);persist();closeDrawer();renderContent();toast('Статус обновлён')}
function moveCandidate(key,stage){let x=get('candidates',key);if(!x)return;const old=x.stage;x.stage=stage;log('Кандидат '+x.name+': '+old+' → '+stage,key);if(stage==='Принят'&&old!=='Принят'&&!x.onboardingCreated){const v=vac(x.vacancyId);db.tasks.push({id:id('TSK'),title:'Оформить приём кандидата '+x.name,owner:'Кадровик',kind:'Согласование',status:'Новая',priority:'Высокий',relatedId:key,due:today()});x.onboardingCreated=true;log('Создана задача кадровику для '+x.name,key)}persist();closeDrawer();renderContent();toast('Этап кандидата обновлён')}
function completeHire(candidateId){let c=get('candidates',candidateId);if(!c)return toast('Кандидат не найден');if(c.employeeId)return openDetail('person',c.employeeId);if(c.stage!=='Принят')return toast('Кандидат ещё не принят');if(!confirm('DEMO: подтвердить оформление приёма и создать карточку сотрудника?'))return;const v=vac(c.vacancyId);const e={id:id('EMP'),name:c.name,unit:v.unit,position:v.title,start:today(),status:'Работает',location:'Москва',employment:'Штат',manager:'Не назначен'};db.people.push(e);c.employeeId=e.id;const d={id:id('DOC'),type:'Проект кадрового приказа о приёме',employeeId:e.id,status:'Черновик',date:today(),basis:'Оформление кандидата '+c.id};db.docs.push(d);assignOnboarding(e.id,false);let tasks=db.tasks.filter(t=>t.relatedId===candidateId&&t.owner==='Кадровик');tasks.forEach(t=>t.status='Выполнена');log('Кадровое оформление DEMO: '+c.name+' → '+e.id,e.id);persist();closeDrawer();go('people');openDetail('person',e.id)}
function assignOnboarding(empId,notify=true){let courseObj=db.courses.find(c=>c.category==='Адаптация');if(!courseObj)return toast('Курс адаптации не найден');if(db.enrollments.some(e=>e.employeeId===empId&&e.courseId===courseObj.id))return toast('Курс уже назначен');let a={id:id('ENR'),employeeId:empId,courseId:courseObj.id,status:'Назначено',progress:0};db.enrollments.push(a);log('Назначена адаптация '+name(empId),a.id);persist();if(notify){closeDrawer();renderContent();toast('Вводный курс назначен')}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.drawerbg')){e.preventDefault();closeDrawer()}else if(e.altKey&&e.key==='ArrowLeft'){e.preventDefault();goBack()}});
// Add contextual action to generated hiring task (via task details)
const originalOpenDetail=openDetail;openDetail=function(k,key,restoring=false){originalOpenDetail(k,key,restoring);if(k==='task'){let t=get('tasks',key);if(t&&t.relatedId?.startsWith('CAN-')&&t.status!=='Выполнена'){let drawer=$('.drawer');drawer?.insertAdjacentHTML('beforeend',`<div style="margin-top:24px" class="panelalert">${btn('Подтвердить оформление кандидата',`completeHire('${t.relatedId}')`,'primary')}<p class="tiny">Действие создаёт сотрудника, проект приказа и назначение адаптации.</p></div>`)}}}
function exportCSV(table){const arr=db[table];if(!arr)return;const keys=[...new Set(arr.flatMap(Object.keys))];const safe=v=>{let s=String(v??'');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};let csv='\uFEFF'+keys.join(';')+'\r\n'+arr.map(x=>keys.map(k=>safe(x[k])).join(';')).join('\r\n');let url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='FL_'+table+'_'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);log('Экспорт CSV: '+table);toast('Файл CSV сформирован')}
function resetDemo(){if(!confirm('Сбросить все локальные изменения и вернуть исходные демоданные?'))return;db=structuredClone(INITIAL);localStorage.removeItem(KEY);go(ENTRY);toast('Демоданные восстановлены')}
appShell();
