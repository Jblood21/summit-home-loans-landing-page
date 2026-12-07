const add = amounts => amounts.reduce((sum,n) => sum + n, 0);
const max0 = n => Math.max(0,n);
const cents = n => Math.round(n * 100);
const usd = n => n / 100;
const kinds = {confirmed:'Confirmed',possible:'Possible'};
const monthNames = new Intl.DateTimeFormat('en-US',{month:'short', year:'numeric', timeZone:'UTC'});
const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const dollar = n => money.format(usd(n)).replace(/\.00$/, '');

export function parseMonth(value) {
  const tokens = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  return tokens ? Number(tokens[1]) * 12 + Number(tokens[2]) - 1 : null;
}
const yearMonth = i => `${Math.floor(i/12)}-${String(i%12+1).padStart(2,'0')}`;
const dateLabel = i => monthNames.format(new Date(Date.UTC(Math.floor(i/12),i%12,1)));

export function modelBudget({now,buy,takeHome,oldHousing,oldUtility,essentials,flex,newCosts,saved,target,monthlySave,raises=[]}) {
  if (!Number.isInteger(now) || !Number.isInteger(buy) || buy < now || buy > now + 120) return null;
  const oldCost = cents(oldHousing) + cents(oldUtility);
  const newCost = add(newCosts.map(cents));
  const essential = add(essentials.map(cents));
  const flexible = add(flex.map(row=>cents(row.amount)));
  const nonHousing = essential + flexible;
  const take = cents(takeHome);
  const goal = cents(target);
  const savingGoal = cents(monthlySave);
  const startCash = cents(saved);
  const changes = raises.map(r=>({...r,cents:cents(r.amount)})).sort((a,b) => a.month-b.month);
  const incomeAt = (month, includePossible) => take + add(changes.filter(r=>r.month<=month && (includePossible || r.kind==='confirmed')).map(r=>r.cents));
  const incomeLeft = (month, includePossible, houseCost) => incomeAt(month,includePossible)-houseCost-nonHousing;

  function beforeBuying(possible) {
    let cash = startCash, shortSavingMonths = 0, runningDeficit = 0;
    for(let month=now; month<buy; month++){
      const margin = incomeLeft(month,possible,oldCost);
      if(margin<savingGoal) shortSavingMonths++;
      if(margin<0) runningDeficit -= margin;
      cash += margin<0 ? margin : Math.min(margin,savingGoal);
    }
    return {cash,gap:max0(goal-cash),shortSavingMonths,runningDeficit};
  }
  const before = take - oldCost - nonHousing;
  const after = incomeLeft(buy,false,newCost);
  const whatIf = incomeLeft(buy,true,newCost);
  const confirmedCash = beforeBuying(false);
  const possibleCash = beforeBuying(true);
  const trimGoal = max0(savingGoal-after);
  let remaining = trimGoal;
  const allowed = flex.filter(r=>r.amount>0).sort((a,b)=>b.amount-a.amount);
  const trims = [];
  for(const row of allowed) {
    if(trimGoal && !remaining) break;
    const original = cents(row.amount), cut = trimGoal ? Math.min(original,remaining) : 0;
    if(trimGoal && cut<=0) continue;
    trims.push({label:row.label,original,cut});
    remaining -= cut;
  }
  return {oldCost,newCost,essential,flexible,nonHousing,before,after,whatIf,confirmedCash,possibleCash,trimGoal,remaining,trims,target:goal,savingGoal,changes,buy,now,incomeAt,
    confirmedPay:incomeAt(buy,false),possiblePay:incomeAt(buy,true), hasPossible:changes.some(r=>r.kind==='possible')};
}

