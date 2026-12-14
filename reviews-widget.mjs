// Loads the Google reviews carousel into #highlevel-reviews-widget.
// The fallback card stays until the widget reports its height; if it never loads, visitors keep the Google link.
import {REVIEWS_WIDGET_SRC as SRC, REVIEWS_WIDGET_TITLE as TITLE} from '/spa/reviews-widget.config.mjs';
const mount=document.querySelector('#highlevel-reviews-widget');
const stage=mount?.closest('.home-reviews-stage');
if(mount&&stage&&SRC){
  const origin=new URL(SRC).origin;
  const frame=document.createElement('iframe');
  frame.className='lc_reviews_widget';
  frame.title=TITLE;
  frame.tabIndex=-1; // skipped by the keyboard until the carousel shows
  frame.src=SRC;
  frame.loading='lazy';
  frame.setAttribute('scrolling','no');
  frame.referrerPolicy='strict-origin-when-cross-origin';
  mount.append(frame);
  mount.hidden=false;
  mount.classList.add('is-loading');
  // The widget posts ['lc.setHeight', {id:'lc_reviews_widget', height}] as its content changes size.
  addEventListener('message',e=>{
    if(e.origin!==origin||e.source!==frame.contentWindow||!Array.isArray(e.data)) return;
    const [name,data]=e.data;
    if((name!=='lc.setHeight'&&name!=='lc.setFlashHeight')||data?.id!=='lc_reviews_widget') return;
    const h=Number.parseInt(data.height,10);
    if(!(h>0)) return;
    frame.style.height=h+'px';
    mount.classList.remove('is-loading');
    frame.removeAttribute('tabindex');
    stage.classList.add('is-live');
  });
}
