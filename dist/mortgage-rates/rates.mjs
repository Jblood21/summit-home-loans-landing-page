const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const pct=new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1});
const purposes={
  purchase:{title:'Buying a home',price:'Purchase price',funds:'Down payment',priceExample:'450000',fundsExample:'45000'},
  refinance:{title:'Refinancing',price:'Estimated home value',funds:'New loan amount',priceExample:'450000',fundsExample:'355000'}
};

export function getSummary(d){
  const purchase=d.purpose==='purchase';
  if(!Object.hasOwn(purposes,d.purpose)||!/^\d{5}$/.test(d.zip)||!d.property||!d.occupancy||d.price===''||d.funds==='')return null;
  const price=Number(d.price);
  const funds=Number(d.funds);
  if(!Number.isSafeInteger(price)||!Number.isSafeInteger(funds)||price<1||price>100000000||funds<0||funds>100000000||(purchase?funds>=price:funds===0))return null;
  const labels=purposes[d.purpose];
  return [
    ['Loan purpose',labels.title],
    ['Property ZIP code',d.zip],
    [labels.price,money.format(price)],
    [labels.funds,purchase?money.format(funds)+' ('+pct.format(funds/price)+')':money.format(funds)],
    ...(purchase?[['Estimated loan amount',money.format(price-funds)]]:[]),
    ['Credit score estimate',d.credit||'Not sure'],
    ['Property type',d.property],
    ['Property use',d.occupancy],
    ['Loan term',d.term?d.term+' years':'Not sure']
  ];
}

const form=typeof document==='undefined'?null:document.querySelector('#rate-form');
if(form){
  const summary=document.querySelector('#rates-summary');
  const list=document.querySelector('#rates-summary-list');
  const feedback=document.querySelector('#rates-feedback');
  const priceLabel=document.querySelector('#rates-price-label');
  const fundsLabel=document.querySelector('#rates-funds-label');
  let entries=[];
  function updatePurpose(){
    const value=form.elements.purpose.value;
    const mode=purposes[value];
    priceLabel.textContent=mode.price+' ($)';
    fundsLabel.textContent=mode.funds+' ($)';
    form.elements.price.placeholder=mode.priceExample;
    form.elements.funds.placeholder=mode.fundsExample;
    form.elements.funds.min=value==='purchase'?'0':'1';
  }
  function dirty(e){
    if(e.target.name==='purpose'&&e.type==='change'){
      form.elements.funds.value='';
      updatePurpose();
    }
    form.elements.funds.setCustomValidity('');
    summary.hidden=true;
    feedback.textContent='';
  }
  form.addEventListener('input',dirty);
  form.addEventListener('change',dirty);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(form));
    entries=getSummary(values);
    if(!entries){
      if(values.purpose==='purchase'&&Number(values.funds)>=Number(values.price)){
        form.elements.funds.setCustomValidity('Enter a down payment smaller than the purchase price.');
      }
      form.reportValidity();
      return;
    }
    list.replaceChildren(...entries.map(([key,value])=>{
      const row=document.createElement('div');
      const dt=document.createElement('dt');
      const dd=document.createElement('dd');
      dt.textContent=key;
      dd.textContent=value;
      row.append(dt,dd);
      return row;
    }));
    const container=document.querySelector('.rates-sidebar');
    if(container.firstElementChild!==summary)container.prepend(summary);
    summary.hidden=false;
    summary.focus();
  });
  document.querySelector('#rates-copy').addEventListener('click',async()=>{
    const out='My loan details for Summit Home Loans\n'+entries.map(([label,value])=>label+': '+value).join('\n')+'\n\nThese are the details I entered, not a quote.';
    try{await navigator.clipboard.writeText(out);feedback.textContent='Loan details copied.';}
    catch{
      const selection=window.getSelection();
      const range=document.createRange();
      range.selectNodeContents(list);
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent='Select Copy in your browser or keyboard to copy the highlighted details.';
    }
  });
  document.querySelector('#rates-print').addEventListener('click',()=>window.print());
  updatePurpose();
  document.querySelector('#rates-submit').hidden=false;
}
