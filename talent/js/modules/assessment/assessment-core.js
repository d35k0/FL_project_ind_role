(function(root){'use strict';
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
function aggregate(reviewers,min=1,anonymous=false){if(!Number.isInteger(min)||min<1)throw Error('Минимум ответов');const ids=new Set(),scores=[];for(const r of reviewers){if(!r.id||ids.has(r.id))throw Error('Дубли оценщиков');ids.add(r.id);if(!Array.isArray(r.answers)||r.answers.some(x=>x!==null&&![0,1,2,3].includes(x)))throw Error('Шкала 0–3');const a=r.answers.filter(x=>x!==null);if(a.length>=min)scores.push(mean(a));}return scores.length>=(anonymous?3:1)?mean(scores):null;}
function index(mode,g){const weights={180:{manager:1},staff:{manager:.5,peers:.5},lead:{manager:.4,peers:.3,reports:.3}}[mode];if(!weights)throw Error('Метод');return Object.entries(weights).some(([k])=>!Number.isFinite(g[k])||g[k]<0||g[k]>3)?null:Object.entries(weights).reduce((s,[k,w])=>s+g[k]*w,0);}
function gap(target,actual,scaleA,scaleB){return Number.isFinite(target)&&Number.isFinite(actual)&&scaleA&&scaleA===scaleB?target-actual:null;}
const api={aggregate,index,gap};root.FLAssessmentCore=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
