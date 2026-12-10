import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeSampleQuote,utahBasicTitleCharge,lendersTitlePolicy} from '../../dist/mortgage-rates/sample-engine.mjs';
import {quoteReport} from '../../dist/mortgage-rates/quote-report.mjs';
import {buildSamplePdf} from '../../dist/mortgage-rates/sample-pdf.mjs';
const scenario={purpose:'purchase',zip:'84037',county:'Davis County, Utah',price:400000,term:30,creditBand:null,annualTax:2850,annualInsurance:1400,monthlyHoa:35,
  program:'CONV3',downMode:'percent',downValue:3};
const fha={...scenario,program:'FHA35',downValue:3.5};
const tenDown={...scenario,program:'CONV5',downMode:'dollars',downValue:40000};
const refi={...scenario,purpose:'refinance',refiAmount:300000};
const when=new Date('2026-12-07T22:48:00Z');
const row=(r,t)=>r.payment.find(x=>x.title===t);
const pdfText=q=>new TextDecoder('latin1').decode(buildSamplePdf(q));

test('results show rate, APR, points, down payment, repayment term and the payment breakdown, in that order',()=>{
  const r=quoteReport(makeSampleQuote(scenario,when));
  assert.deepEqual(r.labels,['Lower rate','Balanced','Lower cost']);
  assert.deepEqual(r.payment.map(x=>x.title),['Purchase price','Down payment','Base loan / LTV','Total loan amount',
    'Interest rate','APR','Discount points','Repayment term','Principal & interest','Initial mortgage insurance','Property taxes',
    'Homeowners insurance','HOA dues','Estimated monthly payment','Mortgage insurance lasts','Payment after it ends']);
  assert.deepEqual(row(r,'Interest rate').values,['5.500%','5.875%','6.375%']);
  assert.deepEqual(row(r,'APR').values,['6.237%','6.519%','6.966%']);
  assert.equal(row(r,'APR').style,row(r,'Interest rate').style); // equal prominence
  assert.deepEqual(row(r,'Discount points').values,['$7,275.00 / 1.875%','$2,910.00 / 0.75%','$0.00']);
  assert.deepEqual(row(r,'Down payment').values,Array(3).fill('$12,000.00 / 3%'));
  assert.deepEqual(row(r,'Repayment term').values,Array(3).fill('360 monthly payments'));
  assert.deepEqual(row(r,'Principal & interest').values,['$2,203.02','$2,295.17','$2,420.62']);
  assert.deepEqual(row(r,'Initial mortgage insurance').values,Array(3).fill('$219.87'));
  assert.deepEqual(row(r,'Estimated monthly payment').values,['$2,812.06','$2,904.21','$3,029.66']);
  assert.deepEqual(r.summary[0],['Loan program','Conventional']);
});

test('conventional: how long mortgage insurance lasts and the payment after it, as prominent as the total',()=>{
  const r=quoteReport(makeSampleQuote(scenario,when));
  assert.deepEqual(row(r,'Mortgage insurance lasts').values,['131 payments','136 payments','143 payments']);
  assert.deepEqual(row(r,'Payment after it ends').values,['$2,592.19','$2,684.34','$2,809.79']);
  for(const t of ['Mortgage insurance lasts','Payment after it ends'])assert.equal(row(r,t).style,row(r,'Estimated monthly payment').style);
  // No mortgage insurance at 80% or less: both rows are left out.
  for(const q of [{...tenDown,downValue:80000},refi])assert.equal(row(quoteReport(makeSampleQuote(q,when)),'Mortgage insurance lasts'),undefined);
  assert.ok(row(quoteReport(makeSampleQuote({...tenDown,downValue:79999},when)),'Mortgage insurance lasts'));
});

