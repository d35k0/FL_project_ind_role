(function(root){'use strict';
const status=p=>p.status||p.employmentStatus||'';
function tenure(n){if(n===null||n===undefined||n==='')return '';const v=Number(n);if(!Number.isFinite(v)||v<0)return '';const a=v%100,b=v%10;return v.toLocaleString('ru-RU')+' '+(!Number.isInteger(v)?'года':a>=11&&a<=14?'лет':b===1?'год':b>=2&&b<=4?'года':'лет');}
function fields(p){return [['Табельный номер',p.personnelNumber],['Подразделение',p.unit],['Должность',p.position],['График работы',p.workSchedule],['Состояние',status(p)],['Стаж на предприятии',tenure(p.companyTenureYears)],['Локация',p.location],['Принят',p.start]].filter(([,v])=>v!==null&&v!==undefined&&String(v).trim()!=='');}
root.FLEmployeePresentation={status,tenure,fields};if(typeof module!=='undefined')module.exports=root.FLEmployeePresentation;
})(typeof window==='undefined'?globalThis:window);
