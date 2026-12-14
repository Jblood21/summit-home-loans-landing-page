import {sampleProducts,purchasePrograms,makeSampleQuote} from './sample-engine.mjs';
import {quoteReport} from './quote-report.mjs';
import {lookupCounty} from './zip-counties.mjs';
import {track} from '../track.mjs';

const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
const money=n=>typeof n==='number'&&Number.isFinite(n)?dollars.format(n):'Not entered';
const validHost=host=>['localhost','127.0.0.1','[::1]','summit-referral-homepage-preview.cfg-home-loa-4885.chatgpt.site'].includes(host);

export function getDownPayment(price,mode,value){
  const p=Number(price), v=Number(value);
  if(price==null||price===''||value==null||value===''||!Number.isFinite(p)||p<=0||!Number.isFinite(v)||v<0)return null;
  const d=mode==='percent'?p*v/100:mode==='dollars'?v:NaN;
  if(!Number.isFinite(d)||d>=p)return null;
  return {dollars:Math.round(d*100)/100,percent:d*100/p,base:Math.round((p-d)*100)/100};
}
export {validHost as isSampleHost};

// Message for a typed dollar amount, or '' when it's fine. Blank is left to "required".
export function amountProblem(value,low,high,message){
  if(value==='')return '';
  const n=Number(value);
  if(!Number.isFinite(n)||n<low||n>high)return message;
  return Math.abs(n*100-Math.round(n*100))>1e-5?'Use no more than two decimal places, like 450000.50.':'';
}
// The pricing service offers the 3% program to first-time buyers only, so the form does too.
export const offeredPrograms=firstTime=>purchasePrograms.filter(id=>id!=='CONV3'||firstTime!=='no');

