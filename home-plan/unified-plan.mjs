import { principalAndInterest } from './plan.mjs';

const monthly=document.querySelector('#budget-form');
const cash=document.querySelector('#plan-form');
const cashOutput=document.querySelector('#result-data');
const info=document.querySelector('#plan-transfer-status');

if(monthly && cash && cashOutput && info){
  const monthField=monthly.elements.namedItem('buyDate');
  const val=(form,key)=>form.elements.namedItem(key);
  const number=(form,key)=>{
    const answer=val(form,key);
    return answer?.value.trim()?Number(answer.value):null;
  };
  const announce=text=>{info.textContent=text;};
  const set=(form,key,amount,changed)=>{
    if(!Number.isFinite(amount))return;
    const field=val(form,key);
    if(!field)return;
    if(field.value===String(amount))return;
    field.value=String(amount);
    field.dispatchEvent(new Event('input',{bubbles:true}));
    changed.push(key);
  };
  // The message goes where the page is about to land: under the result title, or under the section heading if a field is missing.
  const reportAndSubmit=(form,text,fallback)=>{
    const spot=form.checkValidity()
      ?document.querySelector(form===cash?'#result-title':'#budget-results-title')
      :document.querySelector(fallback+' h2');
    spot?.after(info);
    announce(text);
    if(form.checkValidity()) form.requestSubmit();
    else document.querySelector(fallback)?.scrollIntoView();
  };
  document.querySelector('#use-budget-in-cash')?.addEventListener('click',()=>{
    const changed=[];
    const saved=number(monthly,'saved');
    if(saved!==null)set(cash,'saved',Math.floor(saved),changed);
    const income=number(monthly,'takeHome');
    const goal=number(monthly,'monthlySave');
    if(income!==null&&goal!==null){
      const maintained=[...monthly.querySelectorAll('[data-budget-field="essential"],[data-budget-field="flex"]')]
      .reduce((sum,field)=>sum+(Number(field.value)||0),0);
      const cap=Math.max(0,income-(number(monthly,'oldHousing')||0)-(number(monthly,'oldUtility')||0)-maintained);
      set(cash,'monthly',Math.trunc(Math.min(goal,cap)),changed);
    }
    const match=monthField?.value.match(/^(\d{4})-(\d{2})$/);
    if(match){
      const today=new Date(), distance=(+match[1]-today.getFullYear())*12+(+match[2]-1-today.getMonth());
      if(distance>=1&&distance<=120) set(cash,'months',distance,changed);
    }
    reportAndSubmit(cash,changed.length?'Your budget numbers are in the cash plan now. The monthly savings amount uses today’s income, before any planned raises.':'The cash plan already has these numbers. Add a home price there if you haven’t yet.','#planner');
  });
  document.querySelector('#use-cash-in-budget')?.addEventListener('click',()=>{
    if(cashOutput.hidden)return;
    const raw=cashOutput.dataset.planHighCashGoal;
    const target=raw?Number(raw):NaN;
    if(!Number.isFinite(target))return;
    const changed=[];
    set(monthly,'target',Math.ceil(target),changed);
    const months=number(cash,'months');
    if(months!==null&&!monthField.value){
      const now=new Date(), next=new Date(now.getFullYear(),now.getMonth()+months,1);
      monthField.value=`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,'0')}`;
      monthField.dispatchEvent(new Event('input',{bubbles:true}));
    }
    reportAndSubmit(monthly,'Your cash target is in the monthly budget now.','#monthly-budget');
  });
  document.querySelector('#use-payment-in-budget')?.addEventListener('click',()=>{
    if(cashOutput.hidden)return;
    const rate=number(cash,'rate'), upper=number(cash,'high')??number(cash,'low');
    const down=number(cash,'down'), term=number(cash,'years');
    if(rate===null||upper===null||down===null||term===null){
      document.querySelector('#planner h2')?.after(info);
      announce('Add an interest rate and calculate the cash plan to estimate principal and interest.');
      document.querySelector('#planner')?.scrollIntoView();
      return;
    }
    const estimate=principalAndInterest(upper*(1-down/100),rate,term);
    if(!Number.isFinite(estimate))return;
    const changed=[];
    set(monthly,'mortgage',Math.round(estimate),changed);
    reportAndSubmit(monthly,'Your estimated principal and interest is in the monthly budget. Taxes, insurance, and other costs stay separate.','#monthly-budget');
  });
  const printPlan=()=>{
    const budgetOut=document.querySelector('#budget-output');
    if(cashOutput.hidden && (!budgetOut || budgetOut.hidden)){
      const where=document.querySelector('#plan-store-status');
      if(where)where.textContent='There’s nothing to print yet. Compare your monthly budget or calculate your cash plan first.';
      document.querySelector('#my-home-plan')?.scrollIntoView();
      return;
    }
    document.body.classList.add('plan-combined-print');
    window.print();
    document.body.classList.remove('plan-combined-print');
  };
  document.querySelector('#plan-print-summary')?.addEventListener('click',printPlan);
  document.querySelector('#plan-print-handoff')?.addEventListener('click',printPlan);
  window.addEventListener('afterprint',()=>document.body.classList.remove('plan-combined-print'));
}