test('FHA: the payment leaves out mortgage insurance, says so, and shows the first-year amount on its own row',()=>{
  const r=quoteReport(makeSampleQuote(fha,when));
  assert.deepEqual(r.payment.map(x=>x.title).slice(-6),['Principal & interest','Property taxes','Homeowners insurance','HOA dues',
    'Monthly payment before mortgage insurance*','Mortgage insurance, first year']);
  assert.deepEqual(row(r,'Upfront mortgage insurance').values,Array(3).fill('$6,755.00'));
  assert.deepEqual(row(r,'APR').values,['5.929%','6.203%','6.625%']); // the APR still counts every premium
  assert.deepEqual(row(r,'Monthly payment before mortgage insurance*').values,['$2,497.56','$2,588.49','$2,712.46']);
  assert.deepEqual(row(r,'Mortgage insurance, first year').values,['$175.73','$175.81','$175.91']);
  assert.equal(r.takeaway,'Loan 1 shows $215 less per month than Loan 3, with $7,720 more in points.');
  const line=o=>quoteReport(makeSampleQuote({...fha,...o},when)).rateNotes[0];
  assert.equal(line({}),'* These payments don’t include FHA mortgage insurance. Your actual payment will be higher.');
  assert.equal(line({annualTax:null,monthlyHoa:null}),'* These payments don’t include FHA mortgage insurance or the property taxes, insurance or dues you left blank. Your actual payment will be higher.');
  assert.equal(line({monthlyHoa:null}),'* These payments don’t include FHA mortgage insurance or HOA dues. Your actual payment will be higher.');
});

test('blank taxes, insurance or dues: one line first under the table',()=>{
  const report=o=>quoteReport(makeSampleQuote({...scenario,...o},when));
  for(const o of [{annualTax:null},{annualInsurance:null},{annualTax:null,annualInsurance:null,monthlyHoa:null}]){
    const r=report(o);
    assert.equal(r.rateNotes[0],'* This payment doesn’t include the property taxes, insurance or dues you left blank. Your actual payment will be higher.');
    assert.equal(r.paymentNote,r.rateNotes[0]);
    assert.ok(row(r,'Monthly payment shown*')&&row(r,'Payment after it ends*'));
  }
  assert.deepEqual(row(report({annualTax:null}),'Monthly payment shown*').values,['$2,574.56','$2,666.71','$2,792.16']);
  assert.equal(report({monthlyHoa:null}).rateNotes[0],'* This payment doesn’t include HOA dues.');
  assert.equal(report({annualTax:0,annualInsurance:0,monthlyHoa:0}).paymentNote,null); // an entered 0 isn't blank
});

test('a second home, rental or undecided use says the sample is for a primary home',()=>{
  const q=makeSampleQuote(scenario,when), line='These sample rates are for a primary home. Call Summit about a second home or rental.';
  for(const occupancy of ['Second home','Investment property','Not sure yet']){
    assert.equal(quoteReport({...q,occupancy}).rateNotes[0],line);
    assert.ok(pdfText({...q,occupancy}).includes('('+line+')'));
  }
  assert.ok(!quoteReport({...q,occupancy:'Primary home'}).rateNotes.includes(line));
});

test('no closing cost, fee, lender credit or cash to close rows on the results',()=>{
  for(const q of [makeSampleQuote(scenario,when),makeSampleQuote(fha,when),makeSampleQuote(refi,when)]){
    const r=quoteReport(q);
    assert.equal(r.closing,undefined);
    const text=JSON.stringify(r);
    for(const gone of [/cash to close/i,/closing cost/i,/Underwriting/,/Appraisal/,/title fees/i,/Recording/,/paid at closing/i,/at closing/i])
      assert.doesNotMatch(text,gone);
  }
});

test('refinance hides the down payment and counts term*12 monthly payments',()=>{
  const r=quoteReport(makeSampleQuote({...refi,term:15},when));
  assert.equal(row(r,'Down payment'),undefined);
  assert.deepEqual(row(r,'Repayment term').values,Array(3).fill('180 monthly payments'));
  assert.deepEqual(row(r,'Discount points').values,['$5,625.00 / 1.875%','$2,250.00 / 0.75%','$0.00']);
});

