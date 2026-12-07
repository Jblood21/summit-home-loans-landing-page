import test from 'node:test'; import assert from 'node:assert/strict';
import {makeSampleQuote,utahBasicTitleCharge,lendersTitlePolicy} from '../../dist/mortgage-rates/sample-engine.mjs';
import {quoteReport} from '../../dist/mortgage-rates/quote-report.mjs';
import {buildSamplePdf} from '../../dist/mortgage-rates/sample-pdf.mjs';
const n=s=>Number(String(s).replace(/[$,]/g,'').split(' ')[0]);
const scenario={purpose:'purchase',zip:'84037',county:'Davis County, Utah',price:400000,term:30,creditBand:null,annualTax:2850,annualInsurance:1400,monthlyHoa:35,
  loans:[{product:'FHA35',downMode:'percent',downValue:3.5},{product:'CONV3',downMode:'percent',downValue:3},{product:'CONV5',downMode:'dollars',downValue:40000}]};
test('closing cost lines are itemized and add up to the total for every option',()=>{
  for(const purpose of ['purchase','refinance']){
    const q=makeSampleQuote(purpose==='purchase'?scenario:{...scenario,purpose,refiAmount:300000,
      loans:[{product:'REFI_LOW_RATE'},{product:'REFI_BALANCED'},{product:'REFI_LOW_COST'}]},new Date('2026-12-07T22:48:00Z'));
    const rows=quoteReport(q).closing, at=t=>rows.find(r=>r.title===t);
    const start=rows.findIndex(r=>r.title==='Discount points'), end=rows.findIndex(r=>r.title==='Total estimated closing costs');
    const lines=rows.slice(start,end);
    assert.deepEqual(lines.slice(1).map(r=>r.title),['Underwriting','Credit report','Appraisal','Estimated title fees','Recording'],purpose);
    q.options.forEach((o,i)=>{
      const sum=lines.reduce((s,r)=>s+n(r.values[i]),0)+o.upfrontMiCash;
      assert.equal(Math.round(sum*100),Math.round(n(at('Total estimated closing costs').values[i])*100),purpose+' loan '+(i+1));
    });
  }
});
test('the $400,000 / 84037 scenario uses the Summit fee list amounts',()=>{
  const q=makeSampleQuote(scenario,new Date('2026-12-07T22:48:00Z'));
  assert.deepEqual(q.options.map(o=>o.baseLoan),[386000,388000,360000]);
  assert.deepEqual(q.options.map(o=>o.monthlyTotal),[2764.3,2904.21,2595.03]);
  assert.deepEqual(q.options.map(o=>o.cashToClose),[21110.5,18619,45884]);
  const pdf=new TextDecoder('latin1').decode(buildSamplePdf(q));
  assert.match(pdf,/\(Underwriting\)/); assert.match(pdf,/\/Count 1 /);
});

test('lender title insurance follows the Stewart Utah manual (eff. 2023-04-10)',()=>{
  assert.equal(utahBasicTitleCharge(400000),1871);
  assert.equal(utahBasicTitleCharge(386000),1833.5); // rounds up to $390,000
  assert.equal(utahBasicTitleCharge(360000),1721);
  assert.equal(lendersTitlePolicy(386000,false),1211); // 66% extended loan policy, rounded up
  assert.equal(lendersTitlePolicy(360000,false),1136);
  assert.equal(lendersTitlePolicy(300000,true),898);   // 60% on a refinance
});
