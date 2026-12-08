/* Shared browser repository. Reject stale writes rather than silently overwrite another cabinet. */
(function(root){
'use strict';
function create(storage,key){let baseline;let blocked=false;
function validate(value){if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Некорректная база');for(const k of ['people','units','courses','enrollments'])if(!Array.isArray(value[k]))throw Error('Некорректный справочник: '+k);return value;}
return {load(seed){baseline=storage.getItem(key);if(baseline===null)return structuredClone(seed);try{return validate(JSON.parse(baseline));}catch(e){blocked=true;return structuredClone(seed);}},save(value){if(blocked)throw Error('Повреждённая база: сохранение заблокировано');validate(value);if(storage.getItem(key)!==baseline)throw Error('Данные изменились в другом кабинете. Обновите страницу перед сохранением.');const next=JSON.stringify(value);storage.setItem(key,next);baseline=next;},get blocked(){return blocked;},validate};}
if(typeof module==='object'&&module.exports)module.exports=create;else root.FLStorage={create};
})(typeof globalThis==='object'?globalThis:this);
