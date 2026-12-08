// Appraisal prep tool. Runs in the browser only: nothing is sent anywhere.
// Saving is explicit (Save / Resume / Delete), following the Home Plan pattern.
export const STORE_KEY = 'summit.appraisalPrep.v1';
export const MAX_UPGRADES = 20;
export const MAX_COMPS = 10;
const MAX_TEXT = 200;
const MAX_NOTE = 1500;
const MAX_SAVED_CHARS = 40000;
const MAX_AMOUNT = 100000000;

export const ROLES = Object.freeze({
  listing: 'Listing agent',
  buyer: 'Buyer’s agent'
});

// Same items as the "Before the appraisal" checklists on /realtors/.
export const CHECKLISTS = Object.freeze({
  listing: Object.freeze([
    'Ask what changed, where and when.',
    'If you see a stain or crack, ask whether anyone evaluated or repaired it.',
    'Keep the seller’s receipts, photos or written findings. Mark unknowns as unknown.'
  ]),
  buyer: Object.freeze([
    'Ask the listing agent what’s known and whether the seller has a record of the work.',
    'If there’s still a question, decide with your buyer whether to get a qualified opinion while there’s time under the contract.',
    'Keep the buyer’s inspection separate. The appraisal doesn’t replace it.'
  ])
});

export const PROPERTY_FIELDS = Object.freeze(['address','beds','baths','sqft','yearBuilt']);
export const NOTE_FIELDS = Object.freeze(['access','hoa','repairs']);
export const NOTE_LABELS = Object.freeze({access:'Access and showing',hoa:'HOA',repairs:'Recent repairs'});
export const INDEPENDENCE_LINE = 'Agents can share information with the appraiser but must not pressure or try to influence the appraiser toward a value, including the contract price.';
// The packet is the agent's document. It carries no lender branding, so it can't read as the lender contacting the appraiser.
export const PACKET_FOOTER = 'Summit Home Loans did not prepare or review this packet and does not communicate with appraisers about value.';

const dict = thing => thing !== null && typeof thing === 'object' && !Array.isArray(thing);
const own = (thing,key) => dict(thing) && Object.hasOwn(thing,key) ? thing[key] : undefined;
const text = (value,max=MAX_TEXT) => typeof value === 'string' ? value.replace(/\s+/g,' ').trim().slice(0,max) : '';
const note = value => typeof value === 'string' ? value.replace(/\r\n?/g,'\n').trim().slice(0,MAX_NOTE) : '';

// Accepts a numeric string (as it comes from an input) inside [min,max]; anything else becomes ''.
export function cleanNumber(value,min=0,max=MAX_AMOUNT,whole=false) {
  if(typeof value === 'number' && Number.isFinite(value))value=String(value);
  if(typeof value !== 'string')return '';
  const trimmed=value.trim();
  if(!trimmed || trimmed.length>16 || !/^(\d+(\.\d*)?|\.\d+)$/.test(trimmed))return '';
  const n=Number(trimmed);
  if(n<min || n>max || (whole && !Number.isInteger(n)))return '';
  return trimmed;
}

export function cleanDate(value) {
  if(typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value))return '';
  const d=new Date(value+'T00:00:00Z');
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0,10)!==value ? '' : value;
}

const year = value => cleanNumber(value,1700,2100,true);
const hasAny = row => Object.values(row).some(v => v !== '');

export function cleanSnapshot(data) {
  if(!dict(data) || own(data,'version')!==1)return null;
  const role = own(data,'role')==='buyer' ? 'buyer' : 'listing';
  const property = own(data,'property');
  const clean = {
    version:1,
    role,
    checked: CHECKLISTS[role].map((_,i)=>Array.isArray(own(data,'checked')) && data.checked[i]===true),
    property:{
      address:text(own(property,'address')),
      beds:cleanNumber(own(property,'beds'),0,50,true),
      baths:cleanNumber(own(property,'baths'),0,50),
      sqft:cleanNumber(own(property,'sqft'),0,100000,true),
      yearBuilt:year(own(property,'yearBuilt'))
    },
    upgrades:[],
    comps:[],
    notes:Object.fromEntries(NOTE_FIELDS.map(key=>[key,note(own(own(data,'notes'),key))]))
  };
  const upgrades = own(data,'upgrades');
  if(Array.isArray(upgrades))clean.upgrades = upgrades.filter(dict).map(row=>({
    item:text(own(row,'item')),
    year:year(own(row,'year')),
    cost:cleanNumber(own(row,'cost'))
  })).filter(hasAny).slice(0,MAX_UPGRADES);
  const comps = own(data,'comps');
  if(Array.isArray(comps))clean.comps = comps.filter(dict).map(row=>({
    address:text(own(row,'address')),
    date:cleanDate(own(row,'date')),
    price:cleanNumber(own(row,'price')),
    notes:text(own(row,'notes'),400)
  })).filter(hasAny).slice(0,MAX_COMPS);
  return clean;
}

