/* Talent LMS v12.1 · 360° UX corrections. Demo-only, not anonymous production evaluation. */
(function(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=id=>document.getElementById(id)?.value??'';
const cycle=id=>(db.talentReviewCycles||[]).find(x=>x.id===id);
const responses=id=>(db.talentReviewResponses||[]).filter(r=>r.cycleId===id);
const minimum=c=>Math.max(3,Number(c.minimum)||3);
const audiencePeople=c=>(db.people||[]).filter(p=>c.audience==='Все подразделения'||p.unit===c.audience);
const selected=(items,current)=>items.map(([v,label])=>`<option value="${esc(v)}" ${String(v)===String(current)?'selected':''}>${esc(label)}</option>`).join('');
const choice=(id,items,current)=>`<select class="field" id="${id}">${selected(items,current)}</select>`;
const units=()=>[['Все подразделения','Все подразделения'],...(db.units||[]).map(u=>[u.name,u.name])];
const percent=(n,m)=>Math.min(100,Math.round(n/Math.max(1,m)*100));
const badges=(s)=>`<span class="v12-status ${s==='Сбор'?'on':s==='Проект'?'off':''}">${esc(s)}</span>`;
const after=(message)=>{persist();closeDrawer();renderContent();toast(message)};
function feedbackForm(id=''){
 const c=cycle(id), editing=!!c;
 modal(editing?'Настройки цикла 360°':'Новый цикл 360°',
 `<div class="v12-form v121-form"><p class="v121-help">Настройте, кого оцениваем, и срок сбора обратной связи. Оценки добавляются отдельно после создания цикла.</p>
 <label>Название цикла<input class="field" id="r-title" maxlength="120" value="${esc(c?.title||'')}" placeholder="Например: Оценка компетенций руководителей"></label>
 <label>Целевая аудитория${choice('r-audience',units(),c?.audience||'Все подразделения')}</label>
 <p class="v121-hint">Аудитория определяет сотрудников, которых можно оценивать в рамках цикла. Это не список респондентов.</p>
 <label>Дата завершения<input type="date" class="field" id="r-due" value="${esc(c?.due||'2027-01-31')}"></label>
 <label>Минимум оценок на одного сотрудника${choice('r-minimum',[[3,'3 оценки'],[4,'4 оценки'],[5,'5 оценок']],Math.max(3,Number(c?.minimum)||3))}</label>
 ${editing?`<label>Состояние${choice('r-status',[['Проект','Проект'],['Сбор','Сбор'],['Завершён','Завершён']],c.status||'Проект')}</label>`:''}
 ${editing&&responses(id).length?'<div class="v12-note">В цикле уже есть ответы. При изменении аудитории ранее сохранённые оценки не удаляются, но в отчёте отмечаются как вне аудитории.</div>':''}
 <button class="btn primary" onclick="talent360Save('${esc(id)}')">${editing?'Сохранить настройки':'Создать цикл'}</button></div>`);
}
window.talent360New=()=>feedbackForm();
window.talent360Edit=id=>feedbackForm(id);
window.talent360Save=(id='')=>{
 const title=get('r-title').trim(),due=get('r-due'),audience=get('r-audience'),min=Number(get('r-minimum'));
 if(!title||!due||!audience)return toast('Укажите название, аудиторию и срок');
 if(!Number.isInteger(min)||min<3||min>5)return toast('Укажите порог от 3 до 5');
 const c=cycle(id);
 if(id&&!c)return toast('Цикл не найден');
 if(c){Object.assign(c,{title,due,audience,minimum:min,status:get('r-status')||c.status});}
 else {db.talentReviewCycles.push({id:'REV-'+Math.random().toString(36).slice(2,10),title,due,audience,minimum:min,status:'Проект',created:new Date().toISOString()});}
 after(c?'Настройки цикла обновлены':'Цикл создан');
};
window.talent360Respond=id=>{
 const c=cycle(id);if(!c)return toast('Цикл не найден');
 if(c.status==='Завершён')return toast('Цикл завершён. Откройте настройки, чтобы возобновить сбор');
 const people=audiencePeople(c);
 if(!people.length)return toast('В выбранной аудитории нет сотрудников');
 modal('Добавить демонстрационную оценку',`<div class="v12-form v121-form"><div class="v121-context"><strong>${esc(c.title)}</strong><small>Аудитория: ${esc(c.audience)} · минимум ${minimum(c)} оценки на сотрудника</small></div>
 <label>Оцениваемый сотрудник${choice('r-emp',people.map(p=>[p.id,p.name+' · '+p.unit]),people[0].id)}</label>
 <label>Кто даёт оценку (роль)${choice('r-role',[['Коллега','Коллега'],['Руководитель','Руководитель'],['Подчинённый','Подчинённый'],['Самооценка','Самооценка']],'Коллега')}</label>
 <label>Оценка по шкале 1–5<input class="field" id="r-score" type="number" min="1" max="5" step="1" value="4"></label>
 <label>Комментарий (необязательно)<textarea id="r-note" class="field" rows="3" maxlength="400" placeholder="Комментарий к выставленной оценке"></textarea></label>
 <div class="v12-note"><b>Демонстрационный режим:</b> форма не собирает независимые анонимные ответы. Для реальной 360° нужны приглашения респондентов, контроль доступа и защищённое хранение.</div>
 <button class="btn primary" onclick="talent360SaveResponse('${esc(id)}')">Добавить оценку</button></div>`);
};
window.talent360SaveResponse=id=>{
 const c=cycle(id),employeeId=get('r-emp'),score=Number(get('r-score'));
 if(!c||!audiencePeople(c).some(p=>String(p.id)===String(employeeId)))return toast('Выберите сотрудника из целевой аудитории');
 if(!Number.isInteger(score)||score<1||score>5)return toast('Оценка должна быть целым числом от 1 до 5');
 if(c.status==='Завершён')return toast('Цикл завершён');
 db.talentReviewResponses.push({id:'RSP-'+Math.random().toString(36).slice(2,10),cycleId:id,employeeId,role:get('r-role'),score,comment:get('r-note').trim().slice(0,400),at:new Date().toISOString()});
 if(c.status==='Проект')c.status='Сбор';
 after('Демонстрационная оценка сохранена');
};
window.talent360Detail=id=>{
 const c=cycle(id);if(!c)return toast('Цикл не найден');
 const rs=responses(id),audience=audiencePeople(c), min=minimum(c);
 const grouped=audience.map(p=>({p,values:rs.filter(r=>r.employeeId===p.id)})).filter(x=>x.values.length>0);
 const ready=grouped.filter(x=>x.values.length>=min);
 const extra=rs.filter(r=>!audience.some(p=>p.id===r.employeeId));
 const list=grouped.map(({p,values})=>{
   const n=values.length,ok=n>=min,avg=ok?(values.reduce((sum,r)=>sum+Number(r.score),0)/n).toFixed(1):null;
   return `<div class="v121-result-row"><div><strong>${esc(p.name)}</strong><small>${esc(p.unit)}</small></div><div class="v121-result-right">${ok?`<b class="v121-score">${avg} / 5</b><span class="v12-status on">Результат доступен</span>`:`<b>${n} из ${min} оценок</b><span class="v12-status off">Нужно ещё ${min-n}</span>`}<div class="v121-meter"><i style="width:${percent(n,min)}%"></i></div></div></div>`;
 }).join('')||'<p class="v121-empty">Пока нет оценок. Нажмите «Добавить оценку», чтобы начать сбор.</p>';
 modal('Результаты 360°',`<div class="v12-form v121-form"><div class="v121-context"><strong>${esc(c.title)}</strong><small>${esc(c.audience)} · срок ${esc(c.due)} · ${esc(c.status)}</small></div>
 <div class="v121-summary"><div><span>Оценок получено</span><strong>${rs.length}</strong></div><div><span>Сотрудников с оценками</span><strong>${grouped.length}</strong></div><div><span>Результат доступен</span><strong>${ready.length}</strong></div></div>
 <div class="v12-note"><b>Как читать результат:</b> порог в ${min} ответа применяется <b>к каждому оцениваемому сотруднику</b>, а не ко всему циклу. До достижения порога средний балл скрыт.</div>
 <div class="v121-section-title">Сотрудники и результаты</div><div class="v121-result-list">${list}</div>
 ${extra.length?`<div class="v12-note">Внимание: ${extra.length} оценок относятся к сотрудникам вне текущей аудитории. Проверьте настройки цикла.</div>`:''}
 <div class="v121-footer"><button class="btn" onclick="talent360Edit('${esc(id)}')">Настройки цикла</button><button class="btn primary" ${c.status==='Завершён'?'disabled':''} onclick="talent360Respond('${esc(id)}')">+ Добавить оценку</button></div>
 <p class="v121-hint">Это демонстрационные агрегированные оценки, не анонимный опрос. Конфиденциальные отзывы сюда не вводите.</p></div>`);
};
window.FLStage3.review360=()=>{
 const cycles=db.talentReviewCycles||[],rs=db.talentReviewResponses||[];
 return `<div class="v12-toolbar"><p>Создавайте циклы, собирайте оценки и отслеживайте результаты по каждому сотруднику.</p><div class="v12-toolbar-actions"><button class="btn primary" onclick="talent360New()">+ Новый цикл</button></div></div>
 <div class="v12-stats"><div class="v12-stat"><span>Циклов</span><b>${cycles.length}</b></div><div class="v12-stat"><span>Идёт сбор</span><b>${cycles.filter(c=>c.status==='Сбор').length}</b></div><div class="v12-stat"><span>Получено оценок</span><b>${rs.length}</b></div></div>
 <div class="v12-table"><table><thead><tr><th>Цикл</th><th>Целевая аудитория</th><th>Срок</th><th>Оценок</th><th>Статус</th><th>Действия</th></tr></thead><tbody>${cycles.map(c=>`<tr><td><strong>${esc(c.title)}</strong><small>Порог: ${minimum(c)} оценки на сотрудника</small></td><td>${esc(c.audience)}</td><td>${esc(c.due)}</td><td>${rs.filter(r=>r.cycleId===c.id).length}</td><td><span class="v12-status ${c.status==='Сбор'?'on':c.status==='Проект'?'off':''}">${esc(c.status)}</span></td><td class="v12-actions"><button class="btn mini" onclick="talent360Detail('${esc(c.id)}')">Результаты</button><button class="btn mini" onclick="talent360Edit('${esc(c.id)}')">Настройки</button><button class="btn mini" onclick="talent360Respond('${esc(c.id)}')">+ Оценка</button></td></tr>`).join('')||'<tr><td colspan="6">Циклы ещё не созданы</td></tr>'}</tbody></table></div>
 <div class="v12-note"><b>Как работает демоверсия:</b> выберите аудиторию, создайте цикл, добавьте тестовые оценки. Средний балл показывается только после достижения порога для каждого сотрудника. Полноценная анонимность здесь не реализована.</div>`;
};
renderContent();
})();
