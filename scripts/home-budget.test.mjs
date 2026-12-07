import assert from 'node:assert/strict';
import {modelBudget,parseMonth} from '../dist/home-plan/budget.mjs';

const now=parseMonth('2026-12');
const sample={now,buy:now+7,takeHome:7200,oldHousing:1850,oldUtility:155,essentials:[625,560,350,275,420,90],
  flex:[{label:'Restaurants',amount:370},{label:'Apps',amount:125},{label:'Hobbies',amount:150},{label:'Shopping',amount:280},{label:'Travel',amount:210},{label:'Other',amount:45}],
  newCosts:[2450,260,125,80,45,245,250],saved:36000,target:50000,monthlySave:2100,
  raises:[{amount:300,month:now+3,kind:'confirmed'},{amount:500,month:now+6,kind:'possible'}]};
assert.equal(parseMonth('2027-01'),now+1);
assert.equal(parseMonth('2027-13'),null);
assert.equal(parseMonth('2026-1'),null);
assert.equal(parseMonth(''),null);

const r=modelBudget(sample);
assert.equal(r.oldCost,200500);
assert.equal(r.newCost,345500);
assert.equal(r.essential,232000);
assert.equal(r.flexible,118000);
assert.equal(r.before,169500);
assert.equal(r.after,54500);
assert.equal(r.whatIf,104500);
assert.equal(r.confirmedCash.cash,4906500);
assert.equal(r.confirmedCash.gap,93500);
assert.equal(r.possibleCash.cash,4917000);
assert.equal(r.possibleCash.gap,83000);
assert.equal(r.trimGoal,155500);
assert.equal(r.trims[0].label,'Restaurants');
assert.equal(r.remaining,37500);
assert.equal(r.trims.reduce((sum,t)=>sum+t.cut,0),118000);
assert(r.trims.every(t=>t.cut<=t.original));

const delayed=modelBudget({...sample,raises:[{amount:900,month:now+8,kind:'possible'},{amount:300,month:now+8,kind:'confirmed'}]});
assert.equal(delayed.after,24500);
assert.equal(delayed.whatIf,24500);
assert.equal(delayed.confirmedCash.cash,4786500);
assert.equal(delayed.possibleCash.cash,4786500);
const closingMonth=modelBudget({...sample,raises:[{amount:425,month:now+7,kind:'confirmed'}]});
assert.equal(closingMonth.after,67000);
assert.equal(closingMonth.confirmedCash.cash,4786500);
const noSaving=modelBudget({...sample,monthlySave:0,raises:[]});
assert.equal(noSaving.confirmedCash.cash,3600000);
assert.equal(noSaving.remaining,0);
assert(noSaving.trims.every(t=>t.cut===0));
assert.equal(modelBudget({...sample,buy:now}).confirmedCash.cash,3600000);
assert.equal(modelBudget({...sample,buy:now-1}),null);
assert.equal(modelBudget({...sample,buy:now+121}),null);
const negative=modelBudget({...sample,takeHome:5000,saved:2000,monthlySave:0,raises:[],buy:now+5});
assert.equal(negative.before,-50500);
assert.equal(negative.confirmedCash.cash,-52500);
assert.equal(negative.confirmedCash.runningDeficit,252500);
assert.equal(negative.confirmedCash.gap,5052500);

const precision=modelBudget({...sample,oldUtility:200.01,oldHousing:345.02,essentials:[25.03,0.01],flex:[],newCosts:[500.01,25.32,47.03],raises:[]});
assert.equal(precision.oldCost,54503);
assert.equal(precision.essential,2504);
assert.equal(precision.newCost,57236);
assert.equal(precision.trims.length,0);
console.log('Home budget tests passed: exact cash and payments, spending categories and trims, same-month and future income, no savings, cash deficits, date edges, and cent precision.');