test('lines under the options: credit band, rate time, rate-change warning',()=>{
  const notSure=quoteReport(makeSampleQuote(scenario,when));
  assert.deepEqual(notSure.rateNotes,['Displayed rates are based on a 760–779 credit score.','Rates as of Dec 7, 2026, 3:48 PM MT.',
    'Rates could change or may not be available at commitment or closing.']);
  assert.equal(quoteReport(makeSampleQuote({...scenario,creditBand:'700–719'},when)).rateNotes[0],'Displayed rates are based on a 700–719 credit score.');
  assert.equal(quoteReport(makeSampleQuote({...scenario,creditBand:'599 & below'},when)).rateNotes[0],'Displayed rates are based on a 599 or below credit score.');
  // A quote object without the engine's band (older callers) still falls back to the assumed band.
  const q=makeSampleQuote(scenario,when); delete q.pricedCreditBand;
  assert.equal(quoteReport(q).rateNotes[0],'Displayed rates are based on a 760–779 credit score.');
});

test('the takeaway compares monthly payment and points only',()=>{
  assert.equal(quoteReport(makeSampleQuote(refi,when)).takeaway,'Loan 1 shows $166 less per month than Loan 3, with $5,625 more in points.');
  const all=makeSampleQuote(scenario,when), one={...all,options:[all.options[1]]};
  assert.equal(quoteReport(one).takeaway,'Loan 1: $2,904.21 shown per month, with $2,910.00 in points.');
  assert.equal(quoteReport({...one,options:[{...one.options[0],points:-1200}]}).takeaway,'Loan 1: $2,904.21 shown per month, with a $1,200.00 lender credit.');
  const q=makeSampleQuote(scenario,when);
  assert.equal(quoteReport({...q,options:q.options.map(o=>({...o,points:2000}))}).takeaway,'Loan 1 shows the lowest monthly payment. Points are the same for all options.');
  assert.equal(quoteReport({...q,options:q.options.map((o,i)=>({...o,points:1000*(i+1)}))}).takeaway,'No other option here shows a lower monthly payment or fewer points than Loan 1.');
  assert.equal(row(quoteReport({...one,options:[{...one.options[0],points:-1200}]}),'Discount points').values[0],'$1,200.00 lender credit');
});