export function parseSnapshot(raw) {
  if(typeof raw !== 'string' || raw.length>MAX_SAVED_CHARS)return null;
  try{return cleanSnapshot(JSON.parse(raw));}catch{return null;}
}

export function formatMoney(value) {
  if(value==='' || value===undefined || value===null)return '';
  const n=Number(value);
  if(!Number.isFinite(n))return '';
  return '$'+n.toLocaleString('en-US',{maximumFractionDigits:0});
}

export function formatDate(value) {
  if(!cleanDate(value))return '';
  const [y,m,d]=value.split('-').map(Number);
  return new Date(Date.UTC(y,m-1,d)).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
}

const withUnit = (value,unit) => value==='' ? '' : Number(value).toLocaleString('en-US')+unit;

// Turns a snapshot into the rows printed in the appraiser packet.
export function buildPacket(snapshot,today=new Date()) {
  const s = cleanSnapshot(snapshot);
  if(!s)return null;
  const p = s.property;
  const facts = [
    ['Address',p.address],
    ['Bedrooms',p.beds],
    ['Bathrooms',p.baths],
    ['Finished square feet',withUnit(p.sqft,' sq ft')],
    ['Year built',p.yearBuilt]
  ].filter(([,value])=>value!=='');
  return {
    title: p.address ? 'Appraiser packet: '+p.address : 'Appraiser packet',
    preparedBy: 'Prepared by the '+ROLES[s.role].toLowerCase()+' on '+today.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})+'.',
    facts,
    upgrades: s.upgrades.map(u=>({item:u.item||'Not described',year:u.year,cost:formatMoney(u.cost)})),
    comps: s.comps.map(c=>({address:c.address||'Address not given',date:formatDate(c.date),price:formatMoney(c.price),notes:c.notes})),
    notes: NOTE_FIELDS.filter(key=>s.notes[key]).map(key=>({label:NOTE_LABELS[key],text:s.notes[key]})),
    isEmpty: !facts.length && !s.upgrades.length && !s.comps.length && !NOTE_FIELDS.some(key=>s.notes[key]),
    independence: INDEPENDENCE_LINE,
    footer: PACKET_FOOTER
  };
}

/* ---------- Browser wiring ---------- */

const $ = id => document.getElementById(id);
const el = (tag,props={},...children) => {
  const node=document.createElement(tag);
  for(const [key,value] of Object.entries(props)){
    if(key==='text')node.textContent=value;
    else if(key==='class')node.className=value;
    else node.setAttribute(key,value);
  }
  for(const child of children)if(child)node.append(child);
  return node;
};

let rowCounter = 0;
function field(labelText,input) {
  return el('label',{class:'ap-field'},el('span',{text:labelText}),input);
}
function upgradeRow(values={}) {
  const n=++rowCounter;
  const row=el('li',{class:'ap-row','data-row':'upgrade'});
  const item=el('input',{type:'text',name:'u-item-'+n,maxlength:String(MAX_TEXT),autocomplete:'off','data-key':'item'});
  const yr=el('input',{type:'number',name:'u-year-'+n,min:'1700',max:'2100',step:'1',inputmode:'numeric','data-key':'year'});
  const cost=el('input',{type:'number',name:'u-cost-'+n,min:'0',max:String(MAX_AMOUNT),step:'1',inputmode:'numeric','data-key':'cost'});
  item.value=values.item||''; yr.value=values.year||''; cost.value=values.cost||'';
  const remove=el('button',{type:'button',class:'ap-remove','data-remove':''},'Remove');
  row.append(field('Upgrade or improvement',item),field('Year',yr),field('Approximate cost ($)',cost),remove);
  return row;
}
function compRow(values={}) {
  const n=++rowCounter;
  const row=el('li',{class:'ap-row ap-row-comp','data-row':'comp'});
  const address=el('input',{type:'text',name:'c-address-'+n,maxlength:String(MAX_TEXT),autocomplete:'off','data-key':'address'});
  const date=el('input',{type:'date',name:'c-date-'+n,'data-key':'date'});
  const price=el('input',{type:'number',name:'c-price-'+n,min:'0',max:String(MAX_AMOUNT),step:'1',inputmode:'numeric','data-key':'price'});
  const notes=el('input',{type:'text',name:'c-notes-'+n,maxlength:'400',autocomplete:'off','data-key':'notes'});
  address.value=values.address||''; date.value=values.date||''; price.value=values.price||''; notes.value=values.notes||'';
  const remove=el('button',{type:'button',class:'ap-remove','data-remove':''},'Remove');
  row.append(field('Address',address),field('Sale date',date),field('Sale price ($)',price),field('Notes',notes),remove);
  return row;
}

