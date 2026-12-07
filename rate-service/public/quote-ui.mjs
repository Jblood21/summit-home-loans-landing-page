const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
const percentage=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:3});
const mountain=new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short',year:'numeric'});
const optionNumbers=['downPct','downPayment','baseLoan','upfrontMi','financedLoan','ratePct','aprPct','monthlyPi','monthlyMi','monthlyTotal','points','cashToClose'];
const isAmount=n=>typeof n==='number' && Number.isFinite(n);

export function currentQuote(q,now=Date.now()){
  if(q?.status!=='available'||!Array.isArray(q.options)||q.options.length===0)return false;
  const start=Date.parse(q.effectiveAt),end=Date.parse(q.expiresAt);
  return Number.isFinite(start)&&Number.isFinite(end)&&start<=now&&now<end&&Number.isInteger(q.lockDays)&&q.lockDays>0&&
    q.options.slice(0,3).every(o=>typeof o?.label==='string'&&o.label.trim()&&optionNumbers.every(k=>isAmount(o[k]))&&
    Array.isArray(o.fees)&&o.fees.every(f=>typeof f?.label==='string'&&f.label.trim()&&isAmount(f.amount)&&typeof f.aprCharge==='boolean'));
}
export function applicationUrl(raw){
  if(typeof raw!=='string')return null;
  try{
    const url=new URL(raw);
    if(url.protocol==='https:'&&!url.username&&!url.password&&!/cfghomeloans|themortgageexpert/i.test(url.hostname))return url.href;
  }catch{}
  return null;
}
const reasonText={
  'invalid-input':'Check the details you entered and try again.',
  'unsupported-scenario':'This comparison only covers a single-family, one-unit primary home purchase.',
  'no-matching-pricing':'The available pricing doesn’t cover this scenario.',
  'not-yet-effective':'New pricing isn’t effective yet. There’s nothing current to show for this scenario.',
  expired:'This pricing expired. Check again for current options.'
};
const generic='Online pricing isn’t available for this scenario right now.';

