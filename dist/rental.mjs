export function cashFlow(rent, housing, allowance) {
  if (![rent,housing,allowance].every(x=>Number.isFinite(x)&&x>=0)) return null;
  return Math.round((rent-housing-allowance)*100)/100;
}
const f=typeof document==='undefined'?null:document.querySelector('#rental-cash');
if(f){
 const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
 const o=f.querySelector('output');
 const update=()=>{
  const val=f.checkValidity()?cashFlow(...['rent','housing','allowance'].map(k=>f.elements[k].valueAsNumber)):null;
  o.value=val===null?'Enter three valid amounts':money.format(val)+' per month';
 };
 f.addEventListener('input',update);
 f.addEventListener('submit',event=>event.preventDefault());
 update();
}
