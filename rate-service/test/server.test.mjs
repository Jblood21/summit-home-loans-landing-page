import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../src/server.mjs';

const password='a-staging-only-fixture-password-9000';
const at='2026-12-07T18:00:00Z';
const fee=(label,category,amount,aprCharge,extra={})=>({label,category,amount,aprCharge,...extra});
const makeSheet=(over={})=>({
  id:'test-sheet1',mode:'live',sourceRef:'Synthetic QA pricing only',reviewedBy:'QA fixture',parityRef:'Synthetic parity only',
  effectiveAt:'2026-12-07T09:00:00-07:00',expiresAt:'2026-12-07T17:00:00-07:00',lockDays:30,
  records:['FHA35','CONV3','CONV5'].map((product,i)=>({
    product,countyFips:'49011',propertyType:'single-family',minFico:720,maxFico:759,minBaseLoan:150000,
    maxBaseLoan:660000,maxLtv:[96.5,97,95][i],requireFirstTimeBuyer:i===1,ratePct:[5.5,6,6.125][i],pointsPct:0.75,
    mi: i===0?{annualPct:0.55,months:360,basis:'scheduled-average',upfrontPct:1.75,financeUpfront:true}:
      {annualPct:.5,months:96,basis:'original-base',upfrontPct:0,financeUpfront:false},
    fees:[fee('Title services','title',350,false,{perThousand:1,basis:'purchase-price'}),fee('Lender services','lender',800,true),
      fee('Recording','recording',48,false),fee('Fixture prepaid tax / insurance','other',1100,false)]
  })),...over
});
const request={countyFips:'49011',price:400000,fico:740,propertyType:'single-family',occupancy:'primary',units:1,
  firstTimeBuyer:true,annualTax:2400,annualInsurance:1200,monthlyHoa:20};
async function run(t,config={}) {
  const root=mkdtempSync(join(tmpdir(),'summit-pricing-e2e-')),file=join(root,'pricing.json');
  let clock=at;
  const server=createApp({adminPassword:password,file,now:()=>new Date(clock),...config});
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  const origin='http://127.0.0.1:'+server.address().port;
  t.after(async()=>{await new Promise(r=>server.close(r));rmSync(root,{recursive:true,force:true});});
  const headers={Authorization:'Basic '+Buffer.from('summit:'+password).toString('base64')};
  const get=(p,h={})=>fetch(origin+p,{headers:h});
  const post=(p,v,h={})=>fetch(origin+p,{method:'POST',headers:{'Content-Type':'application/json',...h},body:JSON.stringify(v)});
  const admin=(p,v,extras={})=>post('/api/admin/'+p,v,{...headers,Origin:origin,'X-Summit-Admin':'1',...extras});
  return {get,post,admin,headers,clock:v=>{clock=v;},file};
}
test('staging leaves pricing off, protects admin and saves a dated draft without disclosing it',async t=>{
 const {get,post,admin,headers,file}=await run(t);
 for(const p of ['/','/rate-assumptions','/quote-ui.mjs','/quote.css','/logo.svg']) assert.equal((await get(p)).status,200);
 assert.equal((await get('/admin')).status,401);
 assert.equal((await get('/admin',headers)).status,200);
 assert.equal((await get('/admin.css',headers)).status,200);
 assert.equal((await admin('draft',{snapshot:makeSheet()},{Origin:'https://untrusted.example'})).status,403);
 assert.equal((await admin('draft',{snapshot:makeSheet()})).status,200);
 // Windows has no POSIX permission bits; the 0600 check only means something elsewhere.
 if(process.platform!=='win32') assert.equal(statSync(file).mode&0o777,0o600);
 const config=await (await get('/api/admin/current',headers)).json();
 assert.equal(config.draft.effectiveAt,'2026-12-07T16:00:00.000Z');
 assert.equal(config.snapshot,null);
 assert.equal((await admin('publish',{snapshot:makeSheet(),approval:'PUBLISH'})).status,403);
 assert.deepEqual(await (await get('/api/meta')).json(),{areas:[],applicationUrl:null});
 const denied=await (await post('/api/quote',request)).json();
 assert.deepEqual([denied.status,denied.options],['unavailable',[]]);
});
test('verified publish, strict matching, calculated title, no private fields, freshness and pause',async t=>{
 const {get,post,admin,clock}=await run(t,{enableLive:true});
 const publish=(s)=>admin('publish',{snapshot:s,approval:'PUBLISH'});
 assert.equal((await publish(makeSheet({mode:'test'}))).status,400);
 assert.equal((await publish(makeSheet({parityRef:''}))).status,400);
 assert.equal((await publish(makeSheet({expiresAt:'2026-12-09T00:00:00Z'}))).status,400);
 assert.equal((await publish(makeSheet())).status,200);
 const meta=await (await get('/api/meta')).json();
 assert.deepEqual(meta.areas,[{countyFips:'49011',label:'Davis County, Utah'}]);assert.equal(meta.applicationUrl,null);
 assert.equal((await get('/api/meta')).headers.get('cache-control'),'no-store, max-age=0');
 assert.equal((await publish(makeSheet())).status,409);
 assert.equal((await post('/api/quote',{...request,email:'ignored@example.test'})).status,400);
 const q=await (await post('/api/quote',request)).json();
 assert.deepEqual(q.options.map(o=>o.product),['FHA35','CONV3','CONV5']);
 assert.equal(q.effectiveAt,'2026-12-07T16:00:00.000Z');
 assert.equal(q.options[0].fees[0].amount,750);
 assert.ok(q.options.every(o=>o.aprPct>o.ratePct&&o.monthlyTotal>o.monthlyPi&&o.cashToClose>o.downPayment));
 assert.equal(q.options[0].baseLoan,386000);
 assert.equal(q.options[0].upfrontMi,6755);
 for (const k of ['reviewedBy','parityRef','sourceRef','records']) assert.equal(q[k],undefined);
 const another=await (await post('/api/quote',{...request,price:450000,firstTimeBuyer:false})).json();
 assert.deepEqual(another.options.map(o=>o.product),['FHA35','CONV5']);
 assert.equal(another.options[0].fees[0].amount,800);
 for(const changes of [{countyFips:'49057'},{fico:699},{occupancy:'investment'}]){
   const v=await (await post('/api/quote',{...request,...changes})).json();
   assert.deepEqual([v.status,v.options],['unavailable',[]]);
 }
 clock('2026-12-08T00:00:00Z'); 
 assert.equal((await (await post('/api/quote',request)).json()).status,'unavailable');
 clock(at);
 assert.equal((await admin('pause',{approval:'PAUSE'})).status,200);
 assert.deepEqual((await (await post('/api/quote',request)).json()).options,[]);
});
