export function overlap(current,next,months){
 if([current,next,months].some(n=>!Number.isFinite(n)||n<0)||months>36||!Number.isInteger(months))return null;
 return {monthly:current+next, during:(current+next)*months, extra:current*months};
}
const f=typeof document==='undefined'?null:document.querySelector('#move-overlap');
if(f){
 const m=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
 const out=document.querySelector('#move-result'), detail=document.querySelector('#move-extra');
 const render=()=>{
  const v=f.checkValidity()?overlap(...['current','next','months'].map(k=>f.elements[k].valueAsNumber)):null;
  if(!v){out.value='Check your numbers.';detail.textContent='';return;}
  const n=f.elements.months.valueAsNumber;
  out.value=n?m.format(v.monthly)+' per month while you own both':'No overlapping payments in this scenario';
  detail.textContent=n?m.format(v.during)+' total over '+n+(n===1?' month':' months')+'. That includes '+m.format(v.extra)+' for keeping your current home during the overlap.':'';
 };
 f.addEventListener('submit',e=>e.preventDefault());f.addEventListener('input',render);render();
}
