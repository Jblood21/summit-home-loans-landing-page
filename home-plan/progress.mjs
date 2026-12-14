export const STORE_KEY = 'summit.homePlan.v1';
const BUDGET_NUMBERS = Object.freeze(['takeHome','oldHousing','oldUtility','groceries','transport','debt','insurance','care','essOther','dining','subscriptions','fun','shopping','travel','flexOther','saved','target','monthlySave','mortgage','tax','homeInsurance','mi','hoa','newUtility','maintenance']);
const CASH_NUMBERS = Object.freeze(['low','high','saved','monthly','months','down','closing','cushion','sellerCredit','rate','other','newCost','proceeds','current','saleHit']);
const BUDGET_FIELDS = [...BUDGET_NUMBERS,'buyDate','property'];
const CASH_FIELDS = [...CASH_NUMBERS,'path','years'];
const MAX_AMOUNT = 100000000;
const MAX_SAVED_CHARS = 12500;
const MAX_RAISES = 12;
const dict = thing => thing !== null && typeof thing === 'object' && !Array.isArray(thing);
const valueOf = (thing,key) => Object.hasOwn(thing,key) ? thing[key] : undefined;
const month = value => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : '';
const choice = (value,allowed,fallback) => allowed.includes(value) ? value : fallback;
function number(value,min=0) {
  if(typeof value!=='string' || value.length>16 || !/^-?(\d+(\.\d*)?|\.\d+)(e[+-]?\d{1,3})?$/i.test(value))return '';
  const n=Number(value);
  return n>=min && n<=MAX_AMOUNT ? value : '';
}

export function cleanSnapshot(data) {
  if(!dict(data) || valueOf(data,'version')!==1 || !dict(valueOf(data,'budget')) || !dict(valueOf(data,'cash')) || !dict(valueOf(data,'done')))return null;
  const budget = Object.fromEntries(BUDGET_NUMBERS.map(key=>[key,number(valueOf(data.budget,key))]));
  budget.buyDate=month(valueOf(data.budget,'buyDate'));
  budget.property=choice(valueOf(data.budget,'property'),['custom','condo','townhome','house','multi'],'custom');
  const cash=Object.fromEntries(CASH_NUMBERS.map(key=>[key,number(valueOf(data.cash,key),key==='proceeds'?-10000000:0)]));
  cash.path=choice(valueOf(data.cash,'path'),['first','move'],'first');
  cash.years=choice(valueOf(data.cash,'years'),['15','20','30'],'30');
  const rows=valueOf(data,'raises');
  const raises=Array.isArray(rows)?rows.slice(0,MAX_RAISES).filter(dict).map(row=>({
    amount:number(valueOf(row,'amount')),
    month:month(valueOf(row,'month')),
    kind:choice(valueOf(row,'kind'),['confirmed','possible'],'confirmed')
  })):[];
  const ready=valueOf(data.done,'cash')===true;
  return {version:1,budget,cash,raises,done:{budget:valueOf(data.done,'budget')===true,cash:ready,timing:ready && valueOf(data.done,'timing')===true}};
}

// Saved copies may carry a savedAt timestamp beside the version 1 fields.
// cleanSnapshot ignores it, so older saves without it still load.
export function savedAtOf(raw) {
  if(typeof raw!=='string'||raw.length>MAX_SAVED_CHARS)return null;
  try{
    const value=JSON.parse(raw)?.savedAt;
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(value))return null;
    const date=new Date(value);
    return Number.isNaN(date.getTime())?null:date;
  }catch{return null;}
}

export function parseSnapshot(raw) {
  if(typeof raw!=='string'||raw.length>MAX_SAVED_CHARS)return null;
  try{return cleanSnapshot(JSON.parse(raw));}catch{return null;}
}

const $=id=>document.getElementById(id);
const formField=(form,name)=>form.elements.namedItem(name);
const readFields=(form,names)=>Object.fromEntries(names.map(name=>[name,formField(form,name)?.value??'']));
const rowData=row=>Object.fromEntries(['amount','month','kind'].map(key=>[key,row.querySelector('[data-raise="'+key+'"]')?.value??'']));
const visible=element=>element && !element.hidden;