const form=typeof document==='undefined'?null:document.getElementById('summit-quote-wizard');
if(form){
  const q=id=>document.getElementById(id);
  const steps=[...form.querySelectorAll('[data-step]')], progress=[...form.querySelectorAll('.qw-progress li')];
  const next=q('qw-next'),back=q('qw-back'), region=q('qw-loans'), editors=q('qw-down-payments');
  const result=q('sample-quote-result'), table=q('qw-result-table');
  const errorNote=q('qw-error'), actions=errorNote.parentElement.querySelector('.qw-actions');
  const picker=region.closest('fieldset');
  const where=location.pathname.startsWith('/mortgage-rates/')?'rates':'home';
  const down=new Map();
  let program=null;
  let step=0, current=null;
  const mode=()=>form.elements.purpose.value;
  const element=(name,text='')=>{const e=document.createElement(name);if(text)e.textContent=text;return e;};
  const maybeNum=v=>v===''||v==null?null:Number(v);

  function clearQuote(){
    current=null;
    result.hidden=true;
    updateProgress(step);
    table.replaceChildren();
    q('qw-result-feedback').textContent='';
  }
  function updateCounty(){
    const zip=form.elements.zip.value;
    if(!/^\d{5}$/.test(zip)){
      q('qw-zip-detail').textContent='We look up the county from the ZIP code when it’s clear.';
      return null;
    }
    const county=lookupCounty(zip);
    q('qw-zip-detail').textContent=county.status==='matched'?county.name:
      county.status==='ambiguous'?'This ZIP crosses county lines. No county-specific assumptions were used.':
      'County not confirmed for this ZIP. No county-specific assumptions were used.';
    return county.status==='matched'?county.name:null;
  }
  // A buyer picks one program; a refinance has no program to pick. Both show the same three options.
  function makePicker(){
    region.replaceChildren();
    picker.hidden=mode()!=='purchase';
    if(picker.hidden)return;
    picker.querySelector('legend').textContent='Choose a loan program';
    q('qw-pick-help').textContent='We’ll show three options for it: lower rate, balanced and lower cost.';
    const offered=offeredPrograms(form.elements.firstTime.value);
    if(!offered.includes(program))program=null;
    for(const id of offered){
      const label=element('label');label.className='qw-choice';
      const input=element('input');input.type='radio';input.name='program';input.value=id;input.checked=id===program;
      label.append(input,element('span',sampleProducts[id].label));
      input.addEventListener('change',()=>{program=id;});
      region.append(label);
    }
  }
  function currentDown(id){
    if(!down.has(id))down.set(id,{downMode:'percent',downValue:String(sampleProducts[id].downPct??0)});
    return down.get(id);
  }
  function syncAmounts(){
    for(const box of editors.querySelectorAll('[data-product]')){
      const record=currentDown(box.dataset.product), v=box.querySelector('input');
      const d=getDownPayment(form.elements.price.value,record.downMode,record.downValue);
      const text=box.querySelector('.qw-loan-amount');text.hidden=!d;
      text.textContent=d?'Base loan: '+money(d.base)+' · '+d.percent.toLocaleString('en-US',{maximumFractionDigits:3})+'% down':'';
      v.setCustomValidity('');
    }
  }
  function makeEditors(){
    editors.replaceChildren();
    if(mode()!=='purchase'||!program)return;
    const d=currentDown(program), box=element('fieldset');
    box.className='qw-loan-editor';box.dataset.product=program;
    box.append(element('legend',sampleProducts[program].label));
    const row=element('div');row.className='rates-fields qw-fields';
    const type=element('label','Down payment format');
    const units=element('select');
    for(const [value,label] of [['percent','Percent (%)'],['dollars','Dollar amount ($)']]){
      const option=element('option',label);option.value=value;units.append(option);
    }
    units.value=d.downMode;type.append(units);
    const inputLabel=element('label'), text=element('span'),v=element('input');
    v.min='0';v.max='99.99';v.step='any';v.inputMode='decimal';v.autocomplete='off';v.required=true;
    // Dollars go through /spa/money-input.mjs ("45k" is 45000); a number field would drop the k.
    function syncUnit(){
      const cash=d.downMode==='dollars';
      text.textContent=cash?'Down payment ($)':'Down payment (%)';
      v.type=cash?'text':'number';v.toggleAttribute('data-money',cash);v.value=d.downValue;
    }
    inputLabel.append(text,v);row.append(type,inputLabel);box.append(row);
    const amount=element('p');amount.className='qw-loan-amount';box.append(amount);
    editors.append(box);syncUnit();
    units.addEventListener('change',()=>{
      const price=form.elements.price.value;
      const previous=getDownPayment(price,d.downMode,d.downValue);
      d.downMode=units.value;
      d.downValue=previous?String(units.value==='dollars'?previous.dollars:Number(previous.percent.toFixed(6))):'';
      clearError(v);syncUnit();syncAmounts();clearQuote();
    });
    v.addEventListener('input',()=>{d.downValue=v.value;syncAmounts();clearQuote();});
    syncAmounts();
  }
  function changePurpose(reset){
    const isBuy=mode()==='purchase';
    form.querySelector('[data-purchase]').hidden=!isBuy;
    form.elements.firstTime.disabled=!isBuy;
    q('qw-refi').hidden=isBuy;
    form.elements.funds.disabled=isBuy;form.elements.funds.required=!isBuy;
    if(reset)form.elements.funds.value='';
    q('rates-price-label').textContent=isBuy?'Purchase price ($)':'Estimated home value ($)';
    makePicker();makeEditors();
  }
  function updateProgress(completed){
    q('qw-progress-meter').value=completed;
    q('qw-progress-percent').textContent=Math.round(completed/3*100)+'% complete';
    q('qw-step-count').textContent=completed===3?'Quote ready':'Step '+(completed+1)+' of 3';
    progress.forEach((e,i)=>{
      if(i===completed)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
      e.classList.toggle('qw-complete',i<completed);
    });
  }
  function move(n,focus=true){
    step=n;
    clearError();
    actions.before(errorNote);
    steps.forEach((e,i)=>e.hidden=i!==step);
    updateProgress(step);
    back.hidden=step===0;
    next.textContent=step===2?'Show my sample quote':'Continue';
    if(step===1){makeEditors();updateCounty();}
    if(focus)steps[step].querySelector('h2,h3').focus();
  }
  // Errors stay on screen in #qw-error (role=alert), right after the field that caused them, and the field is marked,
  // instead of a browser bubble that disappears (design review 2026-12-08, UX M8).
  const fieldName=el=>{
    const label=el.labels&&el.labels[0];
    const text=label?[...label.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim():'';
    return (text||label?.querySelector('span')?.textContent||'').replace(/\s*\([$%]\)\s*$/,'').trim()||'this field';
  };
  function clearError(el){
    const els=el?[el]:[...form.querySelectorAll('[aria-invalid]')];
    for(const e of els){
      e.removeAttribute('aria-invalid');
      const ids=(e.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!=='qw-error');
      if(ids.length)e.setAttribute('aria-describedby',ids.join(' '));else e.removeAttribute('aria-describedby');
    }
    if(!el||!form.querySelector('[aria-invalid]'))errorNote.hidden=true;
  }
  function showError(el,message){
    clearError();
    if(!el)actions.before(errorNote);
    else if(region.contains(el))region.before(errorNote);
    else (el.closest('label')||el).after(errorNote);
    errorNote.textContent=message;errorNote.hidden=false;
    if(!el)return;
    const panel=el.closest('details');if(panel)panel.open=true;
    el.setAttribute('aria-invalid','true');
    const ids=(el.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
    if(!ids.includes('qw-error'))el.setAttribute('aria-describedby',[...ids,'qw-error'].join(' '));
    // Bring the field and its message into view together, clear of the phone header.
    el.focus({preventScroll:true});
    if([el,errorNote].some(e=>{const r=e.getBoundingClientRect();return r.top<80||r.bottom>innerHeight;}))el.scrollIntoView({block:'center'});
  }
  function messageFor(el){
    const v=el.validity, name=fieldName(el);
    if(v.customError)return el.validationMessage;
    if(v.valueMissing)return el.tagName==='SELECT'?'Choose an answer for “'+name+'”.':'Fill in “'+name+'” to continue.';
    if(v.patternMismatch&&el.name==='zip')return 'Enter a five-digit ZIP code.';
    if(v.rangeUnderflow)return 'Enter at least '+el.min+' for “'+name+'”.';
    if(v.rangeOverflow)return 'Enter no more than '+el.max+' for “'+name+'”.';
    return 'Check “'+name+'”: '+el.validationMessage;
  }
  function downProblem(){
    const d=currentDown(program), price=form.elements.price.value;
    if(d.downValue==='')return '';
    const converted=getDownPayment(price,d.downMode,d.downValue), min=sampleProducts[program].downPct;
    const tooBig='Enter a down payment smaller than the home price.';
    if(!converted)return tooBig;
    if(converted.dollars+1e-7<Math.ceil((Number(price)*min-1e-8))/100)return 'For this sample, enter at least '+min+'% down.';
    return d.downMode==='dollars'?amountProblem(d.downValue,0,100000000,tooBig):'';
  }
  // Every amount the sample can't use is caught on its own step, at its own field.
  function checkAmounts(){
    const {price,funds,annualTax,annualInsurance,monthlyHoa}=form.elements;
    if(step===1){
      const problem=amountProblem(price.value,1000,100000000,'Enter an amount from $1,000 to $100,000,000.');
      const priced=price.value!==''&&!problem;
      price.setCustomValidity(problem);
      funds.setCustomValidity(priced?amountProblem(funds.value,1,Number(price.value),'Enter a refinance loan amount greater than $0 and no higher than the home value.'):'');
      const v=editors.querySelector('input');
      if(v)v.setCustomValidity(priced?downProblem():'');
    }
    if(step===2)for(const [el,max] of [[annualTax,1000000],[annualInsurance,1000000],[monthlyHoa,100000]])
      el.setCustomValidity(amountProblem(el.value,0,max,'Enter an amount from $0 to $'+max.toLocaleString('en-US')+', or leave it blank if you don’t know.'));
  }
  function verify(){
    checkAmounts();
    const invalid=[...steps[step].querySelectorAll('input,select')].find(el=>el.willValidate&&!el.validity.valid);
    if(!invalid&&step===0&&mode()==='purchase'&&!program){
      showError(region.querySelector('input'),'Choose a loan program.');return false;
    }
    if(!invalid)return true;
    showError(invalid,messageFor(invalid));return false;
  }
  function showQuote(quote){
    const report=quoteReport(quote);
    const fillTable=(target,heading,rows)=>{
      const thead=element('thead'),tr=element('tr'),field=element('th',heading);field.scope='col';tr.append(field);
      report.labels.forEach((label,i)=>{const cell=element('th','Loan '+(i+1));cell.scope='col';cell.append(element('span',label));tr.append(cell);});
      thead.append(tr);
      const body=element('tbody');
      rows.forEach(({title,values,style})=>{
        const row=element('tr');if(style)row.className='qw-'+style;
        const th=element('th',title);th.scope='row';row.append(th);
        values.forEach(v=>row.append(element('td',v)));body.append(row);
      });
      target.replaceChildren(thead,body);
    };
    fillTable(table,'Loan details',report.payment);
    q('qw-rate-notes').replaceChildren(...report.rateNotes.map(text=>{
      const item=element('li',text);if(text===report.paymentNote)item.className='qw-payment-note';return item;
    }));
    q('qw-assumptions').replaceChildren(...report.summary.map(([label,value])=>{
      const item=element('div');item.append(element('dt',label),element('dd',value));return item;
    }));
    const place=[quote.zip,quote.county].filter(Boolean).join(' · ');
    q('qw-result-meta').textContent=report.scenario+' · '+place+' · Generated '+report.date;
    q('qw-takeaway').textContent=report.takeaway;
    for(const wrap of result.querySelectorAll('.qw-table-wrap')){
      let hint=wrap.previousElementSibling;
      if(!hint||!hint.classList.contains('qw-swipe-hint')){hint=element('p');hint.className='qw-swipe-hint';wrap.before(hint);}
      const n=report.labels.length;
      hint.textContent=n>1?'Swipe to see '+(n===2?'Loan 2':'Loan 2 and Loan 3')+' →':'';
      hint.hidden=n<2;
    }
    updateProgress(3);result.hidden=false;
    const title=q('qw-result-title');title.setAttribute('tabindex','-1');title.focus({preventScroll:true});
    result.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }

  form.addEventListener('change',event=>{
    if(event.target.closest&&event.target.closest('#qw-loans'))clearError();
    if(event.target.name==='purpose'){clearError();changePurpose(true);}
    if(event.target.name==='firstTime')makePicker();
    clearQuote();
  });
  form.addEventListener('input',event=>{
    if(event.target.hasAttribute&&event.target.hasAttribute('aria-invalid'))clearError(event.target);
    if(event.target.name==='zip')updateCounty();
    if(event.target.name==='price')syncAmounts();
    clearQuote();
  });
  back.addEventListener('click',()=>move(step-1));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!validHost(location.hostname)||!verify())return;
    if(step<2){
      track('quote_step',{step:step+1,purpose:mode(),tool_location:where});
      move(step+1);return;
    }
    const v=Object.fromEntries(new FormData(form));
    try{
      const sample=makeSampleQuote({
        purpose:mode(),zip:v.zip,county:updateCounty(),price:Number(v.price),refiAmount:maybeNum(v.funds),
        term:Number(v.term),creditBand:v.creditBand||null,annualTax:maybeNum(v.annualTax),
        annualInsurance:maybeNum(v.annualInsurance),monthlyHoa:maybeNum(v.monthlyHoa),
        ...(mode()==='purchase'?{program,downMode:currentDown(program).downMode,downValue:Number(currentDown(program).downValue)}:{})
      });
      clearError();current={...sample,propertyType:v.property,occupancy:v.occupancy};
      showQuote(current);
      track('quote_step',{step:3,purpose:mode(),tool_location:where});
      track('quote_complete',{purpose:mode(),loan_count:current.options.length,tool_location:where});
    }catch(e){
      clearQuote();
      // Show the message on the step and at the field it's about.
      const field=e?.field, owner={program:0,term:0,zip:1,price:1,refiAmount:1,down:1}[field];
      if(owner!==undefined)move(owner,false);
      const el=field==='program'?region.querySelector('input'):field==='down'?editors.querySelector('input'):
        field?form.elements[field==='refiAmount'?'funds':field]:null;
      showError(el??null,e instanceof Error?e.message:'Check your details and try again.');
    }
  });
  q('qw-download').addEventListener('click',async()=>{
    const quote=current;
    if(!quote)return;
    try{
      // The PDF code carries its fonts and logo (about 150 KB), so it loads only when someone asks for the PDF.
      const {downloadSamplePdf}=await import('./sample-pdf.mjs');
      if(current!==quote)return;
      downloadSamplePdf(quote);q('qw-result-feedback').textContent='Sample comparison PDF downloaded.';
      track('quote_pdf_download',{purpose:quote.purpose,tool_location:where});
    }
    catch{q('qw-result-feedback').textContent='The PDF couldn’t download. Please try again.';}
  });
  q('qw-edit').addEventListener('click',()=>{clearQuote();move(0);});
  form.closest('.rates-work-grid')?.insertAdjacentElement('afterend',result);
  if(validHost(location.hostname)){
    // /mortgage-rates/?purpose=refinance opens on Refinance (links from the refinance page, design review M4).
    const wanted=new URLSearchParams(location.search).get('purpose');
    const pick=wanted&&form.querySelector('input[name=purpose][value="'+(wanted==='refinance'?'refinance':'purchase')+'"]');
    if(pick)pick.checked=true;
    changePurpose(false);move(0,false);
    q('qw-interaction').hidden=false;
    form.querySelector('.qw-progress-group').hidden=false;
  }else{
    q('qw-status').textContent='Sample rates are not available on this site. Call Summit for a quote.';
  }
}
