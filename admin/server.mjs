// Summit admin site. Local only: binds to 127.0.0.1, password from the environment, no borrower data.
import {createServer} from 'node:http';
import {createHash,randomUUID,timingSafeEqual} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {quote} from '../rate-service/src/quote.mjs';
import {listSheets} from '../rate-service/src/sheet-admin.mjs';

const ROOT=fileURLToPath(new URL('..',import.meta.url));
const PUBLIC=fileURLToPath(new URL('./public/',import.meta.url));
const statics=new Map([
  ['/',['index.html','text/html; charset=utf-8']],
  ['/admin.css',['admin.css','text/css; charset=utf-8']],
  ['/admin.mjs',['admin.mjs','text/javascript; charset=utf-8']],
]);
const json={'Content-Type':'application/json; charset=utf-8'};
const hash=v=>createHash('sha256').update(v).digest();
class InputError extends Error{constructor(m,status=400){super(m);this.status=status;}}

const readJson=(file,fallback)=>{try{return JSON.parse(readFileSync(file,'utf8'));}catch{return fallback;}};
function writeJson(file,value){
  mkdirSync(dirname(file),{recursive:true});
  const temp=join(dirname(file),'.write-'+randomUUID());
  writeFileSync(temp,JSON.stringify(value,null,2),{encoding:'utf8',flag:'wx'});
  renameSync(temp,file);
}
async function body(req,max=20_000){
  if(req.headers['content-type']?.split(';')[0].toLowerCase()!=='application/json') throw new InputError('Use application/json.',415);
  let n=0; const chunks=[];
  for await(const c of req){n+=c.length;if(n>max)throw new InputError('Request is too large.',413);chunks.push(c);}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new InputError('Invalid JSON.');}
}
function parseCsv(text){
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}
    else if(c==='"')quoted=true;
    else if(c===','){row.push(cell);cell='';}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(cell||row.length){row.push(cell);rows.push(row);}
  return rows.filter(r=>r.some(Boolean));
}
function pages(root){
  const rows=parseCsv(readFileSync(join(root,'docs/handoff/route-manifest.csv'),'utf8').replace(/^﻿/,''));
  const head=rows.shift();
  return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]??'']))).map(r=>({
    route:r.route,category:r.category,title:r.page_title,inSitemap:r.in_proposed_production_sitemap==='yes',
  }));
}
function checklist(root,stateFile){
  const plan=readJson(join(root,'admin/launch-checklist.json'),{sections:[]});
  const state=readJson(stateFile,{items:{}});
  // An item already decided in the plan file starts ticked; a change saved here wins.
  return plan.sections.map(s=>({...s,items:s.items.map(i=>({done:false,...i,...(state.items[i.id]??{})}))}));
}
function pricingSummary(file){
  const s=readJson(file,null);
  if(!s)return {store:false};
  const sheet=x=>x?{id:x.id,mode:x.mode,effectiveAt:x.effectiveAt,expiresAt:x.expiresAt,rows:x.records?.length??0,lockDays:x.lockDays}:null;
  return {store:true,paused:!!s.paused,active:sheet(s.active),draft:sheet(s.draft),published:(s.history??[]).filter(h=>h.event==='published').length};
}
/** Lender sheet status for the overview: states and what's missing, never prices. */
function lenderSheets(where){
  try{
    const s=listSheets(where);
    return {paused:s.paused,missing:s.missing,lenders:s.lenders.map(l=>({name:l.name,suspended:l.suspended,drafts:l.states.filter(x=>x.draft).map(x=>x.state),ready:l.states.filter(x=>x.status==='usable').map(x=>x.state)}))};
  }catch{return {error:true};}
}
const PREVIEW_KEYS=['countyFips','price','fico','firstTimeBuyer','annualTax','annualInsurance','monthlyHoa'];

