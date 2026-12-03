/* FL Talent v16 — browser-only data portability, opt-in and schema-aware.
   Does not add authentication or claim production-grade PII protection. */
(function(){
 'use strict';
 const V16_KEY='fl_hr_workspace_v3_state';
 const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const download=(name,data)=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:'application/json;charset=utf-8'}));a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 window.v16ExportData=function(){
  const data={app:'fruktovaya-talent',formatVersion:1,schemaVersion:Number(db._flSchemaVersion||4),exportedAt:new Date().toISOString(),data:structuredClone(db)};
  download('fl-talent-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(data,null,2));
  toast('Резервная копия выгружена');
 };
 window.v16DataCenter=function(){
  modal('Демоданные и резервная копия',`<section class="v16-data-center"><p class="v16-data-info">Сохранение данных происходит только в браузере на этом устройстве. Перед обновлением или импортом можно выгрузить JSON-копию. Не используйте здесь реальные персональные данные.</p><div class="v16-data-metadata"><b>Записей сотрудников:</b> ${db.people?.length||0}<br><b>Назначений:</b> ${db.enrollments?.length||0}<br><b>Планов обучения:</b> ${db.learningPlans?.length||0}<br><b>Версия схемы:</b> ${Number(db._flSchemaVersion||4)}</div><div class="v16-data-actions"><button class="btn primary" type="button" onclick="v16ExportData()">↓ Экспорт JSON</button><button class="btn" type="button" onclick="v16ShowImport()">↑ Импорт JSON</button></div><p class="v16-data-warning" style="margin-top:16px">Импорт полностью заменяет локальную демобазу. Перед заменой автоматически сохраняется резервная копия. Проводите импорт только из доверенного файла своего проекта.</p></section>`);
 };
 window.v16ShowImport=function(){
  modal('Восстановление демоданных',`<div class="v16-data-center"><p class="v16-data-info">Поддерживается экспорт Talent/LMS версии 16. Не импортируйте неизвестные JSON-файлы. Текущие данные будут заменены только после проверки и подтверждения.</p><label for="v16-json-file">Выберите файл резервной копии</label><input id="v16-json-file" class="v16-file" type="file" accept=".json,application/json"><p class="v16-data-warning">Перед импортом текущая база сохраняется в резервную запись браузера.</p><button class="btn primary" type="button" onclick="v16ImportData()">Проверить и восстановить</button></div>`);
 };
 function validate(json){
  if(!json||json.app!=='fruktovaya-talent'||json.formatVersion!==1||!json.data||typeof json.data!=='object'||Array.isArray(json.data))throw new Error('Неизвестный формат резервной копии');
  const src=json.data;
  for(const key of ['people','units','courses','enrollments'])if(!Array.isArray(src[key]))throw new Error('Отсутствует справочник: '+key);
  if(src.people.length>10000||src.enrollments.length>100000)throw new Error('Превышено ограничение объёма демоданных');
  if(Number(json.schemaVersion)>4)throw new Error('Копия создана более новой схемой данных');
  for(const key of ['people','courses','enrollments'])if(src[key].some(item=>!item||typeof item!=='object'||typeof item.id!=='string'))throw new Error('Некорректные записи: '+key);
  return src;
 }
 window.v16ImportData=async function(){
  const file=document.getElementById('v16-json-file')?.files?.[0];if(!file)return toast('Выберите JSON-файл');
  if(file.size>5*1024*1024)return toast('Размер резервной копии больше 5 МБ');
  let data;try{data=validate(JSON.parse(await file.text()))}catch(err){return toast('Импорт отклонён: '+err.message)}
  if(!confirm(`Восстановить ${data.people.length} сотрудников и ${data.enrollments.length} назначений? Текущие демоданные будут заменены.`))return;
  try{localStorage.setItem('fl_talent_v16_pre_import_backup',JSON.stringify(db));localStorage.setItem(V16_KEY,JSON.stringify(data));location.reload()}catch(err){toast('Ошибка сохранения: '+err.message)}
 };
 // A deterministic, client-side verification of key invariants without modifying records.
 window.v16SelfCheck=function(){
  const errors=[];
  const ids=new Set(db.people.map(x=>x.id));
  for(const row of db.enrollments){if(!ids.has(row.employeeId))errors.push('Назначение без сотрудника: '+row.id);if(!db.courses.some(c=>c.id===row.courseId))errors.push('Назначение без курса: '+row.id)}
  const counts=new Map();for(const row of db.enrollments){const key=row.employeeId+'|'+row.courseId;counts.set(key,(counts.get(key)||0)+1)}
  for(const [key,n] of counts)if(n>1)errors.push('Дубликаты сотрудник/курс: '+key);
  return {ok:errors.length===0,errors,people:db.people.length,enrollments:db.enrollments.length};
 };
 // Add a data-management action to the top header once appShell has completed.
 const originalShell=appShell;
 appShell=function(){originalShell();const help=document.querySelector('.topbar .v15-help-button');if(help&&!document.querySelector('.v16-data-button')){const btn=document.createElement('button');btn.type='button';btn.className='v16-data-button';btn.title='Демоданные: экспорт и импорт';btn.setAttribute('aria-label','Управление демоданными');btn.textContent='⤓';btn.addEventListener('click',window.v16DataCenter);help.after(btn)}};
 appShell();
})();
