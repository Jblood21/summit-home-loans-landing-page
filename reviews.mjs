const section=document.querySelector('[data-reviews]');
if(section){
 const slides=[...section.querySelectorAll('[data-review]')];
 const controls=section.querySelector('.review-controls');
 const prev=section.querySelector('[data-review-prev]');
 const next=section.querySelector('[data-review-next]');
 const pause=section.querySelector('[data-review-pause]');
 const count=section.querySelector('[data-review-count]');
 const viewport=section.querySelector('.review-slides');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let current=0, playing=!reduced.matches, timer=null, hovered=false, focused=false;
 const show=(index,announce)=>{
   current=(index+slides.length)%slides.length;
   viewport.setAttribute('aria-live',announce?'polite':'off');
   slides.forEach((slide,i)=>{slide.hidden=i!==current;});
   count.textContent=(current+1)+' / '+slides.length;
 };
 const schedule=()=>{
   clearInterval(timer);
   if(playing&&!hovered&&!focused&&!document.hidden)timer=setInterval(()=>show(current+1,false),6500);
   pause.textContent=playing?'Pause':'Play';
   pause.setAttribute('aria-label',playing?'Pause automatic review rotation':'Play reviews automatically');
 };
 controls.hidden=false;
 prev.addEventListener('click',()=>{playing=false;show(current-1,true);schedule();});
 next.addEventListener('click',()=>{playing=false;show(current+1,true);schedule();});
 pause.addEventListener('click',()=>{playing=!playing;if(playing)show(current+1,true);schedule();});
 section.addEventListener('mouseenter',()=>{hovered=true;schedule();});
 section.addEventListener('mouseleave',()=>{hovered=false;schedule();});
 section.addEventListener('focusin',()=>{focused=true;schedule();});
 section.addEventListener('focusout',e=>{focused=section.contains(e.relatedTarget);schedule();});
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',e=>{if(e.matches){playing=false;schedule();}});
 schedule();
}