export function createAdmin({password='',root=ROOT,pricingStore=join(ROOT,'rate-service/var/pricing.json'),
  sheetStore=join(ROOT,'rate-service/var/lender-sheets.json'),lenderFacts=join(ROOT,'rate-service/var/lender-facts.json'),
  stateFile=join(ROOT,'admin/var/checklist.json'),now=()=>new Date(),checkCommand=[process.execPath,['tools/run-checks.mjs']]}={}){
  if(typeof password!=='string'||password.length<24) throw new Error('Set SUMMIT_ADMIN_PASSWORD to at least 24 characters.');
  const expected=hash('summit:'+password);
  let checkRun=null;
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    const send=(status,data,headers=json)=>{if(res.headersSent)return;res.writeHead(status,headers);res.end(headers===json?JSON.stringify(data):data);};
    try{
      const host=req.headers.host||'';
      if(!/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(host)) throw new InputError('Use the local admin address.',421);
      const auth=req.headers.authorization;
      const given=typeof auth==='string'&&auth.startsWith('Basic ')&&auth.length<1200?Buffer.from(auth.slice(6),'base64').toString('utf8'):'';
      if(!timingSafeEqual(hash(given),expected)){
        res.setHeader('WWW-Authenticate','Basic realm="Summit Admin", charset="UTF-8"');
        send(401,{error:'Sign in required.'});return;
      }
      const path=new URL(req.url,'http://'+host).pathname;
      if(req.method==='POST'&&(req.headers.origin!=='http://'+host||req.headers['x-summit-admin']!=='1'))
        throw new InputError('Open the admin in this same local window to make changes.',403);
      if(req.method==='GET'&&statics.has(path)){
        const [name,type]=statics.get(path);send(200,readFileSync(join(PUBLIC,name)),{'Content-Type':type});return;
      }
      if(req.method==='GET'&&path==='/api/overview'){
        const list=checklist(root,stateFile).flatMap(s=>s.items);
        const start=readFileSync(join(root,'START-HERE.md'),'utf8').match(/\*\*Snapshot:\*\*\s*([^\n]+)/)?.[1]??'';
        send(200,{snapshot:start.replace(/`/g,''),pricing:pricingSummary(pricingStore),lenderSheets:lenderSheets({storeFile:sheetStore,factsFile:lenderFacts,liveEnabled:false,now:now()}),
          checklist:{done:list.filter(i=>i.done).length,total:list.length,openDecisions:list.filter(i=>i.owner==='Alan'&&!i.done).map(i=>({id:i.id,text:i.text}))},
          pages:pages(root).length,lastCheck:checkRun&&{at:checkRun.at,running:checkRun.running,ok:checkRun.ok}});
        return;
      }
      if(req.method==='GET'&&path==='/api/checklist'){send(200,{sections:checklist(root,stateFile)});return;}
      if(req.method==='POST'&&path==='/api/checklist'){
        const b=await body(req);
        const ids=new Set(checklist(root,stateFile).flatMap(s=>s.items.map(i=>i.id)));
        if(!b||!ids.has(b.id)||typeof b.done!=='boolean') throw new InputError('Unknown checklist item.');
        const note=typeof b.note==='string'?b.note.trim():'';
        if(note.length>500) throw new InputError('Keep notes under 500 characters.');
        const by=typeof b.by==='string'?b.by.trim().slice(0,60):'';
        const state=readJson(stateFile,{items:{}});
        state.items[b.id]={done:b.done,note,by,at:now().toISOString()};
        writeJson(stateFile,state);send(200,{ok:true});return;
      }
      if(req.method==='GET'&&path==='/api/pages'){send(200,{pages:pages(root)});return;}
      if(req.method==='POST'&&path==='/api/pricing/preview'){
        const b=await body(req);
        const which=b?.sheet==='active'?'active':'draft';
        const input=b?.scenario;
        if(!input||typeof input!=='object'||Object.keys(input).some(k=>!PREVIEW_KEYS.includes(k)))
          throw new InputError('Send scenario numbers only.');
        const store=readJson(pricingStore,null), sheet=store?.[which];
        if(!sheet){send(200,{status:'unavailable',reason:'There is no '+which+' rate sheet saved in the pricing admin.',options:[]});return;}
        // Preview "as of" one minute after the sheet takes effect, so a draft can be checked before its window.
        const at=new Date(Date.parse(sheet.effectiveAt)+60_000);
        const result=quote(sheet,{...input,propertyType:'single-family',occupancy:'primary',units:1},at);
        send(200,{...result,sheet:{id:sheet.id,which,asOf:at.toISOString()}});return;
      }
      if(req.method==='POST'&&path==='/api/checks/run'){
        if(checkRun?.running){send(409,{error:'Checks are already running.'});return;}
        checkRun={running:true,at:now().toISOString(),output:'',ok:null};
        const run=checkRun;
        const child=spawn(checkCommand[0],checkCommand[1],{cwd:root,env:{PATH:process.env.PATH,SystemRoot:process.env.SystemRoot}});
        const add=d=>{run.output=(run.output+d).slice(-60_000);};
        child.stdout.on('data',add);child.stderr.on('data',add);
        const timer=setTimeout(()=>child.kill(),180_000);
        child.on('close',code=>{clearTimeout(timer);run.running=false;run.ok=code===0;});
        send(202,{ok:true});return;
      }
      if(req.method==='GET'&&path==='/api/checks'){send(200,checkRun??{running:false,output:'',ok:null});return;}
      send(404,{error:'Not found.'});
    }catch(error){
      if(error instanceof InputError){send(error.status,{error:error.message});return;}
      send(500,{error:'Something went wrong. Nothing was changed.'});
    }
  });
  server.requestTimeout=15_000;
  return server;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.SUMMIT_ADMIN_PORT||4180);
  createAdmin({password:process.env.SUMMIT_ADMIN_PASSWORD||'',
    pricingStore:process.env.SUMMIT_STORE?resolve(ROOT,'rate-service',process.env.SUMMIT_STORE):undefined})
    .listen(port,'127.0.0.1',()=>console.log('Summit admin: http://127.0.0.1:'+port+'  (pricing admin runs separately: npm run rates)'));
}
