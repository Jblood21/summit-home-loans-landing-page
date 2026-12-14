export const creditBands=Object.freeze(['780+','760–779','740–759','720–739','700–719','680–699','660–679','640–659','620–639','600–619','599 & below']);
// Band the sample rates are described as priced at when the visitor picks "Not sure" (Alan, 2026-12-09: "based on a 760 credit score").
export const assumedCreditBand='760–779';
const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:2});
const bigCurrency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const date=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Denver'});
export const money=x=>Number.isFinite(x)?currency.format(x):'Not entered';
const pct=x=>Number.isFinite(x)?x.toFixed(3)+'%':'Not shown';
const ltv=(q,o)=>Number.isFinite(q.price)&&q.price>0&&Number.isFinite(o.baseLoan)?(100*o.baseLoan/q.price).toFixed(2)+'%':'Not shown';
const points=o=>!Number.isFinite(o.points)?'Not shown':o.points<0?money(-o.points)+' lender credit':
  money(o.points)+(o.points>0&&Number.isFinite(o.pointsPct)?' / '+Number(o.pointsPct.toFixed(3))+'%':'');
// Lines shown under the options on screen and on the PDF (Reg Z 1026.24(d)(2) context; Fla. Stat. 494.00165(1)(b)).
const primaryHomeLine='These sample rates are for a primary home. Call Summit about a second home or rental.';
// What the payment leaves out: one line, first under the table, at the table's size (12 CFR 1026.24(f)(3)(i)(C)).
// FHA's premium changes every year, so FHA payments are shown without it (comment 24(d)(2)-2.ii).
// Wording: docs/compliance/2026-12-09-full-pass-gates.md, M27 and M28.
function leftOutLine(fha,blankTaxOrInsurance,blankDues){
  if(fha)return '* These payments don’t include FHA mortgage insurance'+
    (blankTaxOrInsurance?' or the property taxes, insurance or dues you left blank':blankDues?' or HOA dues':'')+'. Your actual payment will be higher.';
  return blankTaxOrInsurance?'* This payment doesn’t include the property taxes, insurance or dues you left blank. Your actual payment will be higher.':
    blankDues?'* This payment doesn’t include HOA dues.':null;
}
export const rateChangeLine='Rates could change or may not be available at commitment or closing.';
export function quoteReport(q){
  const refi=q.purpose?.toLowerCase()==='refinance';
  const rows=(title,read,style='')=>({title,values:q.options.map(read),style});
  const partial=q.options.some(o=>!Number.isFinite(o.monthlyTotal));
  const stamp=new Date(q.generatedAt);
  const stampText=Number.isFinite(stamp.getTime())?date.format(stamp)+' MT':'Not available';
  const months=Number.isFinite(q.term)?q.term*12:null;
  const pricedBand=[q.pricedCreditBand,q.creditBand,assumedCreditBand].find(b=>creditBands.includes(b));
  const fha=q.program==='FHA';
  const shown=o=>(o.monthlyTotal??o.monthlyKnownTotal)-(fha?o.monthlyMi:0);
  const miEnds=!fha&&q.options.some(o=>o.monthlyMi>0&&o.monthlyMiMonths>0);
  const summary=[
    ...(q.program?[['Loan program',q.program]]:[]),
    ['Loan term', q.term+'-year fixed'],['Estimated FICO', creditBands.includes(q.creditBand)?q.creditBand:'Not sure'],
    ['Property taxes / yr',money(q.annualTax)],['Home insurance / yr',money(q.annualInsurance)],['HOA dues / mo',money(q.monthlyHoa)]
  ];
  const payment=[
    rows(refi?'Home value':'Purchase price',()=>money(q.price)),
    ...(!refi?[rows('Down payment',o=>money(o.downPayment)+' / '+(Number.isFinite(o.downPct)?Number(o.downPct.toFixed(3))+'%':'Not shown'))]:[]),
    rows('Base loan / LTV',o=>money(o.baseLoan)+' / '+ltv(q,o)),
    ...(q.options.some(o=>o.upfrontMi>0)?[rows('Upfront mortgage insurance',o=>money(o.upfrontMi))]:[]),
    rows('Total loan amount',o=>money(o.financedLoan)),
    rows('Interest rate',o=>pct(o.ratePct),'rate'),
    rows('APR',o=>pct(o.aprPct),'rate'),
    rows('Discount points',points),
    rows('Repayment term',()=>months?months+' monthly payments':'Not shown'),
    rows('Principal & interest',o=>money(o.monthlyPi)),
    ...(fha?[]:[rows('Initial mortgage insurance',o=>money(o.monthlyMi))]),
    rows('Property taxes',o=>money(o.monthlyTax)),
    rows('Homeowners insurance',o=>money(o.monthlyInsurance)),
    rows('HOA dues',o=>money(o.monthlyHoa)),
    rows(fha?'Monthly payment before mortgage insurance*':partial?'Monthly payment shown*':'Estimated monthly payment',o=>money(shown(o)),'total'),
    ...(fha?[rows('Mortgage insurance, first year',o=>money(o.monthlyMi))]:[]),
    // Both payments and how long each lasts, equally prominent (12 CFR 1026.24(f)(3)(i)(A)-(B), (ii)).
    ...(miEnds?[
      rows('Mortgage insurance lasts',o=>o.monthlyMi>0?o.monthlyMiMonths+' payments':'None','total'),
      rows(partial?'Payment after it ends*':'Payment after it ends',o=>money(shown(o)-o.monthlyMi),'total')
    ]:[])
  ];
  const blankTaxOrInsurance=q.options.some(o=>!Number.isFinite(o.monthlyTax)||!Number.isFinite(o.monthlyInsurance));
  const paymentNote=leftOutLine(fha,blankTaxOrInsurance,partial);
  const rateNotes=[
    ...(paymentNote?[paymentNote]:[]),
    ...(q.occupancy&&q.occupancy!=='Primary home'?[primaryHomeLine]:[]),
    'Displayed rates are based on a '+pricedBand.replace(' & ',' or ')+' credit score.',
    'Rates as of '+stampText+'.',
    rateChangeLine
  ];
  const candidates=q.options.map((o,i)=>({i:i+1,p:shown(o),c:o.points})).filter(x=>Number.isFinite(x.p)&&Number.isFinite(x.c));
  const lowPay=[...candidates].sort((a,b)=>a.p-b.p||a.c-b.c)[0];
  const lowPoints=[...candidates].sort((a,b)=>a.c-b.c||a.p-b.p)[0];
  const takeaway=!lowPay?'Compare the monthly payment and the points for each option.':candidates.length===1?'Loan 1: '+money(lowPay.p)+' shown per month, with '+(lowPay.c<0?'a '+money(-lowPay.c)+' lender credit.':money(lowPay.c)+' in points.'):
    lowPay.i===lowPoints.i?(candidates.every(x=>x.c===lowPay.c)?'Loan '+lowPay.i+' shows the lowest monthly payment. Points are the same for all options.':'No other option here shows a lower monthly payment or fewer points than Loan '+lowPay.i+'.'):
    'Loan '+lowPay.i+' shows '+bigCurrency.format(lowPoints.p-lowPay.p)+' less per month than Loan '+lowPoints.i+
    ', with '+bigCurrency.format(lowPay.c-lowPoints.c)+' more in points.';
  return {summary,payment,paymentNote,rateNotes,takeaway,partial,scenario:refi?'Refinance':'Purchase',date:stampText,
    labels:q.options.map(o=>o.label||o.product)};
}