function relabelRows(list,noun) {
  [...list.children].forEach((row,i)=>{
    row.querySelector('[data-remove]')?.setAttribute('aria-label','Remove '+noun+' '+(i+1));
  });
}

function renderPacket(target,packet) {
  target.replaceChildren();
  target.append(el('h2',{text:packet.title}),el('p',{class:'ap-packet-meta',text:packet.preparedBy}));
  if(packet.facts.length){
    const dl=el('dl',{class:'ap-packet-facts'});
    for(const [label,value] of packet.facts)dl.append(el('div',{},el('dt',{text:label}),el('dd',{text:value})));
    target.append(el('h3',{text:'Property'}),dl);
  }
  const table=(caption,heads,rows)=>{
    const t=el('table');
    t.append(el('caption',{text:caption}));
    const head=el('tr'); for(const h of heads)head.append(el('th',{scope:'col',text:h}));
    t.append(el('thead',{},head));
    const body=el('tbody');
    for(const r of rows){const tr=el('tr'); for(const cell of r)tr.append(el('td',{text:cell})); body.append(tr);}
    t.append(body);
    return t;
  };
  if(packet.upgrades.length)target.append(table('Upgrades and improvements',['Item','Year','Approximate cost'],packet.upgrades.map(u=>[u.item,u.year,u.cost])));
  if(packet.comps.length)target.append(table('Comparable sales',['Address','Sale date','Price','Notes'],packet.comps.map(c=>[c.address,c.date,c.price,c.notes])));
  if(packet.notes.length){
    target.append(el('h3',{text:'Notes for the appraiser'}));
    for(const n of packet.notes)target.append(el('div',{class:'ap-packet-note'},el('h4',{text:n.label}),el('p',{text:n.text})));
  }
  if(packet.isEmpty)target.append(el('p',{text:'No property details were entered.'}));
  target.append(el('footer',{},el('p',{class:'ap-packet-independence',text:packet.independence}),el('p',{text:packet.footer})));
}

