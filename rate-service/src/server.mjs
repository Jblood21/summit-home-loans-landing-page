import {createServer} from 'node:http';
import {createHash,randomUUID,timingSafeEqual} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync,chmodSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {quote,validateSnapshot} from './quote.mjs';
import {AdminError,compareSheets,listSheets,sheetAction} from './sheet-admin.mjs';

const PUBLIC = fileURLToPath(new URL('../public/',import.meta.url));
// Pricing files always live in rate-service/var (git-ignored), whichever folder the server is started from.
const VAR = fileURLToPath(new URL('../var/',import.meta.url));
const PROGRAMS = new Set(['FHA35','CONV3','CONV5']);
const AREAS = Object.freeze({'49011':'Davis County, Utah','49057':'Weber County, Utah'});
const routes = new Map([
  ['/',['index.html','text/html; charset=utf-8']], ['/quote.css',['quote.css','text/css; charset=utf-8']],
  ['/quote-ui.mjs',['quote-ui.mjs','text/javascript; charset=utf-8']],
  ['/rate-assumptions',['rate-assumptions.html','text/html; charset=utf-8']], ['/rate-assumptions.css',['rate-assumptions.css','text/css; charset=utf-8']], ['/logo.svg',['logo.svg','image/svg+xml']], ['/admin',['admin.html','text/html; charset=utf-8']],
  ['/admin/sheets',['sheets.html','text/html; charset=utf-8']], ['/admin/sheets.mjs',['sheets.mjs','text/javascript; charset=utf-8']],
  ['/admin.css',['admin.css','text/css; charset=utf-8']], ['/admin.mjs',['admin.mjs','text/javascript; charset=utf-8']],
]);
const jsonHeaders={'Content-Type':'application/json; charset=utf-8'};
const hash = v => createHash('sha256').update(v).digest();
const own = (o,k) => Object.hasOwn(o,k);
class InputError extends Error { constructor(message,status=400){super(message);this.status=status;} }

