/* Talent pager v8: only the current collection, stable controls on rerender. */
(function(){
 'use strict';
 const pageByTab=new Map();
 function paginate(){
  const view=document.querySelector('.lms-view'); if(!view)return;
  view.querySelectorAll('.fl-compact-pager').forEach(x=>x.remove());
  const tab=view.dataset.lmsTab||'overview';
  const grid=view.querySelector('.lms-card-grid');
  const body=view.querySelector('.lms-table-card tbody')||view.querySelector('.tablewrap tbody');
  const items=grid?Array.from(grid.children):body?Array.from(body.children):[];
  if(!items.length)return;
  const perPage=grid?6:Math.max(6,Math.min(12,Math.floor((innerHeight-245)/48)));
  const total=Math.ceil(items.length/perPage);
  let page=Math.max(0,Math.min(pageByTab.get(tab)||0,total-1));
  pageByTab.set(tab,page);
  items.forEach((item,i)=>{item.hidden=i<page*perPage||i>=(page+1)*perPage});
  if(total<2)return;
  const bar=document.createElement('nav');bar.className='fl-compact-pager';bar.setAttribute('aria-label','Страницы списка');
  bar.innerHTML=`<span>${page*perPage+1}–${Math.min(items.length,(page+1)*perPage)} из ${items.length}</span><button type="button" data-pg="prev" ${page===0?'disabled':''}>Назад</button><b>${page+1} / ${total}</b><button type="button" data-pg="next" ${page===total-1?'disabled':''}>Далее</button>`;
  bar.addEventListener('click',e=>{const button=e.target.closest('button[data-pg]');if(!button)return;pageByTab.set(tab,page+(button.dataset.pg==='next'?1:-1));paginate();});
  (grid||body.closest('.tablewrap')).after(bar);
 }
 const original=window.renderContent;
 if(typeof original==='function')window.renderContent=function(...args){const result=original.apply(this,args);paginate();return result};
 paginate();
 window.addEventListener('resize',paginate);
})();