export function init(){
  const $=id=>document.getElementById(id);
  const make=(tag,value,cls)=>{
    const element=document.createElement(tag);
    if(value!==undefined)element.textContent=value;
    if(cls)element.className=cls;
    return element;
  };
  const form=$('quote-form'),metaStatus=$('meta-status'),notice=$('quote-message'),result=$('quote-result'),apply=$('apply-link');
  const tableHolder=$('quote-table'),cardsHolder=$('quote-cards');
  const submit=form.querySelector('button[type=submit]');
  const select=form.elements.namedItem('countyFips');
  const phoneLink=()=>{ const a=make('a','Call Summit at 801-855-8535');a.href='tel:+18018558535';return a; };
  let pending,request=0,timer,expiry,printing=[];
  const unlock=()=>{submit.disabled=false;submit.textContent='Compare my options';form.removeAttribute('aria-busy');};
  function hideResult(){
    clearTimeout(timer);expiry=null;result.hidden=true;apply.hidden=true;
    tableHolder.replaceChildren();cardsHolder.replaceChildren();
  }
  function displayNotice(message,offerCall=true,section=notice){
    section.replaceChildren(make('span',message+(offerCall?' ':'')));
    if(offerCall)section.append(phoneLink());
    section.hidden=false;
  }
  const money=v=>currency.format(v);
  const pct=v=>percentage.format(v)+'%';
  const initialTotal=o=>o.monthlyTotal;
  const monthlyTaxes=(o,s)=>isAmount(o.monthlyTax)?o.monthlyTax:s.annualTax/12;
  const monthlyInsurance=(o,s)=>isAmount(o.monthlyInsurance)?o.monthlyInsurance:s.annualInsurance/12;
  const monthlyHoa=(o,s)=>isAmount(o.monthlyHoa)?o.monthlyHoa:s.monthlyHoa;
  function titleTotal(o){
    const title=o.fees.filter(f=>f.category==='title');
    return title.length?money(title.reduce((sum,f)=>sum+f.amount,0)):'Not separately listed';
  }
  function feeDetails(o){
    const detail=make('details');
    const listed=o.fees.reduce((sum,f)=>sum+f.amount,0);
    detail.append(make('summary',money(isAmount(o.feesTotal)?o.feesTotal:listed)+(o.fees.length?' itemized':' listed')));
    if(o.fees.length){
      const list=make('ul',undefined,'fee-list');
      for(const f of o.fees)list.append(make('li',f.label+': '+money(f.amount)+(f.aprCharge?' (included in APR)':'')));
      detail.append(list);
    }
    return detail;
  }
  const rows=[
    ['Interest rate',o=>pct(o.ratePct),true],
    ['Estimated APR',o=>pct(o.aprPct)],
    ['Down payment',o=>money(o.downPayment)+' ('+pct(o.downPct)+')'],
    ['Base loan amount',o=>money(o.baseLoan)],
    ['Upfront mortgage insurance',o=>money(o.upfrontMi)],
    ['Total financed loan',o=>money(o.financedLoan)],
    ['Monthly principal and interest',o=>money(o.monthlyPi)],
    ['Initial monthly mortgage insurance',o=>money(o.monthlyMi)],
    ['Monthly property taxes', (o,s)=>money(monthlyTaxes(o,s))],
    ['Monthly homeowners insurance', (o,s)=>money(monthlyInsurance(o,s))],
    ['Monthly HOA dues', (o,s)=>money(monthlyHoa(o,s))],
    ['Initial total monthly payment',o=>money(initialTotal(o)),true],
    ['Discount points paid at closing',o=>money(o.points)],
    ['Title and settlement fees (included below)',o=>titleTotal(o)],
    ['Itemized closing fees',o=>feeDetails(o)],
    ['Estimated cash to close',o=>money(o.cashToClose),true]
  ];
  function appendCell(target,value){
    if(typeof value==='string')target.textContent=value;
    else target.append(value);
  }
  function render(q,scenario,trustedApp){
    const options=q.options.slice(0,3);
    const table=make('table');
    table.setAttribute('aria-label','Mortgage options side by side');
    const thead=make('thead'),header=make('tr');
    for(const value of ['What you pay',...options.map(o=>o.label)]){
      const th=make('th',value);th.scope='col';header.append(th);
    }
    thead.append(header);table.append(thead);
    const body=make('tbody');
    for(const [label,read,emphasis] of rows){
      const line=make('tr',undefined,emphasis?'emphasis':undefined);
      const th=make('th',label);th.scope='row';line.append(th);
      for(const o of options){
        const cell=make('td');
        appendCell(cell,read(o,scenario));
        line.append(cell);
      }
      body.append(line);
    }
    table.append(body);tableHolder.replaceChildren(table);
    cardsHolder.replaceChildren(...options.map(o=>{
      const card=make('article',undefined,'comparison-card'),list=make('dl');
      for(const [label,read,emphasis] of rows){
        const line=make('div',undefined,'card-row'+(emphasis?' emphasis':''));
        const value=make('dd');
        appendCell(value,read(o,scenario));
        line.append(make('dt',label),value);list.append(line);
      }
      card.append(make('h3',o.label),list);return card;
    }));
    $('quote-freshness').textContent='Pricing effective '+mountain.format(new Date(q.effectiveAt))+'; expires '+mountain.format(new Date(q.expiresAt))+'. Based on a '+q.lockDays+'-day lock. This comparison doesn’t lock your rate.';
    $('quote-input-summary').textContent=money(scenario.price)+' purchase · '+select.selectedOptions[0].textContent+' · 30-year fixed · single-family primary home. Taxes, homeowners insurance and HOA dues use the amounts you entered.';
    apply.hidden=!trustedApp;
    if(trustedApp)apply.href=trustedApp;
    result.hidden=false;
    expiry=Date.parse(q.expiresAt);
    const expire=()=>{
      if(expiry===null)return;
      if(Date.now()>=expiry){hideResult();displayNotice(reasonText.expired);}
      else timer=setTimeout(expire,Math.min(expiry-Date.now(),2147483647));
    };
    expire();
    if(!result.hidden)$('results-title').focus({preventScroll:true});
    if(!result.hidden&&result.getBoundingClientRect().top>=window.innerHeight*.8)result.scrollIntoView({block:'start'});
  }
  function cancel(){
    request++;
    pending?.abort();
    pending=null;
    unlock();
    hideResult();notice.hidden=true;
  }
  form.addEventListener('input',cancel);
  form.addEventListener('change',cancel);
  let trustedApp=null;
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    cancel();
    const index=request, values=Object.fromEntries(new FormData(form));
    const scenario={
      countyFips:values.countyFips,price:Number(values.price),fico:Number(values.fico),propertyType:values.propertyType,
      occupancy:values.occupancy,units:Number(values.units),firstTimeBuyer:values.firstTimeBuyer==='true',
      annualTax:Number(values.annualTax),annualInsurance:Number(values.annualInsurance),monthlyHoa:Number(values.monthlyHoa)
    };
    pending=new AbortController();
    submit.disabled=true;submit.textContent='Checking pricing…';form.setAttribute('aria-busy','true');
    displayNotice('Checking current pricing for your purchase.',false);
    try{
      const res=await fetch('/api/quote',{method:'POST',cache:'no-store',signal:pending.signal,headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(scenario)});
      const q=await res.json();
      if(index!==request)return;
      if(!res.ok||!currentQuote(q)){displayNotice(Object.hasOwn(reasonText,q?.reason)?reasonText[q.reason]:generic);return;}
      notice.hidden=true;render(q,scenario,trustedApp);
    }catch(error){
      if(index===request&&error.name!=='AbortError')displayNotice(generic);
    }finally{
      if(index===request){pending=null;unlock();}
    }
  });
  function removeExpired(){
    if(expiry!==null&&Date.now()>=expiry){hideResult();displayNotice(reasonText.expired);}
  }
  $('print-quote').addEventListener('click',()=>{removeExpired();if(!result.hidden)window.print();});
  window.addEventListener('beforeprint',()=>{
    removeExpired();
    printing=[...tableHolder.querySelectorAll('details:not([open])')];
    printing.forEach(x=>x.open=true);
  });
  window.addEventListener('afterprint',()=>{printing.forEach(x=>x.open=false);printing=[];});
  document.addEventListener('visibilitychange',removeExpired);

  fetch('/api/meta',{cache:'no-store',headers:{'Accept':'application/json'}})
    .then(res=>{if(!res.ok)throw Error();return res.json();})
    .then(meta=>{
      const seen=new Set();
      for(const a of Array.isArray(meta?.areas)?meta.areas:[]){
        if(typeof a?.countyFips!=='string'||!/^\d{5}$/.test(a.countyFips)||typeof a.label!=='string'||!a.label.trim()||seen.has(a.countyFips))continue;
        const option=make('option',a.label);
        option.value=a.countyFips;select.append(option);seen.add(a.countyFips);
      }
      if(!seen.size)throw Error();
      trustedApp=applicationUrl(meta.applicationUrl);
      metaStatus.hidden=true;form.hidden=false;
    })
    .catch(()=>displayNotice('Online pricing isn’t available right now.',true,metaStatus));
}

if(typeof document!=='undefined') init();
