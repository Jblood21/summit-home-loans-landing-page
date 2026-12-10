import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createAdmin} from '../server.mjs';

const password='synthetic-admin-fixture-password-0001';
const fee=(label,category,amount,aprCharge)=>({label,category,amount,aprCharge});
const sheet={id:'fixture-draft',mode:'live',sourceRef:'Synthetic QA pricing only',reviewedBy:'QA fixture',parityRef:'',
  effectiveAt:'2026-12-07T16:00:00.000Z',expiresAt:'2026-12-08T00:00:00.000Z',lockDays:30,
  records:['FHA35','CONV3','CONV5'].map((product,i)=>({product,countyFips:'49011',propertyType:'single-family',minFico:720,maxFico:759,
    minBaseLoan:150000,maxBaseLoan:660000,maxLtv:[96.5,97,95][i],requireFirstTimeBuyer:i===1,ratePct:[5.5,6,6.125][i],pointsPct:.75,
    mi:i===0?{annualPct:.55,months:360,basis:'scheduled-average',upfrontPct:1.75,financeUpfront:true}:{annualPct:.5,months:96,basis:'original-base',upfrontPct:0,financeUpfront:false},
    fees:[fee('Underwriting','lender',1225,true),fee('Closing / escrow','title',325,true),fee('Recording','recording',90,false)]}))};

async function start(t){
  const dir=mkdtempSync(join(tmpdir(),'summit-admin-'));
  const pricingStore=join(dir,'pricing.json'), stateFile=join(dir,'checklist.json');
  writeFileSync(pricingStore,JSON.stringify({active:null,draft:sheet,paused:true,history:[]}));
  const server=createAdmin({password,pricingStore,stateFile,sheetStore:join(dir,'sheets.json'),lenderFacts:join(dir,'facts.json'),now:()=>new Date('2026-12-07T20:00:00Z'),
    checkCommand:[process.execPath,['-e','console.log("fixture checks ok")']]});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  t.after(async()=>{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});
  const auth={Authorization:'Basic '+Buffer.from('summit:'+password).toString('base64')};
  const get=p=>fetch(origin+p,{headers:auth});
  const post=(p,v,extra={})=>fetch(origin+p,{method:'POST',headers:{...auth,'Content-Type':'application/json',Origin:origin,'X-Summit-Admin':'1',...extra},body:JSON.stringify(v)});
  return {origin,get,post,stateFile};
}

test('refuses to start without a long password',()=>{
  assert.throws(()=>createAdmin({password:'short'}));
});

test('requires sign-in, serves pages, and lists every route',async t=>{
  const {origin,get}=await start(t);
  assert.equal((await fetch(origin+'/')).status,401);
  const page=await get('/');
  assert.equal(page.status,200);
  assert.equal(page.headers.get('x-robots-tag'),'noindex, nofollow');
  const {pages}=await (await get('/api/pages')).json();
  assert.ok(pages.length>=120);
  assert.ok(pages.some(p=>p.route==='/mortgage-rates/'));
});

test('checklist saves with a timestamp and rejects other windows and unknown items',async t=>{
  const {get,post,stateFile}=await start(t);
  const before=(await (await get('/api/overview')).json()).checklist;
  // Decided by Alan on 2026-12-08, so they start ticked.
  assert.ok(!before.openDecisions.some(d=>['D2','P1'].includes(d.id)));
  assert.equal((await post('/api/checklist',{id:'D1',done:true},{Origin:'https://untrusted.example'})).status,403);
  assert.equal((await post('/api/checklist',{id:'nope',done:true})).status,400);
  assert.equal((await post('/api/checklist',{id:'D1',done:true,note:'Cloudflare Pages',by:'QA'})).status,200);
  const saved=JSON.parse(readFileSync(stateFile,'utf8')).items.D1;
  assert.deepEqual(saved,{done:true,note:'Cloudflare Pages',by:'QA',at:'2026-12-07T20:00:00.000Z'});
  const o=await (await get('/api/overview')).json();
  assert.equal(o.checklist.done,before.done+1);
  assert.equal((await post('/api/checklist',{id:'D2',done:false})).status,200);
  assert.equal((await (await get('/api/overview')).json()).checklist.done,before.done);
  assert.ok(!o.checklist.openDecisions.some(d=>d.id==='D1'));
  assert.equal(o.pricing.draft.id,'fixture-draft');
  assert.deepEqual(o.lenderSheets.lenders[0],{name:'AmWest Funding',suspended:false,drafts:[],ready:[]});
  assert.equal(o.lenderSheets.missing.length,3);
});

test('pricing preview runs the draft sheet and accepts scenario numbers only',async t=>{
  const {post}=await start(t);
  const scenario={countyFips:'49011',price:400000,fico:740,firstTimeBuyer:true,annualTax:2850,annualInsurance:1400,monthlyHoa:35};
  const r=await (await post('/api/pricing/preview',{sheet:'draft',scenario})).json();
  assert.equal(r.status,'available');
  assert.deepEqual(r.options.map(o=>o.product),['FHA35','CONV3','CONV5']);
  assert.equal(r.options[0].baseLoan,386000);
  assert.equal((await post('/api/pricing/preview',{sheet:'draft',scenario:{...scenario,email:'name@example.com'}})).status,400);
  const none=await (await post('/api/pricing/preview',{sheet:'active',scenario})).json();
  assert.equal(none.status,'unavailable');
});

test('site checks run in the background and report the result',async t=>{
  const {get,post}=await start(t);
  assert.equal((await post('/api/checks/run',{})).status,202);
  let r;
  for(let i=0;i<50;i++){r=await (await get('/api/checks')).json();if(!r.running)break;await new Promise(x=>setTimeout(x,50));}
  assert.equal(r.ok,true);
  assert.match(r.output,/fixture checks ok/);
});