function requireSnapshot(src) {
  if (!src || !Array.isArray(src.records) || src.records.length<1 || src.records.length>90) throw new InputError('Enter at least one and at most 90 rate rows.');
  if (src.mode!=='live' || typeof src.id!=='string' || !/^[a-zA-Z0-9_.-]{3,80}$/.test(src.id)) throw new InputError('Enter a version ID (letters, numbers, dots, dashes or underscores).');
  for(const [k,min,max] of [['sourceRef',3,350],['reviewedBy',2,120],['parityRef',0,350]]) {
    if(typeof src[k]!=='string'||src[k].trim().length<min||src[k].length>max) throw new InputError('Check '+k+'.');
  }
  const dates=['effectiveAt','expiresAt'].map(k=>{
    if(typeof src[k]!=='string'||!/(?:Z|[+-]\d\d:\d\d)$/.test(src[k])||!Number.isFinite(Date.parse(src[k]))) throw new InputError('Include an explicit time zone on both timestamps.');
    return Date.parse(src[k]);
  });
  if(dates[1]<=dates[0]||dates[1]-dates[0]>24*3600_000) throw new InputError('Expiration must follow the effective time and be within 24 hours.');
  for(const row of src.records) {
    if (!row || !PROGRAMS.has(row.product) || !own(AREAS,row.countyFips) || row.propertyType!=='single-family')
      throw new InputError('This pilot accepts the three 30-year fixed single-family Utah purchase programs in Davis and Weber only.');
  }
  const normalized={...src,effectiveAt:new Date(dates[0]).toISOString(),expiresAt:new Date(dates[1]).toISOString()};
  try { validateSnapshot(normalized); } catch(error) { throw new InputError(error.message||'Fix the invalid rate sheet.'); }
  return normalized;
}
function urlIfVerified(value) {
  if(!value) return null;
  try {
    const u=new URL(value);
    if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!u.hostname.endsWith('.my1003app.com')||u.port) return null;
    return u.href;
  } catch { return null; }
}
function openStore(file) {
  const path=resolve(file);
  if(!existsSync(path)) return {active:null,draft:null,paused:true,history:[]};
  const loaded=JSON.parse(readFileSync(path,'utf8'));
  if(!Array.isArray(loaded.history)||typeof loaded.paused!=='boolean') throw new Error('Invalid pricing store.');
  return loaded;
}
function store(file,value) {
  const at=resolve(file), dir=dirname(at);
  mkdirSync(dir,{recursive:true,mode:0o700});
  const temp=join(dir,'.write-'+randomUUID());
  writeFileSync(temp,JSON.stringify(value,null,2),{encoding:'utf8',mode:0o600,flag:'wx'});
  renameSync(temp,at);
  chmodSync(at,0o600);
}
async function body(req,max=100_000){
  if(req.headers['content-type']?.split(';')[0].toLowerCase()!=='application/json') throw new InputError('Use application/json.',415);
  if(Number(req.headers['content-length'])>max) throw new InputError('Request is too large.',413);
  let n=0, chunks=[];
  for await(const chunk of req){
    n+=chunk.length;
    if(n>max) throw new InputError('Request is too large.',413);
    chunks.push(chunk);
  }
  try {return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
  catch {throw new InputError('Invalid JSON.');}
}
function current(state,now,enabled) {
  const row=state.active;
  return enabled && !state.paused && row?.mode==='live' &&
    Date.parse(row.effectiveAt)<=+now && +now<Date.parse(row.expiresAt) ? row : null;
}
export function createApp({
  file=join(VAR,'pricing.json'), sheetStore=join(VAR,'lender-sheets.json'), lenderFacts=join(VAR,'lender-facts.json'), sheetDir=join(VAR,'sheets'), adminPassword='', enableLive=false,
  verifiedAriveUrl=null, now=()=>new Date(), staticRoot=PUBLIC
}={}) {
  const enabledAdmin=typeof adminPassword==='string'&&adminPassword.length>=24;
  if(enableLive&&!enabledAdmin) throw new Error('A unique admin password is required to enable pricing.');
  const expected=hash('summit:'+adminPassword);
  const server=createServer(async (req,res)=>{
    const host=req.headers.host || '';
    res.setHeader('Cache-Control','no-store, max-age=0');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.setHeader('Permissions-Policy','geolocation=(), camera=(), microphone=()');
    const send=(status,data,headers=jsonHeaders)=>{
      if(res.headersSent)return;
      res.writeHead(status,headers);
      res.end(headers===jsonHeaders?JSON.stringify(data):data);
    };
    let admin=false;
    try {
      if(!/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(host)) throw new InputError('Use the local Summit staging address.',421);
      if(!req.url?.startsWith('/')||req.url.startsWith('//')) throw new InputError('Invalid path.');
      const path=new URL(req.url,'http://'+host).pathname;
      admin=(path==='/admin'||path.startsWith('/admin.')||path.startsWith('/admin/')||path.startsWith('/api/admin/'));
      if(admin) {
        if(!enabledAdmin){send(503,{error:'Configure a unique admin password of at least 24 characters.'});return;}
        const auth=req.headers.authorization;
        let actual='';
        if(typeof auth==='string'&&auth.startsWith('Basic ')&&auth.length<1200)
          actual=Buffer.from(auth.slice(6),'base64').toString('utf8');
        if(!timingSafeEqual(hash(actual),expected)) {
          res.setHeader('WWW-Authenticate','Basic realm="Summit Pricing", charset="UTF-8"');
          send(401,{error:'Admin sign-in required.'});return;
        }
        if(req.method==='POST' && (req.headers.origin!=='http://'+host||req.headers['x-summit-admin']!=='1'))
          throw new InputError('Open admin in this same local window to change a rate sheet.',403);
      }
      if(req.method==='GET'&&routes.has(path)){
        const [name,type]=routes.get(path);
        try {send(200,readFileSync(join(staticRoot,name)),{'Content-Type':type});}
        catch {send(404,{error:'Page not available.'});}
        return;
      }
      if(req.method==='GET'&&path==='/api/meta') {
        const active=current(openStore(file),now(),enableLive);
        const scored=[...new Set(active?.records.map(x=>x.countyFips)??[])];
        send(200,{areas:scored.sort().map(countyFips=>({countyFips,label:AREAS[countyFips]})),applicationUrl:urlIfVerified(verifiedAriveUrl)});
        return;
      }
      if(req.method==='POST'&&path==='/api/quote'){
        const request=await body(req,2500);
        if(!request||typeof request!=='object'||Array.isArray(request)) throw new InputError('Enter the loan details.');
        const allow=new Set(['countyFips','price','fico','propertyType','occupancy','units','firstTimeBuyer','annualTax','annualInsurance','monthlyHoa']);
        if(Object.keys(request).some(k=>!allow.has(k))) throw new InputError('Enter loan details only. Do not send identifying information.');
        const instant=now(), active=current(openStore(file),instant,enableLive);
        if(!active){send(200,{status:'unavailable',reason:'No current pricing sheet is available. Please call Summit.',options:[]});return;}
        const result=quote(active,request,instant);
        send(200,result);
        return;
      }
      // Multi-lender sheets: list, compare, then load, publish, pause and the rest as named actions.
      if(path==='/api/admin/sheets'||path.startsWith('/api/admin/sheets/')) {
        const where={storeFile:sheetStore,factsFile:lenderFacts,dataDir:sheetDir,liveEnabled:enableLive,now:now()}, action=path.slice('/api/admin/sheets/'.length);
        if(req.method==='GET'&&path==='/api/admin/sheets'){send(200,listSheets(where));return;}
        if(req.method==='GET'&&action==='compare'){
          const q=new URL(req.url,'http://'+host).searchParams;
          send(200,compareSheets({...where,lenderId:q.get('lender')??'',usState:q.get('state')??''}));return;
        }
        if(req.method==='POST'){send(200,sheetAction(action,await body(req),where));return;}
      }
      if(req.method==='GET'&&path==='/api/admin/current'){
        const state=openStore(file);
        send(200,{snapshot:state.active,draft:state.draft,liveEnabled:enableLive,paused:state.paused});return;
      }
      if(req.method==='POST'&&['/api/admin/publish','/api/admin/draft','/api/admin/pause'].includes(path)){
        const request=await body(req), state=openStore(file), stamp=now();
        if(path==='/api/admin/draft') {
          if(!request||!request.snapshot) throw new InputError('No pricing sheet provided.');
          state.draft=requireSnapshot(request.snapshot);
          store(file,state); send(200,{ok:true});return;
        }
        if(path==='/api/admin/pause'){
          if(request?.approval!=='PAUSE') throw new InputError('Confirm PAUSE.');
          state.paused=true;
          state.history.push({event:'paused',at:stamp.toISOString(),id:state.active?.id??null});
          store(file,state);send(200,{ok:true});return;
        }
        if(!enableLive) throw new InputError('Publishing is disabled in this staging instance. Save a draft.',403);
        if(request?.approval!=='PUBLISH') throw new InputError('Confirm PUBLISH.');
        const next=requireSnapshot(request.snapshot);
        if(next.parityRef.trim().length<6) throw new InputError('Record the lender comparison before publishing.');
        if(!(Date.parse(next.effectiveAt)<=+stamp && +stamp<Date.parse(next.expiresAt)))
          throw new InputError('Only a currently effective sheet can be published.');
        const ledger=state.history.filter(x=>x.event==='published');
        if(ledger.some(x=>x.id===next.id)) throw new InputError('Choose a new pricing-sheet version; published versions are immutable.',409);
        const latest=ledger.at(-1);
        if(latest&&Date.parse(latest.effectiveAt)>Date.parse(next.effectiveAt)) throw new InputError('An older sheet cannot replace a newer effective version.',409);
        state.active=next;state.draft=null;state.paused=false;
        state.history.push({event:'published',id:next.id,at:stamp.toISOString(),effectiveAt:next.effectiveAt,digest:hash(JSON.stringify(next)).toString('hex'),sheet:next});
        store(file,state); send(200,{ok:true});return;
      }
      send(404,{error:'Page not found.'});
    }catch(error){
      if(error instanceof AdminError){send(error.status,{error:error.message,details:error.details});return;}
      if(error instanceof InputError){send(error.status,{error:error.message});return;}
      // Never expose data, filesystem paths or input values on an unexpected failure.
      send(503,admin?{error:'Pricing store unavailable. No public pricing has been changed.'}:
        {status:'unavailable',reason:'No current pricing is available. Please call Summit.',options:[]});
    }
  });
  server.requestTimeout=10_000;
  server.headersTimeout=8_000;
  return server;
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.SUMMIT_PORT||4178);
  if(!Number.isSafeInteger(port)||port<1||port>65535) throw new Error('Choose a valid local port.');
  createApp({file:process.env.SUMMIT_STORE||undefined,
    sheetStore:process.env.SUMMIT_SHEET_STORE||undefined,
    lenderFacts:process.env.SUMMIT_LENDER_FACTS||undefined,
    sheetDir:process.env.DATA_DIR||undefined,
    adminPassword:process.env.SUMMIT_ADMIN_PASSWORD||'',
    enableLive:process.env.SUMMIT_ENABLE_LIVE==='1',
    verifiedAriveUrl:process.env.SUMMIT_VERIFIED_ARIVE_URL||null,
  }).listen(port,'127.0.0.1',()=>console.log('Summit pricing staging: http://127.0.0.1:'+port));
}