export function initProgress() {
  const progress=$('plan-progress'), text=$('plan-progress-text'), confirm=$('plan-confirm-timing');
  const save=$('plan-save'), resume=$('plan-resume'), remove=$('plan-delete'), status=$('plan-store-status');
  const budget=$('budget-form'), budgetOut=$('budget-output'), raises=$('budget-raise-rows'), addRaise=$('budget-add-raise');
  const cash=$('plan-form'), cashOut=$('result-data'), ready=$('ready'), move=$('move-result');
  if(![progress,text,confirm,save,resume,remove,status,budget,budgetOut,raises,addRaise,cash,cashOut,ready,move].every(Boolean))return null;
  const steps=Object.fromEntries([...document.querySelectorAll('[data-plan-step]')].map(node=>[node.dataset.planStep,node]));
  let restoring=false, current={};
  function sync() {
    const budgetDone=visible(budgetOut);
    const cashDone=visible(cashOut);
    const timingAvailable=cashDone && Boolean(ready.textContent.trim()) && (formField(cash,'path')?.value!=='move' || visible(move));
    if(!timingAvailable && confirm.checked)confirm.checked=false;
    confirm.disabled=!timingAvailable;
    const hint=$('plan-timing-hint');
    if(hint)hint.hidden=timingAvailable;
    current={budget:budgetDone,cash:cashDone,timing:timingAvailable && confirm.checked};
    const count=Object.values(current).filter(Boolean).length;
    progress.value=count;
    const line=count+' of 3 steps complete';
    if(text.textContent!==line)text.textContent=line;
    for(const [step,done] of Object.entries(current)){
      if(!steps[step])continue;
      const label=done?'Complete':'Not complete';
      if(steps[step].textContent!==label)steps[step].textContent=label;
      steps[step].dataset.complete=String(done);
    }
    return current;
  }
  const observer=new MutationObserver(sync);
  for(const output of [budgetOut,cashOut,move])observer.observe(output,{attributes:true,attributeFilter:['hidden']});
  observer.observe(ready,{childList:true,characterData:true,subtree:true});
  const timingDirty=e=>{
    if(!restoring&&e.target!==confirm)confirm.checked=false;
    sync();
  };
  for(const event of ['input','change']){
    budget.addEventListener(event,sync);
    cash.addEventListener(event,timingDirty);
    confirm.addEventListener(event,sync);
  }
  cash.addEventListener('submit',()=>{if(!restoring)confirm.checked=false;},true);
  cash.addEventListener('submit',sync);
  budget.addEventListener('submit',sync);
  budget.addEventListener('reset',()=>queueMicrotask(sync));

  const say=message=>{status.textContent=message;};
  let storage;
  try{storage=window.localStorage;}catch{storage=null;}
  function hasSave(){
    try{return storage?storage.getItem(STORE_KEY)!==null:false;}catch{return false;}
  }
  function refreshActions(){
    const saved=hasSave();
    resume.disabled=!saved;
    remove.disabled=!saved;
    if(!saved)disarmDelete();
  }
  let deleteArmed=null;
  const deleteLabel=remove.textContent;
  function disarmDelete(){
    if(deleteArmed){clearTimeout(deleteArmed);deleteArmed=null;}
    remove.textContent=deleteLabel;
  }
  function savedLine(){
    let raw=null;
    try{raw=storage?storage.getItem(STORE_KEY):null;}catch{raw=null;}
    if(raw===null)return '';
    const when=savedAtOf(raw);
    return when?'You have a plan saved on this device from '+when.toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})+'. Choose Resume saved plan to load it.':'You have a plan saved on this device. Choose Resume saved plan to load it.';
  }

  save.addEventListener('click',()=>{
    const snapshot=cleanSnapshot({
      version:1,budget:readFields(budget,BUDGET_FIELDS),cash:readFields(cash,CASH_FIELDS),
      raises:[...raises.querySelectorAll('.budget-raise')].map(rowData),
      done:sync()
    });
    try{
      if(!storage)throw Error('Storage unavailable');
      storage.setItem(STORE_KEY,JSON.stringify({...snapshot,savedAt:new Date().toISOString()}));
      say('Saved on this device. Saving again replaces this copy.');
    }catch{say('Your browser couldn’t save this plan. Your numbers are still on this page.');}
    refreshActions();
  });

  resume.addEventListener('click',()=>{
    let snapshot;
    try{snapshot=storage && parseSnapshot(storage.getItem(STORE_KEY));}
    catch{say('Your browser couldn’t open the saved plan.');return;}
    if(!snapshot){say('There’s no readable saved plan on this device.');refreshActions();return;}
    const x=window.scrollX, y=window.scrollY;
    const event=type=>new Event(type,{bubbles:true});
    restoring=true;
    budget.dataset.planRestoring='true';cash.dataset.planRestoring='true';
    try{
      // Property change can auto-fill a repair amount. Restore the saved amount
      // last and notify the budget tool that this is the chosen input.
      for(const name of BUDGET_FIELDS){
        if(name==='maintenance')continue;
        const field=formField(budget,name);
        if(field)field.value=snapshot.budget[name];
      }
      const property=formField(budget,'property'), maintenance=formField(budget,'maintenance');
      property?.dispatchEvent(event('change'));
      if(maintenance){maintenance.value=snapshot.budget.maintenance;maintenance.dispatchEvent(event('input'));}
      const exampleNote=$('budget-example-note');
      if(exampleNote)exampleNote.hidden=true;
      for(const row of [...raises.querySelectorAll('.budget-raise')]){
        row.querySelector('[data-remove-raise]')?.click();
      }
      for(const record of snapshot.raises){
        addRaise.click();
        const row=raises.lastElementChild;
        for(const key of ['amount','month','kind']){
          const field=row?.querySelector('[data-raise="'+key+'"]');
          if(field)field.value=record[key];
        }
      }
      for(const name of CASH_FIELDS){
        const field=formField(cash,name);
        if(field)field.value=snapshot.cash[name];
      }
      cash.dispatchEvent(event('change'));
      confirm.checked=false;
      if(snapshot.done.budget)budget.requestSubmit();
      if(snapshot.done.cash)cash.requestSubmit();
      if(snapshot.done.timing && visible(cashOut))confirm.checked=true;
      const result=sync();
      const stale=(snapshot.done.budget&&!result.budget)||(snapshot.done.cash&&!result.cash);
      say(stale?'Plan restored. Check any dates or numbers that need updating before recalculating.':'Saved plan restored.');
    } finally {
      restoring=false;
      delete budget.dataset.planRestoring;delete cash.dataset.planRestoring;
      if(document.activeElement!==resume){
        resume.focus({preventScroll:true});
        if(window.scrollX!==x||window.scrollY!==y)window.scrollTo({left:x,top:y,behavior:'instant'});
      }
    }
  });

  remove.addEventListener('click',()=>{
    if(!deleteArmed){
      remove.textContent='Tap again to delete';
      say('This removes the saved copy from this device. The numbers on this page stay.');
      deleteArmed=setTimeout(disarmDelete,6000);
      return;
    }
    disarmDelete();
    try{
      if(!storage)throw Error('Storage unavailable');
      storage.removeItem(STORE_KEY);
      if(document.activeElement===remove)save.focus({preventScroll:true});
      say('Deleted the saved copy. The numbers on this page haven’t changed.');
    }catch{say('Your browser couldn’t delete the saved plan.');}
    refreshActions();
  });
  window.addEventListener('storage',e=>{if(e.key===STORE_KEY||e.key===null)refreshActions();});

  refreshActions();
  if(!storage){
    save.disabled=true;
    say('This browser isn’t letting the page save. You can still use the plan and print it.');
  }else{
    const line=savedLine();
    if(line)say(line);
  }
  sync();
  return {sync};
}

if(typeof document!=='undefined')initProgress();
