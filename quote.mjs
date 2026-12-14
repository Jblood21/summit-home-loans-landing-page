const f=document.querySelector('#quote-compare');
if(f){
 f.addEventListener('submit',e=>e.preventDefault());
 const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2,trailingZeroDisplay:'stripIfInteger'});
 // Money fields are type="text" data-money (money-input.mjs). Compared in whole cents.
 const read=e=>e.value.trim()===''?NaN:Math.round(Number(e.value)*100)/100;
 const ok=n=>Number.isFinite(n)&&n>=0&&n<=100000000;
 const show=(key)=>{
  const a=f.elements.namedItem(key+'-a'),b=f.elements.namedItem(key+'-b');
  const out=f.querySelector('[data-diff="'+key+'"]');
  const x=read(a),y=read(b);
  if(!ok(x)||!ok(y)){out.textContent='Enter both amounts';return}
  if(x===y){out.textContent='Same amount';return}
  out.textContent='Quote '+(x<y?'A':'B')+' is '+money.format(Math.abs(x-y))+' lower';
 };
 const update=()=>['payment','fees','cash'].forEach(show);
 f.addEventListener('input',update);
 f.addEventListener('reset',()=>queueMicrotask(update));
 update();
}