test('the PDF matches the screen: one page, same rows, rate lines, no cash to close',()=>{
  // Every row title, amount and note on screen is in the PDF, and everything stays above the footer.
  const blank={annualTax:null,annualInsurance:null,monthlyHoa:null};
  for(const input of [scenario,fha,tenDown,refi,{...scenario,...blank},{...fha,...blank},{...refi,refiAmount:390000,...blank}]){
    const q={...makeSampleQuote(input,when),occupancy:'Investment property'}, report=quoteReport(q), out=pdfText(q);
    const plain=s=>s.replace(/[‘’]/g,"'").replace(/–/g,'-');
    const puts=[...out.matchAll(/Tf 1 0 0 1 (\S+) (\S+) Tm \((.*)\) Tj/g)].map(m=>({y:Number(m[2]),text:m[3]}));
    const joined=puts.map(p=>p.text).join(' ');
    for(const r of report.payment){assert.ok(joined.includes(plain(r.title)),r.title);for(const v of r.values)assert.ok(puts.some(p=>p.text===v),r.title+' '+v);}
    for(const text of [...report.rateNotes,report.takeaway])assert.ok(joined.includes(plain(text)),text);
    const body=puts.filter(p=>p.y!==37);
    assert.ok(Math.min(...body.map(p=>p.y))>60,'fits above the footer');
  }
  // What the payment leaves out prints at the table's size in navy, not small gray.
  assert.match(pdfText(makeSampleQuote(fha,when)),/0\.07 0\.16 0\.30 rg BT \/F2 9\.1 Tf [^\n]*\(\* These payments don't include FHA mortgage insurance\./);
  const q=makeSampleQuote(scenario,when);
  const pdf=pdfText(q);
  assert.match(pdf,/\/Count 1 /); assert.match(pdf,/\/MediaBox \[0 0 612 792\]/);
  assert.match(pdf,/SAMPLE ONLY \\225 NOT A LIVE QUOTE/);
  for(const text of ['(APR)','(Interest rate)','(Discount points)','(Down payment)','(360 monthly payments)','(6.519%)','($2,910.00 / 0.75%)','($2,904.21)','(136 payments)','($2,684.34)',
    '(Displayed rates are based on a 760-779 credit score.)','(Rates as of Dec 7, 2026, 3:48 PM MT.)',
    '(Rates could change or may not be available at commitment or closing.)','(See rate assumptions: summithomeloans.com/rate-assumptions/)',
    '(Loan 1 shows $218 less per month than Loan 3, with $7,275 more in points.)'])
    assert.ok(pdf.includes(text),text);
  for(const gone of [/CASH TO CLOSE/i,/Underwriting/,/title fees/i,/closing costs/i,/owner's title/i])assert.doesNotMatch(pdf,gone);
});

test('the result markup has the rate lines and no closing table on both pages; hero promises the payment only',()=>{
  for(const page of ['dist/mortgage-rates/index.html','dist/index.html']){
    const html=readFileSync(new URL('../../'+page,import.meta.url),'utf8');
    assert.match(html,/<ul id="qw-rate-notes" class="qw-rate-notes"><\/ul>\s*<p class="qw-rate-link"><a href="\/rate-assumptions\/">See rate assumptions<\/a><\/p>/,page);
    assert.doesNotMatch(html,/qw-closing-table|<h3>Estimated cash to close<\/h3>/,page);
    assert.doesNotMatch(html,/see what you’d pay each month and what you’d need at closing/,page);
    assert.match(html,/Sample only\. Not a live quote\./,page);
  }
  const home=readFileSync(new URL('../../dist/index.html',import.meta.url),'utf8');
  assert.match(home,/<span>Get my numbers<\/span><small>See sample rates and payments for up to three loan options\.<\/small>/);
  assert.doesNotMatch(home,/monthly payment and cash to close/);
});

test('the engine still itemizes every fee and the lines add up (kept for the follow-up after contact)',()=>{
  for(const q of [scenario,fha,tenDown,refi].map(x=>makeSampleQuote(x,when))){
    q.options.forEach(o=>{
      assert.equal(Math.round(o.fees.reduce((s,f)=>s+f.amount,0)*100),Math.round(o.feesTotal*100));
      assert.equal(Math.round(o.cashToClose*100),Math.round((o.downPayment+o.points+o.feesTotal+o.upfrontMiCash)*100));
    });
  }
  assert.deepEqual(makeSampleQuote(fha,when).options.map(o=>o.cashToClose),[25453,21110.5,17733]);
  assert.deepEqual(makeSampleQuote(scenario,when).options.map(o=>o.cashToClose),[22984,18619,15709]);
  assert.deepEqual(makeSampleQuote(tenDown,when).options.map(o=>o.cashToClose),[49934,45884,43634]);
});

test('lender title insurance follows the Stewart Utah manual (eff. 2023-04-10)',()=>{
  assert.equal(utahBasicTitleCharge(400000),1871);
  assert.equal(utahBasicTitleCharge(386000),1833.5); // rounds up to $390,000
  assert.equal(utahBasicTitleCharge(360000),1721);
  assert.equal(lendersTitlePolicy(386000,false),1211); // 66% extended loan policy, rounded up
  assert.equal(lendersTitlePolicy(360000,false),1136);
  assert.equal(lendersTitlePolicy(300000,true),898);   // 60% on a refinance
});
