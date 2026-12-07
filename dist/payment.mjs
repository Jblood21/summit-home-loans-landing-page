export function estimate({price,down,rate,years,tax,insurance,mi,hoa,cost,credits}){
  const all=[price,down,rate,years,tax,insurance,mi,hoa,cost,credits];
  if(all.some(x=>!Number.isFinite(x)||x<0)||price<1||down>100||rate>25||years<=0) return null;
  const downDollars=price*down/100;
  const loan=price-downDollars, n=years*12, r=rate/1200;
  const pi=loan===0?0:r===0?loan/n:loan*r/(-Math.expm1(-n*Math.log1p(r)));
  const monthlyInsurance=loan===0?0:mi;
  return {downDollars,pi,other:tax+insurance+monthlyInsurance+hoa,month:pi+tax+insurance+monthlyInsurance+hoa,cash:Math.max(0,downDollars+cost-credits)};
}
const form=typeof document==='undefined'?null:document.querySelector('#payment');
if(form){
 const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
 const month=document.querySelector('#month-total'),close=document.querySelector('#close-total'),mNote=document.querySelector('#month-detail'),cNote=document.querySelector('#close-detail');
 const keys=['price','down','rate','years','tax','insurance','mi','hoa','cost','credits'];
 const copy=form.querySelector('[data-copy-estimate]'), feedback=form.querySelector('[data-copy-status]');
 if(copy&&navigator.clipboard){copy.hidden=false;copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText('Summit Home Loans: sample estimate\nMonthly housing cost: '+month.value+'\nCash to close: '+close.value);feedback.textContent='Estimate copied.';}catch{feedback.textContent='Could not copy. You can select and copy the numbers above.';}feedback.hidden=false;});}
 const refresh=()=>{if(feedback)feedback.hidden=true;
   const f=Object.fromEntries(keys.map(k=>[k,form.elements[k].value.trim()===''?NaN:Number(form.elements[k].value)]));
   const v=form.checkValidity()?estimate(f):null;
   if(copy)copy.disabled=!v;
   if(!v){month.value='Check your numbers';close.value='';mNote.textContent='Enter valid amounts to see your estimate.';cNote.textContent='';return;}
   month.value=money.format(v.month);
   mNote.textContent=money.format(v.pi)+' principal and interest + '+money.format(v.other)+' other monthly costs';
   close.value=money.format(v.cash);
   cNote.textContent=money.format(v.downDollars)+' down + '+money.format(f.cost)+' closing costs and prepaids − '+money.format(f.credits)+' credits and deposits';
 };
 form.addEventListener('submit',event=>event.preventDefault());
 form.addEventListener('input',refresh);form.addEventListener('change',refresh);
 refresh();
}
