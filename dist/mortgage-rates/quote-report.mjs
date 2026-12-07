export const creditBands=Object.freeze(['780+','760–779','740–759','720–739','700–719','680–699','660–679','640–659','620–639','600–619','599 & below']);
const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:2});
const bigCurrency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const date=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Denver'});
export const money=x=>Number.isFinite(x)?currency.format(x):'Not entered';
const pct=x=>Number.isFinite(x)?x.toFixed(3)+'%':'Not shown';
const ltv=(q,o)=>Number.isFinite(q.price)&&q.price>0&&Number.isFinite(o.baseLoan)?(100*o.baseLoan/q.price).toFixed(2)+'%':'Not shown';
const TITLE='Estimated title fees';
export const titleNote='The seller typically pays the owner’s title policy in Utah, so it isn’t included.';
const clean=x=>String(x??'').replace(/\s+/g,' ').trim();
const fees=o=>Number.isFinite(o.feesTotal)?o.feesTotal:(o.fees?.length?o.fees.reduce((n,f)=>n+f.amount,0):null);
const gross=o=>Number.isFinite(fees(o))&&Number.isFinite(o.points)?fees(o)+Math.max(o.points,0)+(o.upfrontMiCash??0):null;
const net=o=>Number.isFinite(gross(o))?gross(o)+Math.min(o.points,0):null;
export function quoteReport(q){
  const refi=q.purpose?.toLowerCase()==='refinance';
  const rows=(title,read,style='')=>({title,values:q.options.map(read),style});
  const partial=q.options.some(o=>!Number.isFinite(o.monthlyTotal));
  const stamp=new Date(q.generatedAt);
  const summary=[
    ['Loan term', q.term+'-year fixed'],['Estimated FICO', creditBands.includes(q.creditBand)?q.creditBand:'Not sure'],
    ['Property taxes / yr',money(q.annualTax)],['Home insurance / yr',money(q.annualInsurance)],['HOA dues / mo',money(q.monthlyHoa)]
  ];
  const payment=[
    rows(refi?'Home value':'Purchase price',()=>money(q.price)),
    rows('Base loan / LTV',o=>money(o.baseLoan)+' / '+ltv(q,o)),
    ...(q.options.some(o=>o.upfrontMi>0)?[rows('Upfront mortgage insurance',o=>money(o.upfrontMi))]:[]),
    rows('Total loan amount',o=>money(o.financedLoan)),
    rows('Interest rate',o=>pct(o.ratePct),'rate'),
    rows('Estimated APR',o=>pct(o.aprPct),'rate'),
    rows('Principal & interest',o=>money(o.monthlyPi)),
    rows('Initial mortgage insurance',o=>money(o.monthlyMi)),
    rows('Property taxes',o=>money(o.monthlyTax)),
    rows('Homeowners insurance',o=>money(o.monthlyInsurance)),
    rows('HOA dues',o=>money(o.monthlyHoa)),
    rows(partial?'Monthly payment shown*':'Estimated monthly payment',o=>money(o.monthlyTotal??o.monthlyKnownTotal),'total')
  ];
  const closing=[
    ...(!refi?[rows('Down payment',o=>money(o.downPayment)+' / '+(Number.isFinite(o.downPct)?Number(o.downPct.toFixed(3))+'%':'Not shown'))]:[]),
    rows('Discount points',o=>Number.isFinite(o.points)?money(Math.max(0,o.points))+(o.points>0&&Number.isFinite(o.pointsPct)?' / '+Number(o.pointsPct.toFixed(3))+'%':''):'Not shown'),
    // Each non-title fee gets its own line; all title charges show as one estimated total where the first one appears.
    ...[...new Set(q.options.flatMap(o=>(o.fees??[]).map(f=>f.category==='title'?TITLE:clean(f.label))))].map(label=>
      rows(label,o=>{const own=(o.fees??[]).filter(f=>label===TITLE?f.category==='title':f.category!=='title'&&clean(f.label)===label);
        return own.length?money(own.reduce((n,f)=>n+f.amount,0)):'Not listed';})),
    ...(q.options.some(o=>o.upfrontMiCash>0)?[rows('Upfront MI paid at closing',o=>money(o.upfrontMiCash??0))]:[]),
    rows('Total estimated closing costs',o=>money(gross(o))),
    // Credit and net rows only matter when an option actually has a lender credit.
    ...(q.options.some(o=>o.points<0)?[
      rows('Sample lender credit',o=>Number.isFinite(o.points)?money(Math.abs(Math.min(o.points,0))):'Not shown'),
      rows('Net estimated closing costs',o=>money(net(o)))]:[]),
    rows('Estimated cash to close',o=>money(o.cashToClose),'total')
  ];
  const candidates=q.options.map((o,i)=>({i:i+1,p:o.monthlyTotal??o.monthlyKnownTotal,c:o.cashToClose})).filter(x=>Number.isFinite(x.p)&&Number.isFinite(x.c));
  const lowPay=[...candidates].sort((a,b)=>a.p-b.p||a.c-b.c)[0];
  const lowCash=[...candidates].sort((a,b)=>a.c-b.c||a.p-b.p)[0];
  const takeaway=!lowPay?'Compare the monthly payment and cash due at closing.':candidates.length===1?'Loan 1: '+money(lowPay.p)+' shown per month and '+money(lowPay.c)+' estimated at closing.':
    lowPay.i===lowCash.i?(candidates.every(x=>x.c===lowPay.c)?'Loan '+lowPay.i+' shows the lowest monthly payment. Estimated cash to close is the same for all options.':'Loan '+lowPay.i+' is among the lowest options for both monthly payment shown and estimated cash to close.'):
    'Loan '+lowPay.i+' shows '+bigCurrency.format(lowCash.p-lowPay.p)+' less per month than Loan '+lowCash.i+
    ', with '+bigCurrency.format(lowPay.c-lowCash.c)+' more due at closing.';
  return {summary,payment,closing,takeaway,partial,scenario:refi?'Refinance':'Purchase',
    date:Number.isFinite(stamp.getTime())?date.format(stamp)+' MT':'Not available',
    labels:q.options.map(o=>o.label||o.product)};
}