export function initAppraisalPrep() {
  const form=$('ap-form'), checklist=$('ap-checklist'), checklistTitle=$('ap-checklist-title');
  const upgrades=$('ap-upgrades'), comps=$('ap-comps'), addUpgrade=$('ap-add-upgrade'), addComp=$('ap-add-comp');
  const save=$('ap-save'), resume=$('ap-resume'), remove=$('ap-delete'), status=$('ap-store-status');
  const print=$('ap-print'), packetBox=$('ap-packet'), rowStatus=$('ap-row-status');
  if(![form,checklist,checklistTitle,upgrades,comps,addUpgrade,addComp,save,resume,remove,status,print,packetBox,rowStatus].every(Boolean))return null;

  const role=()=>form.elements.namedItem('role')?.value==='buyer'?'buyer':'listing';
  function drawChecklist(checked=[]) {
    const r=role();
    checklistTitle.textContent=r==='buyer'?'Buyer’s agent checklist':'Listing agent checklist';
    checklist.replaceChildren(...CHECKLISTS[r].map((item,i)=>{
      const box=el('input',{type:'checkbox',name:'check-'+r+'-'+i});
      box.checked=checked[i]===true;
      return el('li',{},el('label',{class:'ap-check'},box,el('span',{text:item})));
    }));
  }
  // Keep each role's ticks when switching back and forth.
  const ticks={listing:[],buyer:[]};
  let shownRole=role();
  form.addEventListener('change',e=>{
    if(e.target.name!=='role')return;
    ticks[shownRole]=[...checklist.querySelectorAll('input[type=checkbox]')].map(b=>b.checked);
    shownRole=role(); drawChecklist(ticks[shownRole]);
  });

  const addRow=(list,make,max,noun,values,announce)=>{
    if(list.children.length>=max){rowStatus.textContent='You can add up to '+max+' '+noun+'s.';return null;}
    const row=make(values); list.append(row); relabelRows(list,noun);
    if(announce){row.querySelector('input')?.focus(); rowStatus.textContent=noun[0].toUpperCase()+noun.slice(1)+' '+list.children.length+' added.';}
    return row;
  };
  addUpgrade.addEventListener('click',()=>addRow(upgrades,upgradeRow,MAX_UPGRADES,'upgrade',{},true));
  addComp.addEventListener('click',()=>addRow(comps,compRow,MAX_COMPS,'sale',{},true));
  for(const [list,noun,button] of [[upgrades,'upgrade',addUpgrade],[comps,'sale',addComp]]){
    list.addEventListener('click',e=>{
      const btn=e.target.closest('[data-remove]'); if(!btn)return;
      const row=btn.closest('li'); const next=row.nextElementSibling||row.previousElementSibling;
      row.remove(); relabelRows(list,noun);
      (next?.querySelector('[data-remove]')||button).focus();
      rowStatus.textContent='Removed. '+list.children.length+' left.';
    });
  }
  form.addEventListener('submit',e=>e.preventDefault());

  const readRows=list=>[...list.children].map(row=>Object.fromEntries([...row.querySelectorAll('[data-key]')].map(input=>[input.dataset.key,input.value])));
  function read() {
    return cleanSnapshot({
      version:1,
      role:role(),
      checked:[...checklist.querySelectorAll('input[type=checkbox]')].map(box=>box.checked),
      property:Object.fromEntries(PROPERTY_FIELDS.map(name=>[name,form.elements.namedItem(name)?.value??''])),
      upgrades:readRows(upgrades),
      comps:readRows(comps),
      notes:Object.fromEntries(NOTE_FIELDS.map(name=>[name,form.elements.namedItem(name)?.value??'']))
    });
  }
  function write(s) {
    for(const radio of form.querySelectorAll('input[name=role]'))radio.checked=radio.value===s.role;
    drawChecklist(s.checked);
    for(const name of PROPERTY_FIELDS){const f=form.elements.namedItem(name); if(f)f.value=s.property[name];}
    for(const name of NOTE_FIELDS){const f=form.elements.namedItem(name); if(f)f.value=s.notes[name];}
    upgrades.replaceChildren(); comps.replaceChildren();
    for(const u of s.upgrades)addRow(upgrades,upgradeRow,MAX_UPGRADES,'upgrade',u,false);
    for(const c of s.comps)addRow(comps,compRow,MAX_COMPS,'sale',c,false);
    if(!s.upgrades.length)addRow(upgrades,upgradeRow,MAX_UPGRADES,'upgrade',{},false);
    if(!s.comps.length)addRow(comps,compRow,MAX_COMPS,'sale',{},false);
  }

  const say=message=>{status.textContent=message;};
  let storage;
  try{storage=window.localStorage;}catch{storage=null;}
  const hasSave=()=>{try{return storage?storage.getItem(STORE_KEY)!==null:false;}catch{return false;}};
  const refreshActions=()=>{const saved=hasSave(); resume.disabled=!saved; remove.disabled=!saved;};

  // Out-of-range numbers would be dropped by cleanSnapshot, so stop and point at the field instead.
  const valid=action=>{
    if(form.checkValidity())return true;
    form.reportValidity();
    say('Check the highlighted entry before you '+action+'. Numbers must be within the allowed range.');
    return false;
  };
  save.addEventListener('click',()=>{
    if(!valid('save'))return;
    try{
      if(!storage)throw Error('Storage unavailable');
      storage.setItem(STORE_KEY,JSON.stringify(read()));
      say('Saved on this device. Saving again replaces this copy.');
    }catch{say('Your browser couldn’t save this. What you entered is still on this page.');}
    refreshActions();
  });
  resume.addEventListener('click',()=>{
    let snapshot;
    try{snapshot=storage && parseSnapshot(storage.getItem(STORE_KEY));}
    catch{say('Your browser couldn’t open the saved copy.');return;}
    if(!snapshot){say('There’s no readable saved copy on this device.');refreshActions();return;}
    if(!buildPacket(read()).isEmpty && !window.confirm('Replace what’s on this page with your saved copy?'))return;
    write(snapshot);
    shownRole=role();
    resume.focus({preventScroll:true});
    say('Saved copy restored.');
  });
  remove.addEventListener('click',()=>{
    try{
      if(!storage)throw Error('Storage unavailable');
      storage.removeItem(STORE_KEY);
      if(document.activeElement===remove)save.focus({preventScroll:true});
      say('Deleted the saved copy. What’s on this page hasn’t changed.');
    }catch{say('Your browser couldn’t delete the saved copy.');}
    refreshActions();
  });
  window.addEventListener('storage',e=>{if(e.key===STORE_KEY||e.key===null)refreshActions();});

  const preparePacket=()=>renderPacket(packetBox,buildPacket(read()));
  window.addEventListener('beforeprint',preparePacket);
  print.addEventListener('click',()=>{if(!valid('print'))return; preparePacket(); window.print();});

  drawChecklist();
  addRow(upgrades,upgradeRow,MAX_UPGRADES,'upgrade',{},false);
  addRow(comps,compRow,MAX_COMPS,'sale',{},false);
  refreshActions();
  return {read,write};
}

// Optional hook for the Summit agent portal's "Save to my account" panel, which imports this live binding to
// read and fill the form. On the public site nothing uses it and nothing is sent anywhere.
export let appraisalPrepApi=null;
if(typeof document!=='undefined')appraisalPrepApi=initAppraisalPrep();
