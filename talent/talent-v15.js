/* FL Talent v15 — cross-module UX and actionable comments.
 * No external services. Works on existing data and persists only user-created follow-ups.
 */
(function(){
'use strict';
const esc15=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Accessible Escape-to-close and first-focus behavior for the existing right-hand form.
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.querySelector('.drawerbg')){e.preventDefault();closeDrawer();}
 if(e.key==='Tab'){
  const d=document.querySelector('.drawerbg .drawer');if(!d)return;
  const focusable=[...d.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(n=>n.getClientRects().length);
  if(!focusable.length)return;
  const first=focusable[0],last=focusable[focusable.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
});
// Additional processing runs only on Overview; original Stage 1–4 views stay intact.
if(!Array.isArray(db.talentFollowups)) db.talentFollowups=[];
const person=id=>db.people.find(p=>p.id===id);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const notes=()=>{
 let a=[];
 (db.lmsOnboarding||[]).forEach(o=>(o.notes||[]).forEach((note,i)=>{if(String(note||'').trim())a.push({key:`onboarding:${o.id}:${i}`,tab:'onboarding',name:'Адаптация',employeeId:o.employeeId,comment:note})}));
 (db.lmsAssessments||[]).forEach(x=>{if(x.evidence)a.push({key:`assessment:${x.id}`,tab:'assessment',name:'Оценка',employeeId:x.employeeId,comment:x.evidence})});
 (db.lmsPlans||[]).forEach(x=>{if(x.note)a.push({key:`idp:${x.id}`,tab:'idp',name:'ИПР',employeeId:x.employeeId,comment:x.note})});
 return a.reverse();
};
function followup(key){return db.talentFollowups.find(x=>x.key===key)}
function worklist(){const items=notes(),open=db.talentFollowups.filter(x=>x.status!=='Решено');const latest=items.slice(0,7);
 return `<section class="v15-actions" aria-label="Комментарии и задачи"><div class="v15-actions-head"><div><strong>Комментарии и действия</strong><small>Комментарии сами по себе не считаются задачами. Отмечайте те, по которым нужен ответственный.</small></div><button class="btn" onclick="v15AllNotes()">Все комментарии (${items.length})</button></div><div class="v15-action-facts"><span>Открытых задач: <b>${open.length}</b></span><span>Просрочено: <b>${open.filter(x=>x.due&&x.due<today()).length}</b></span></div><div class="v15-actionrows">${latest.map(n=>{const x=followup(n.key);return `<div class="v15-actionrow"><div class="v15-comment"><b>${esc15(person(n.employeeId)?.name||'Сотрудник не найден')}</b><span>${esc15(n.name)}</span><p>${esc15(n.comment)}</p>${x?`<small>Ответственный: ${esc15(person(x.ownerId)?.name||'Не указан')} · ${esc15(x.status)}${x.due?' · до '+esc15(x.due):''}</small>`:''}</div><div class="v15-rowactions"><button class="btn" onclick="go('talent','${n.tab}')">К разделу</button><button class="btn ${x&&x.status!=='Решено'?'':'primary'}" onclick="v15EditFollowup('${esc15(n.key)}')">${!x?'В задачи':x.status==='Решено'?'Возобновить':'Открыть задачу'}</button></div></div>`}).join('')||'<p class="v15-empty">Комментариев пока нет. Они появятся после заполнения адаптации, оценки или ИПР.</p>'}</div></section>`;
}
window.v15AllNotes=function(){const all=notes();modal('Комментарии и задачи',`<div class="v15-list">${all.map(n=>{const x=followup(n.key);return `<article class="v15-allnote"><b>${esc15(person(n.employeeId)?.name||'Сотрудник не найден')} · ${esc15(n.name)}</b><p>${esc15(n.comment)}</p><small>${x?`Задача: ${esc15(x.status)} · ${esc15(person(x.ownerId)?.name||'Ответственный не выбран')}`:'Без задачи'}</small><div><button class="btn" onclick="v15EditFollowup('${esc15(n.key)}')">${x?'Изменить задачу':'Создать задачу'}</button></div></article>`}).join('')||'<p>Комментариев нет.</p>'}</div>`)};
window.v15EditFollowup=function(key){const n=notes().find(n=>n.key===key);if(!n)return toast('Комментарий не найден');const x=followup(key)||{ownerId:'',status:'Новая',priority:'Обычный',due:'',description:''};
 const options=[['','Выберите ответственного'],...db.people.map(p=>[p.id,`${p.name} · ${p.unit}`])];
 const select=(id,items,val)=>`<select class="field" id="${id}">${items.map(([v,t])=>`<option value="${esc15(v)}" ${v===val?'selected':''}>${esc15(t)}</option>`).join('')}</select>`;
 modal('Действие по замечанию',`<form class="v15-followup-form" onsubmit="event.preventDefault();v15SaveFollowup('${esc15(key)}')"><p class="v15-source"><b>${esc15(person(n.employeeId)?.name||'Сотрудник')} · ${esc15(n.name)}</b><br>${esc15(n.comment)}</p><label>Ответственный${select('v15-owner',options,x.ownerId)}</label><div class="v15-formcols"><label>Статус${select('v15-status',[['Новая','Новая'],['В работе','В работе'],['Решено','Решено']],x.status)}</label><label>Приоритет${select('v15-priority',[['Обычный','Обычный'],['Высокий','Высокий']],x.priority)}</label></div><label>Срок решения<input class="field" id="v15-due" type="date" value="${esc15(x.due)}"></label><label>Что нужно сделать<textarea class="field" id="v15-description" rows="3" maxlength="500">${esc15(x.description)}</textarea></label><div class="v15-form-actions"><button type="submit" class="btn primary">Сохранить действие</button><button type="button" class="btn" onclick="closeDrawer()">Отмена</button></div></form>`);
};
window.v15SaveFollowup=function(key){const ownerId=document.getElementById('v15-owner')?.value,status=document.getElementById('v15-status')?.value,priority=document.getElementById('v15-priority')?.value,due=document.getElementById('v15-due')?.value||'',description=document.getElementById('v15-description')?.value.trim()||'';
 if(!person(ownerId))return toast('Выберите ответственного из справочника');
 const current=followup(key);if(current)Object.assign(current,{ownerId,status,priority,due,description,updated:today()});else db.talentFollowups.push({id:`FLW-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,key,ownerId,status,priority,due,description,created:today(),updated:today()});
 persist();closeDrawer();renderContent();toast('Действие сохранено');
};
const previousTalent=talent;
talent = function (embedded = false) {
  const html = previousTalent(embedded);
  if (!embedded && state.tab === 'overview') return `<div class="talent-overview">${html}${worklist()}</div>`;
  return html;
};
// A single accessible tooltip/focus style is shared by all modules; no second page title.
if(typeof renderContent==='function')renderContent();
})();
