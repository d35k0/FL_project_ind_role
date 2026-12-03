/* Fruktovaya Talent compact pagination. Long datasets use pages rather than a long document. */
(function(){
 'use strict';
 const size=()=>innerHeight<760?6:9;
 let currentPage=0;
 let route='';
 function paginate(){
  const view=document.querySelector('.lms-view');
  if(!view)return;
  const tab=view.dataset.lmsTab||'';
  const newRoute=tab+'|'+(typeof state!=='undefined'?(state.query+'|'+state.unit):'');
  if(newRoute!==route){route=newRoute;currentPage=0;}
  // Paginate the principal collection of items, not the metrics/summary sections.
  const grid=view.querySelector('.lms-card-grid');
  const table=view.querySelector('.tablewrap tbody');
  const elements=grid?Array.from(grid.children):table?Array.from(table.children):[];
  if(!elements.length)return;
  const perPage=grid?size():Math.max(7,Math.floor((innerHeight-270)/35));
  const count=Math.ceil(elements.length/perPage);
  if(count<=1)return;
  currentPage=Math.max(0,Math.min(currentPage,count-1));
  elements.forEach((element,i)=>{element.hidden=i<currentPage*perPage||i>=(currentPage+1)*perPage;});
  const p=document.createElement('nav');p.className='fl-compact-pager';p.setAttribute('aria-label','Страницы списка');
  p.innerHTML=`<span>${currentPage*perPage+1}–${Math.min(elements.length,(currentPage+1)*perPage)} из ${elements.length}</span><button type="button" data-pg="prev" ${currentPage===0?'disabled':''} aria-label="Предыдущая страница">←</button><span>${currentPage+1} / ${count}</span><button type="button" data-pg="next" ${currentPage===count-1?'disabled':''} aria-label="Следующая страница">→</button>`;
  p.addEventListener('click',e=>{const b=e.target.closest('button[data-pg]');if(!b)return;currentPage+=b.dataset.pg==='next'?1:-1;paginate();view.scrollTop=0;});
  view.querySelector('.fl-compact-pager')?.remove();
  if(grid)grid.after(p);else table.closest('.tablewrap').after(p);
 }
 const original=window.renderContent;
 if(typeof original==='function'){
  window.renderContent=function(...args){const result=original.apply(this,args);paginate();return result;};
 }
 // Initial render happens before this script loads.
 paginate();
 window.addEventListener('resize',()=>{paginate();});
})();
