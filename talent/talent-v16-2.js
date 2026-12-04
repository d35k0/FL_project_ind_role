/* FL v16.2 – fit read-only overview/analytics dashboards to their available viewport.
   Never hide overflow if content cannot fit without illegible shrinking. */
(function(){
 'use strict';
 let queued=false;
 const MIN_SCALE=.78;
 function findTarget(main){
   // Only the two mostly read-only dashboard views: large editable registers still scroll naturally.
    const overview=main.querySelector('.talent-overview');
    if(overview)return overview;
   if(main.querySelector('.s4-workspace') && !main.querySelector('.s4-report-nav'))return main.querySelector('.s4-workspace');
   return null;
 }
 function fit(){
   queued=false;
   const main=document.getElementById('main');if(!main)return;
   main.removeAttribute('data-fl-fit');
   const previous=main.querySelector('.fl-fit-target');
   if(previous){previous.style.zoom='';previous.classList.remove('fl-fit-target');}
   const target=findTarget(main);
   if(!target||window.innerWidth<900||window.innerHeight<570)return;
   // Do not downscale content when user has requested larger system text.
   if(window.matchMedia('(prefers-contrast: more)').matches)return;
   const mainStyle=getComputedStyle(main);
    const top=target.getBoundingClientRect().top-main.getBoundingClientRect().top+main.scrollTop;
    const footer=main.querySelector(':scope > .footer');
    const footerSpace=footer?.offsetHeight ? footer.offsetHeight+parseFloat(getComputedStyle(footer).marginTop) : 0;
    const usable=main.clientHeight-top-parseFloat(mainStyle.paddingBottom||0)-footerSpace-1;
   if(usable<250)return;
   let natural=target.getBoundingClientRect().height;
   if(!Number.isFinite(natural)||natural<=0)return;
   const factor=Math.min(1,usable/natural);
   if(factor<MIN_SCALE)return;
   target.classList.add('fl-fit-target');
   target.style.zoom=factor.toFixed(3);
   // Recheck because responsive grids can reflow after zoom changes layout width.
   let height=target.getBoundingClientRect().height;
   if(height>usable+3){
      const next=Math.max(MIN_SCALE,factor*usable/height);
      target.style.zoom=next.toFixed(3);
      height=target.getBoundingClientRect().height;
   }
   if(height<=usable+3 && main.scrollHeight<=main.clientHeight+3){
      main.dataset.flFit='complete';
   }else{
      // Some screens contain more content than the viewport: preserve scrolling.
      main.removeAttribute('data-fl-fit');
   }
 }
 function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>requestAnimationFrame(fit));}
 function init(){
    const app=document.getElementById('app');
    // Navigation rebuilds both #main and #sidebar, but keeps #app.
    new MutationObserver(records=>{
      if(records.some(record=>record.target===app || record.target.id==='main' || record.target.id==='sidebar'))schedule();
    }).observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
   window.addEventListener('resize',schedule,{passive:true});
   schedule();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
