/* Shared pure calculations. No DOM, no seeded results. */
const FL18Core=(()=>{
 const pct=(n,d)=>d?Math.round(n/d*100):null;
 const blocks=v=>(v?.content?.modules||[]).flatMap(m=>m.lessons.flatMap(l=>l.blocks));
 const progress=(v,p)=>{const all=blocks(v),required=all.filter(b=>b.required!==false),basis=required.length?required:all;const n=basis.filter(b=>p?.[b.id]?.done).length;return basis.length?(n===basis.length?100:Math.min(99,pct(n,basis.length))):null};
 const unlocked=(v,p,i)=>v.content.settings?.sequential===false||blocks(v).slice(0,i).every(b=>b.required===false||p?.[b.id]?.done);
 const score=(quiz,answers)=>quiz?.questions?.length&&answers.length===quiz.questions.length&&answers.every((a,i)=>Number.isInteger(a)&&a>=0&&a<quiz.questions[i].choices.length)?answers.filter((a,i)=>a===quiz.questions[i].correct).length/answers.length*100:null;
 const survey=(assignments,responses,forms)=>{const ids=new Set(assignments.map(x=>x.id)),a=responses.filter(r=>ids.has(r.assignmentId)),n=[],c=[];for(const r of a){const f=forms.find(f=>f.id===r.surveyId);for(const q of f?.questions||[]){const x=r.answers[q.id];if(q.metric==='nps'&&Number.isInteger(x)&&x>=0&&x<=10)n.push(x);if(q.metric==='csat'&&Number.isInteger(x)&&x>=1&&x<=5)c.push(x)}}return {assigned:ids.size,answered:new Set(a.map(r=>r.assignmentId)).size,rate:pct(new Set(a.map(r=>r.assignmentId)).size,ids.size),nps:n.length?Math.round((n.filter(x=>x>=9).length-n.filter(x=>x<=6).length)/n.length*100):null,csat:pct(c.filter(x=>x>=4).length,c.length),npsCount:n.length,csatCount:c.length}};
 const budget=rows=>{const sum=k=>rows.filter(r=>r.kind===k).reduce((a,r)=>a+Number(r.amount),0),plan=sum('plan'),fact=sum('fact'),commitments=sum('commitment');return {plan,fact,commitments,remaining:plan-fact,available:plan-fact-commitments,execution:pct(fact,plan),utilization:pct(fact+commitments,plan)}};
 return {pct,blocks,progress,unlocked,score,survey,budget};
})();
if(typeof module!=='undefined')module.exports=FL18Core;
