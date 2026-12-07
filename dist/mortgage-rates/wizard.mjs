import {sampleProducts,makeSampleQuote} from './sample-engine.mjs';
import {downloadSamplePdf} from './sample-pdf.mjs';
import {quoteReport,titleNote} from './quote-report.mjs';
import {lookupCounty} from './zip-counties.mjs';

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

const form=typeof document==='undefined'?null:document.getElementById('summit-quote-wizard');
if(form){
  const q=id=>document.getElementById(id);
  const steps=[...form.querySelectorAll('[data-step]')], progress=[...form.querySelectorAll('.qw-progress li')];
  const next=q('qw-next'),back=q('qw-back'), region=q('qw-loans'), editors=q('qw-down-payments');
  const result=q('sample-quote-result'), table=q('qw-result-table');
  const pickerText=q('qw-picked');
  const selected={purchase:[],refinance:[]};
  const down=new Map();
  let step=0, current=null;
  const mode=()=>form.elements.purpose.value;
  const active=()=>selected[mode()];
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
  function showPicked(){
    const ids=active();
    pickerText.textContent=ids.length?ids.map((id,i)=>'Loan '+(i+1)+': '+sampleProducts[id].label).join(' · '):'No loans selected.';
    for(const input of region.querySelectorAll('input')){
      input.checked=ids.includes(input.value);
      input.disabled=ids.length>=3&&!input.checked;
    }
  }
  function makePicker(){
    region.replaceChildren();
    for(const [id,item] of Object.entries(sampleProducts)){
      if(item.purpose!==mode())continue;
      const label=element('label');label.className='qw-choice';
      const input=element('input');input.type='checkbox';input.value=id;
      label.append(input,element('span',item.label));
      input.addEventListener('change',()=>{
        const chosen=active(), j=chosen.indexOf(id);
        if(input.checked&&j<0&&chosen.length<3)chosen.push(id);
        else if(!input.checked&&j>=0)chosen.splice(j,1);
        if(chosen.length&&region.querySelector('input'))region.querySelector('input').setCustomValidity('');
        showPicked();clearQuote();
      });
      region.append(label);
    }
    showPicked();
  }
  function currentDown(id){
    if(!down.has(id))down.set(id,{downMode:'percent',downValue:String(sampleProducts[id].downPct??0)});
    return down.get(id);
  }
  function syncAmounts(){
    for(const box of editors.querySelectorAll('[data-product]')){
      const record=currentDown(box.dataset.product), v=box.querySelector('input[type=number]');
      const d=getDownPayment(form.elements.price.value,record.downMode,record.downValue);
      const text=box.querySelector('p');text.hidden=!d;
      text.textContent=d?'Base loan: '+money(d.base)+' · '+d.percent.toLocaleString('en-US',{maximumFractionDigits:3})+'% down':'';
      v.setCustomValidity('');
    }
  }
  function makeEditors(){
    editors.replaceChildren();
    if(mode()!=='purchase')return;
    active().forEach((id,i)=>{
      const d=currentDown(id), box=element('fieldset');
      box.className='qw-loan-editor';box.dataset.product=id;
      box.append(element('legend','Loan '+(i+1)+' · '+sampleProducts[id].label));
      const row=element('div');row.className='rates-fields qw-fields';
      const type=element('label','Down payment format');
      const units=element('select'); units.setAttribute('aria-label','Loan '+(i+1)+' down payment format');
      for(const [value,label] of [['percent','Percent (%)'],['dollars','Dollar amount ($)']]){
        const option=element('option',label);option.value=value;units.append(option);
      }
      units.value=d.downMode;type.append(units);
      const inputLabel=element('label'), text=element('span'),v=element('input');
      v.type='number';v.min='0';v.step='any';v.inputMode='decimal';v.required=true;
      function syncUnit(){
        const prefix=d.downMode==='percent'?'Down payment (%)':'Down payment ($)';
        text.textContent=prefix;v.setAttribute('aria-label','Loan '+(i+1)+' '+prefix.toLowerCase());
        v.max=d.downMode==='percent'?'99.99999':'100000000';v.value=d.downValue;
      }
      inputLabel.append(text,v);row.append(type,inputLabel);box.append(row);
      const amount=element('p');amount.className='qw-loan-amount';box.append(amount);
      editors.append(box);syncUnit();
      units.addEventListener('change',()=>{
        const price=form.elements.price.value;
        const previous=getDownPayment(price,d.downMode,d.downValue);
        d.downMode=units.value;
        d.downValue=previous?String(units.value==='dollars'?previous.dollars:Number(previous.percent.toFixed(6))):'';
        syncUnit();syncAmounts();clearQuote();
      });
      v.addEventListener('input',()=>{d.downValue=v.value;syncAmounts();clearQuote();});
    });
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
    q('qw-error').hidden=true;
    steps.forEach((e,i)=>e.hidden=i!==step);
    updateProgress(step);
    back.hidden=step===0;
    next.textContent=step===2?'Show my sample quote':'Continue';
    if(step===1){makeEditors();updateCounty();}
    if(focus)steps[step].querySelector('h3').focus();
  }
  function verify(){
    if(step===0&&!active().length){
      const first=region.querySelector('input');
      first.setCustomValidity('Choose at least one loan option to compare.');first.reportValidity();return false;
    }
    if(step===1&&mode()==='purchase'&&form.elements.price.value){
      for(const box of editors.querySelectorAll('[data-product]')){
        const d=currentDown(box.dataset.product);
        if(d.downValue==='')continue;
        const converted=getDownPayment(form.elements.price.value,d.downMode,d.downValue);
        const min=box.dataset.product==='CONV_CUSTOM'?3:sampleProducts[box.dataset.product].downPct;
        if(!converted)box.querySelector('input').setCustomValidity('Enter a down payment smaller than the home price.');
        else if(converted.dollars+1e-7<Math.ceil((Number(form.elements.price.value)*min-1e-8))/100)
          box.querySelector('input').setCustomValidity('For this sample, enter at least '+min+'% down.');
      }
    }
    const invalid=[...steps[step].querySelectorAll('input,select')].find(el=>el.willValidate&&!el.validity.valid);
    if(!invalid)return true;
    const panel=invalid.closest('details');if(panel)panel.open=true;
    invalid.reportValidity();return false;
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
    fillTable(q('qw-closing-table'),'Closing cost details',report.closing);
    q('qw-assumptions').replaceChildren(...report.summary.map(([label,value])=>{
      const item=element('div');item.append(element('dt',label),element('dd',value));return item;
    }));
    const place=[quote.zip,quote.county].filter(Boolean).join(' · ');
    q('qw-result-meta').textContent=report.scenario+' · '+place+' · Generated '+report.date;
    q('qw-takeaway').textContent=report.takeaway;
    q('qw-result-note').textContent=(report.partial?'* Monthly payment excludes taxes, insurance or dues you didn’t enter. ':'')+
      'Cash to close excludes unlisted prepaids and initial escrow. '+titleNote;
    updateProgress(3);result.hidden=false;result.focus();
  }

  form.addEventListener('change',event=>{
    if(event.target.name==='purpose')changePurpose(true);
    clearQuote();
  });
  form.addEventListener('input',event=>{
    if(event.target.name==='zip')updateCounty();
    if(event.target.name==='price')syncAmounts();
    clearQuote();
  });
  back.addEventListener('click',()=>move(step-1));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    q('qw-error').hidden=true;
    if(!validHost(location.hostname)||!verify())return;
    if(step<2){move(step+1);return;}
    const v=Object.fromEntries(new FormData(form));
    try{
      const sample=makeSampleQuote({
        purpose:mode(),zip:v.zip,county:updateCounty(),price:Number(v.price),refiAmount:maybeNum(v.funds),
        term:Number(v.term),creditBand:v.creditBand||null,annualTax:maybeNum(v.annualTax),
        annualInsurance:maybeNum(v.annualInsurance),monthlyHoa:maybeNum(v.monthlyHoa),
        loans:active().map(product=>{const d=currentDown(product);return {product,downMode:d.downMode,downValue:mode()==='purchase'?Number(d.downValue):0};})
      });
      current={...sample,propertyType:v.property};
      showQuote(current);
    }catch(e){
      clearQuote();const note=q('qw-error');note.hidden=false;note.textContent=e instanceof Error?e.message:'Check your details and try again.';
    }
  });
  q('qw-download').addEventListener('click',()=>{
    if(!current)return;
    try{downloadSamplePdf(current);q('qw-result-feedback').textContent='Sample comparison PDF downloaded.';}
    catch{q('qw-result-feedback').textContent='The PDF couldn’t download. Please try again.';}
  });
  q('qw-edit').addEventListener('click',()=>{clearQuote();move(0);});
  form.closest('.rates-work-grid')?.insertAdjacentElement('afterend',result);
  if(validHost(location.hostname)){
    changePurpose(false);move(0,false);
    q('qw-interaction').hidden=false;
    form.querySelector('.qw-progress-group').hidden=false;
  }else{
    q('qw-status').textContent='Sample rates are not available on this site. Call Summit for a quote.';
  }
}
