const $=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const api=async(path,body)=>{
  const res=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Summit-Admin':'1'},body:JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.error||'Request failed.');
  return data;
};
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const money=n=>Number.isFinite(n)?usd.format(n):'—';
// A date without a time stays that calendar day.
const when=s=>/^\d{4}-\d\d-\d\d$/.test(s??'')?new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',dateStyle:'medium'}):s?new Date(s).toLocaleString('en-US',{timeZone:'America/Denver',dateStyle:'medium',timeStyle:'short'})+' MT':'—';
const who=$('who');who.value=localStorage.getItem('summit-admin-name')||'';
who.addEventListener('change',()=>localStorage.setItem('summit-admin-name',who.value.trim()));

async function overview(){
  const o=await api('/api/overview');
  const p=o.pricing;
  const pricing=!p.store?'No pricing saved yet':p.paused||!p.active?'Off'+(p.draft?' · draft '+p.draft.id+' saved':''):'Published: '+p.active.id;
  const stats=[['Site version',o.snapshot.split('·').slice(0,2).join('·').trim()||'—'],['Pages',String(o.pages)],
    ['Launch checklist',o.checklist.done+' of '+o.checklist.total+' done'],['Live pricing',pricing],
    ['Last site check',o.lastCheck?(o.lastCheck.running?'Running…':(o.lastCheck.ok?'Passed':'Failed')+' · '+when(o.lastCheck.at)):'Not run yet']];
  $('stats').replaceChildren(...stats.map(([k,v])=>{const d=el('div');d.append(el('dt',k),el('dd',v));return d;}));
  $('decisions').replaceChildren(...(o.checklist.openDecisions.length?o.checklist.openDecisions.map(d=>el('li',d.id+' · '+d.text)):[el('li','None open.')]));
  $('pricing-state').textContent=!p.store?'The pricing admin has no saved rate sheet yet.':
    'Draft: '+(p.draft?p.draft.id+' ('+p.draft.rows+' rows, effective '+when(p.draft.effectiveAt)+')':'none')+
    ' · Published: '+(p.active?p.active.id+(p.paused?' (paused)':''):'none');
  const s=o.lenderSheets;
  $('lender-sheets').replaceChildren(...(s.error?[el('li','The lender sheet store could not be read.')]:[
    ...(s.paused?[el('li','All lender quotes are paused.')]:[]),
    ...s.lenders.map(l=>el('li',l.name+': '+(l.suspended?'stopped · ':'')+(l.drafts.length?'drafts for '+l.drafts.join(', '):'no drafts')+' · '+(l.ready.length?'ready to quote in '+l.ready.join(', '):'nothing ready to quote'))),
    ...s.missing.map(m=>el('li','Missing · '+m))]));
}

async function loadChecklist(){
  const {sections}=await api('/api/checklist');
  $('sections').replaceChildren(...sections.map(s=>{
    const box=el('fieldset');box.append(el('legend',s.title));
    for(const item of s.items){
      const row=el('div','', 'item'+(item.done?' done':''));
      const id='item-'+item.id;
      const check=el('input');check.type='checkbox';check.id=id;check.checked=!!item.done;
      const label=el('label');label.htmlFor=id;label.append(item.id+' · '+item.text);
      if(item.owner==='Alan')label.append(el('span','Alan decides','owner'));
      const note=el('input');note.type='text';note.maxLength=500;note.value=item.note||'';note.placeholder='Note (optional)';
      note.setAttribute('aria-label','Note for '+item.id);
      row.append(check,label);
      if(item.at)row.append(el('p',(item.done?'Done':'Updated')+(item.by?' by '+item.by:'')+' · '+when(item.at),'meta'));
      row.append(note);
      const save=async()=>{
        try{await api('/api/checklist',{id:item.id,done:check.checked,note:note.value,by:who.value});
          $('checklist-status').textContent=item.id+' saved.';row.classList.toggle('done',check.checked);overview();}
        catch(e){$('checklist-status').textContent=e.message;}
      };
      check.addEventListener('change',save);note.addEventListener('change',save);
      box.append(row);
    }
    return box;
  }));
}

