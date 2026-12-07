const f=document.querySelector('#quote-compare');
if(f){
 f.addEventListener('submit',e=>e.preventDefault());
 const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
 const show=(key)=>{
  const a=f.elements.namedItem(key+'-a'),b=f.elements.namedItem(key+'-b');
  const out=f.querySelector('[data-diff="'+key+'"]');
  const x=a.valueAsNumber,y=b.valueAsNumber;
  if(!a.validity.valid||!b.validity.valid||!Number.isFinite(x)||!Number.isFinite(y)){out.textContent='Enter both amounts';return}
  if(x===y){out.textContent='Same amount';return}
  out.textContent='Quote '+(x<y?'A':'B')+' is '+money.format(Math.abs(x-y))+' lower';
 };
 const update=()=>['payment','fees','cash'].forEach(show);
 f.addEventListener('input',update);
 f.addEventListener('reset',()=>queueMicrotask(update));
 update();
}
