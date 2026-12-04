/* FL v16.2 – fit read-only overview/analytics dashboards to their available viewport.
   Never hide overflow if content cannot fit without illegible shrinking. */
(function(){
 'use strict';
 let queued=false;
 const MIN_SCALE=.78;
 function findTarget(main){
   // Only the two mostly read-only dashboard views: large editable registers still scroll naturally.
   if(main.querySelector('.lms-view[data-lms-tab="overview"]'))return main.querySelector('.lms-pro.s1-workspace');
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
   const top=target.getBoundingClientRect().top-main.getBoundingClientRect().top;
   const usable=main.clientHeight-top-parseFloat(mainStyle.paddingBottom||0)-30;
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
   const main=document.getElementById('main');if(!main){setTimeout(init,100);return;}
   new MutationObserver(schedule).observe(main,{childList:true,subtree:false});
   window.addEventListener('resize',schedule,{passive:true});
   const side=document.getElementById('sidebar');if(side)new MutationObserver(schedule).observe(side,{attributes:true,attributeFilter:['class']});
   schedule();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