$('preview').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target, out=$('preview-result');
  if(!f.reportValidity())return;
  const v=Object.fromEntries(new FormData(f));
  const scenario={countyFips:v.countyFips,price:Number(v.price),fico:Number(v.fico),firstTimeBuyer:f.elements.firstTimeBuyer.checked,
    annualTax:Number(v.annualTax),annualInsurance:Number(v.annualInsurance),monthlyHoa:Number(v.monthlyHoa)};
  out.textContent='Pricing…';
  try{
    const r=await api('/api/pricing/preview',{sheet:v.sheet,scenario});
    if(r.status!=='available'){out.replaceChildren(el('p','No quote: '+r.reason.replace(/-/g,' ')+'.','unavailable'));return;}
    const table=el('table','','result'), head=el('tr');head.append(el('th','Sheet '+r.sheet.id));
    r.options.forEach(o=>head.append(el('th',o.label)));
    const thead=el('thead');thead.append(head);
    const lines=[['Base loan',o=>money(o.baseLoan)],['Total loan',o=>money(o.financedLoan)],['Rate',o=>o.ratePct.toFixed(3)+'%'],
      ['APR',o=>o.aprPct.toFixed(3)+'%'],['Points',o=>money(o.points)],['Principal & interest',o=>money(o.monthlyPi)],
      ['Mortgage insurance',o=>money(o.monthlyMi)],['Monthly payment',o=>money(o.monthlyTotal)],
      ...[...new Set(r.options.flatMap(o=>o.fees.map(f=>f.label)))].map(l=>[l,o=>money(o.fees.find(f=>f.label===l)?.amount)]),
      ['Closing costs',o=>money(o.feesTotal+o.points+o.upfrontMiCash)],['Cash to close',o=>money(o.cashToClose)]];
    const body=el('tbody');
    for(const [k,fn] of lines){const tr=el('tr');const th=el('th',k);th.scope='row';tr.append(th,...r.options.map(o=>el('td',fn(o))));body.append(tr);}
    table.append(thead,body);
    out.replaceChildren(el('p','Priced as of '+when(r.sheet.asOf)+' · lock '+r.lockDays+' days. Preview only.','help'),table);
  }catch(err){out.replaceChildren(el('p',err.message,'unavailable'));}
});

let pages=[];
function showPages(){
  const q=$('page-filter').value.trim().toLowerCase();
  $('page-rows').replaceChildren(...pages.filter(p=>!q||(p.route+' '+p.title+' '+p.category).toLowerCase().includes(q)).map(p=>{
    const tr=el('tr'), a=el('a',p.route);a.href='http://127.0.0.1:4173'+p.route;a.target='_blank';a.rel='noopener';
    const td=el('td');td.append(a,el('br'),el('small',p.title));
    tr.append(td,el('td',p.category),el('td',p.inSitemap?'Yes':'No'));return tr;
  }));
}
$('page-filter').addEventListener('input',showPages);

async function pollChecks(){
  const r=await api('/api/checks');
  const out=$('checks-output');
  out.hidden=!r.output;out.textContent=r.output||'';
  $('checks-status').textContent=r.running?'Running checks…':r.ok===null?'':r.ok?'All checks passed.':'Some checks failed. See the output below.';
  $('run-checks').disabled=!!r.running;
  if(r.running)setTimeout(pollChecks,1500);else overview();
}
$('run-checks').addEventListener('click',async()=>{
  try{await api('/api/checks/run',{});pollChecks();}catch(e){$('checks-status').textContent=e.message;}
});

overview().catch(e=>$('stats').replaceChildren(el('p',e.message)));
loadChecklist();
api('/api/pages').then(r=>{pages=r.pages;showPages();});
pollChecks();