if(typeof document!=='undefined'){
  const $ = id => document.getElementById(id);
  const form=$('budget-form');
  if(form){
    const props = { condo:['Condo',100], townhome:['Townhome',150], house:['Single-family house',250], multi:['Two- to four-unit home',350] };
    const flexLabels={dining:'Restaurants and takeout',subscriptions:'Apps and subscriptions',fun:'Entertainment and hobbies',shopping:'Clothes and other shopping',travel:'Travel and gifts',flexOther:'Other flexible costs'};
    const initial=$('budget-status').textContent;
    const note=$('budget-maintenance-note'), baseNote=note.textContent;
    const purchase=form.elements.namedItem('buyDate');
    const today = new Date();
    const now=today.getFullYear()*12+today.getMonth();
    purchase.min=yearMonth(now); purchase.max=yearMonth(now+120);
    const error=$('budget-error'), changes=$('budget-raise-rows');
    let maintenanceEdited=false;
    const val = name => form.elements.namedItem(name);
    const n = field => field.value.trim() ? Number(field.value) : 0;
    const dollars = name => n(val(name));
    const say = (id,t) => $(id).textContent=t;
    const rows = () => [...changes.querySelectorAll('.budget-raise')];
    const isPrint = () => document.body.classList.contains('budget-print');
    const clearResult = () => {
      $('budget-output').hidden=true; error.hidden=true;
      say('budget-status',initial);
    };
    const showError = (text, field) => {
      error.textContent=text;error.hidden=false;
      if(field){const details=field.closest('details');if(details)details.open=true;field.focus();}
    };
    const renderMaintenance = () => {
      const selected=props[val('property').value];
      if(!selected){note.textContent=baseNote;return;}
      if(!maintenanceEdited) val('maintenance').value=String(selected[1]);
      const guidance=val('property').value === 'condo' || val('property').value === 'townhome' ?
        'Check what the HOA actually covers before setting your amount.' : 'Use the home’s condition and repairs you might need to plan for.';
      note.textContent=(maintenanceEdited ? `Your repair amount is unchanged. ` : `${selected[0]} sample: ${dollar(cents(selected[1]))} a month. Edit it for the home you’re considering. `)+guidance;
    };
    const updateRows = () => {
      const list=rows();
      list.forEach((r,i) => r.querySelector('legend').textContent=`Income change ${i+1}`);
      $('budget-add-raise').disabled=list.length>=12;
    };
    function addRaise(record={},focus=true){
      if(rows().length>=12)return;
      const content=$('budget-raise-template').content.cloneNode(true);
      const amount=content.querySelector('[data-raise="amount"]'), month=content.querySelector('[data-raise="month"]');
      month.min=yearMonth(now);month.max=yearMonth(now+120);
      if(record.amount)amount.value=String(record.amount);
      if(record.month!==undefined)month.value=yearMonth(record.month);
      if(record.kind)content.querySelector('[data-raise="kind"]').value=record.kind;
      changes.append(content);updateRows();
      if(focus)amount.focus();
    }
    $('budget-add-raise').addEventListener('click',()=>addRaise({},!form.dataset.planRestoring));
    changes.addEventListener('click',e=>{
      const button=e.target.closest('[data-remove-raise]');if(!button)return;
      button.closest('fieldset').remove();updateRows();clearResult();$('budget-add-raise').focus();
    });

    form.addEventListener('input',event=>{
      if(event.target.name==='maintenance')maintenanceEdited=true;
      clearResult();
    });
    form.addEventListener('change',event=>{
      if(event.target.name==='property')renderMaintenance();
      clearResult();
    });
    form.addEventListener('reset',()=>{
      changes.replaceChildren();updateRows();clearResult();
      $('budget-example-note').hidden=true;maintenanceEdited=false;note.textContent=baseNote;
      requestAnimationFrame(()=>val('takeHome').focus());
    });
    $('budget-example').addEventListener('click',()=>{
      const sample={takeHome:7200,oldHousing:1850,oldUtility:155,groceries:625,transport:560,debt:350,insurance:275,care:420,essOther:90,dining:370,subscriptions:125,fun:150,shopping:280,travel:210,flexOther:45,saved:36000,target:50000,monthlySave:2100,mortgage:2450,tax:260,homeInsurance:125,mi:80,hoa:45,newUtility:245,maintenance:250};
      Object.entries(sample).forEach(([key,amount])=>{val(key).value=String(amount)});
      val('property').value='house';maintenanceEdited=false;renderMaintenance();
      purchase.value=yearMonth(now+7);
      changes.replaceChildren();addRaise({amount:300,month:now+3,kind:'confirmed'},false);addRaise({amount:500,month:now+6,kind:'possible'},false);
      $('budget-example-note').hidden=false;clearResult();form.requestSubmit();
    });

    const listItem = text => {const li=document.createElement('li');li.textContent=text;return li;};
    const compareLine = (label,value,desc) => {
      const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=dollar(value);row.append(dt,dd);
      if(desc){const note=document.createElement('small');note.textContent=desc;row.append(note);}
      return row;
    };
    const direction=n=>n<0?`be ${dollar(-n)} short`:n===0?'have no money left after expenses':`have ${dollar(n)} left after expenses`;
    const cashLine = ({cash,gap}) => cash<0 ? `Monthly shortfalls would use up your savings and leave ${dollar(-cash)} of expenses uncovered before you buy. You’d be ${dollar(gap)} short of your cash target.` :
      `${dollar(cash)} projected cash${gap>0?`; ${dollar(gap)} short of your target`:'; covers your cash target'}.`;

    form.addEventListener('submit',event=>{
      event.preventDefault();error.hidden=true;
      const invalid=[...form.elements].find(field=>field.willValidate && !field.validity.valid);
      if(invalid){const details=invalid.closest('details');if(details)details.open=true;invalid.reportValidity();return;}
      const buy=parseMonth(purchase.value);
      if(buy===null || buy<now || buy>now+120){showError('Enter a purchase month from this month to ten years from now.',purchase);return;}
      const raises=[];
      for(const row of rows()){
        const amount=row.querySelector('[data-raise="amount"]'), month=row.querySelector('[data-raise="month"]');
        if(!amount.value && !month.value)continue;
        if(!amount.value){showError('Enter a net monthly amount for this income change, or remove it.',amount);return;}
        const when=parseMonth(month.value);
        if(when===null || when<now || when>now+120){showError('Choose when this income change could start.',month);return;}
        raises.push({amount:n(amount),month:when,kind:row.querySelector('[data-raise="kind"]').value});
      }
      const r=modelBudget({now,buy,takeHome:dollars('takeHome'),oldHousing:dollars('oldHousing'),oldUtility:dollars('oldUtility'),
        essentials:[...form.querySelectorAll('[data-budget-field="essential"]')].map(n),
        flex:[...form.querySelectorAll('[data-budget-field="flex"]')].map(f=>({label:flexLabels[f.name],amount:n(f)})),
        newCosts:['mortgage','tax','homeInsurance','mi','hoa','newUtility','maintenance'].map(dollars),saved:dollars('saved'),target:dollars('target'),monthlySave:dollars('monthlySave'),raises});
      if(!r)return;
      say('budget-status',`In ${dateLabel(buy)}, you’d ${direction(r.after)} with only confirmed income counted.`);
      const difference=r.newCost-r.oldCost;
      say('budget-housing-change',difference===0 ? 'The housing costs you entered don’t change after you buy.' :
        `Your monthly housing costs go ${difference>0?'up':'down'} by ${dollar(Math.abs(difference))} after buying.`);
      const facts=[
        compareLine('Current housing and utilities',r.oldCost),compareLine('New housing, utilities and repairs',r.newCost),
        compareLine('Essential spending you entered',r.essential),compareLine('Flexible spending you entered',r.flexible),
        compareLine('Left each month before buying',r.before,`With ${dollar(cents(dollars('takeHome')))} in current take-home pay`),
        compareLine('Left monthly after buying, before savings',r.after,`With ${dollar(r.confirmedPay)} in take-home pay, including only confirmed changes by ${dateLabel(buy)}`)
      ];
      if(r.savingGoal>0)facts.push(compareLine('Left after planned monthly savings',r.after-r.savingGoal,`With ${dollar(r.savingGoal)} set aside each month`));
      if(r.hasPossible)facts.push(compareLine('Left monthly if possible increases come through',r.whatIf,`With ${dollar(r.possiblePay)} in take-home pay from increases that start by ${dateLabel(buy)}`));
      $('budget-comparison').replaceChildren(...facts);
      const hasTarget=val('target').value.trim()!=='';
      const cashProjection=record=>hasTarget?cashLine(record):record.cash<0?`${dollar(-record.cash)} in expenses uncovered.`:`${dollar(record.cash)} projected cash.`;
      const separation = r.hasPossible ? ` With possible increases: ${cashProjection(r.possibleCash)}` : '';
      say('budget-cash',`${hasTarget?`Target: ${dollar(r.target)}.`:'No cash target entered.'} Confirmed-income case: ${cashProjection(r.confirmedCash)}${separation}`);
      const basis=buy===now?'Buying this month means no additional months of saving.':
        `Adds up to ${dollar(r.savingGoal)} each month before buying, limited to what’s left after expenses. Monthly shortfalls come out of savings.`;
      say('budget-cash-note',basis);
      $('budget-raise-result').hidden = !r.changes.length;
      $('budget-raise-summary').replaceChildren(...r.changes.map(row=>{
        let when=row.month===buy?'Counts in the closing-month budget, but not toward cash saved before closing.':'Counts from that month forward.';
        if(row.month>buy){
          const margin=r.incomeAt(row.month,row.kind==='possible')-r.newCost-r.nonHousing-r.savingGoal;
          const basis=row.kind==='possible'?'If the possible increases by then come through':'With confirmed income only';
          when=`It won’t change the closing-month budget. ${basis}, the monthly budget after expenses and planned savings would be ${margin<0?dollar(-margin)+' short':dollar(margin)+' left'} starting then.`;
        }
        return listItem(`${kinds[row.kind]}: ${dollar(row.cents)} more take-home starting ${dateLabel(row.month)}. ${when}`);
      }));
      const chosen=r.trimGoal>0 ? r.trims : r.trims.slice(0,3);
      let trimMessage;
      if(!r.trimGoal)trimMessage='Your confirmed-income budget covers the expenses and monthly savings goal you entered. If you want more room, here are your largest flexible expenses.';
      else if(r.after<0)trimMessage=`You’re ${dollar(-r.after)} short after buying${r.savingGoal>0?` and would need ${dollar(r.trimGoal)} of room to keep saving ${dollar(r.savingGoal)} a month`:''}. ${r.trims.length?'See how much you’d have to cut from the flexible categories you entered.':'No flexible costs are entered to trim.'}`;
      else trimMessage=`You’d need another ${dollar(r.trimGoal)} a month to keep saving ${dollar(r.savingGoal)}. ${r.trims.length?'See what you could cut from what you already spend.':'No flexible costs are entered to trim.'}`;
      if(r.remaining && r.trims.length)trimMessage+=` Even cutting all of these amounts leaves ${dollar(r.remaining)} unfilled. Recheck the housing cost or savings goal before relying on this plan.`;
      if(!r.trimGoal && !chosen.length)trimMessage='Your confirmed-income budget covers the expenses and monthly savings goal you entered. There are no flexible amounts to review.';
      say('budget-trim-text',trimMessage);
      $('budget-trims').replaceChildren(...chosen.map(row=>listItem(`${row.label}: ${dollar(row.original)} a month${row.cut?`. To cover the gap, this example cuts ${dollar(row.cut)}.`:'.'}`)));
      $('budget-output').hidden=false;if(!form.dataset.planRestoring)$('budget-results-title').focus();
    });
    $('budget-print').addEventListener('click',()=>{
      if(isPrint()) return;
      document.body.classList.add('budget-print');window.print();
    });
    window.addEventListener('afterprint',()=>document.body.classList.remove('budget-print'));
  }
}
