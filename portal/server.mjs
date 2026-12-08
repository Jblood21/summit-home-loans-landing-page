// Summit portal prototype: agent sign-in, agent-saved appraisal packets, secure document upload, staff review.
// Local only: binds to 127.0.0.1, encryption key from the environment, no real borrower data, nothing wired to
// ARIVE, HighLevel or email. Off unless someone runs `npm run portal` with PORTAL_ENC_KEY set.
import {createServer} from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync,readdirSync,unlinkSync,appendFileSync,statSync,chmodSync} from 'node:fs';
import {dirname,join,resolve,extname,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashPassword,verifyPassword,passwordProblem,tempPassword,token,sha256,safeEqual,base32Encode,base32Decode,
  verifyTotp,keyFromBase64,keyring,seal,open,sealJson,openJson,detectType,typeForName,UPLOAD_TYPES} from './lib/security.mjs';
import {cleanSnapshot} from '../dist/realtors/appraisal-prep/appraisal-prep.mjs';

const ROOT=fileURLToPath(new URL('..',import.meta.url));
const PUBLIC=fileURLToPath(new URL('./public/',import.meta.url));
const MIN=60_000, HOUR=60*MIN, DAY=24*HOUR;
export const ARIVE_AGENT_URL='https://1790749.myagentloans.com/';
// Pattern only. Summit's own borrower portal address has not been verified, so it is not linked anywhere yet.
export const ARIVE_BORROWER_URL_PATTERN='https://<summit-subdomain>.my1003app.com/';

const pages=new Map([
  ['/',['index.html','text/html; charset=utf-8']],
  ['/agent/',['agent.html','text/html; charset=utf-8']],
  ['/staff/',['staff.html','text/html; charset=utf-8']],
  ['/upload/',['upload.html','text/html; charset=utf-8']],
]);
const assets={'.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.otf':'font/otf'};
const JSON_TYPE={'Content-Type':'application/json; charset=utf-8'};
class HttpError extends Error{constructor(m,status=400,extra={}){super(m);this.status=status;this.extra=extra;}}

function writeFileAtomic(file,data){
  mkdirSync(dirname(file),{recursive:true,mode:0o700});
  const temp=join(dirname(file),'.write-'+randomUUID());
  writeFileSync(temp,data,{mode:0o600,flag:'wx'});
  renameSync(temp,file);
  try{chmodSync(file,0o600);}catch{}
}
const readJson=(file,fallback)=>{try{return JSON.parse(readFileSync(file,'utf8'));}catch{return fallback;}};

async function readBody(req,max){
  const declared=Number(req.headers['content-length']);
  if(Number.isFinite(declared)&&declared>max) throw new HttpError('That’s too large. The limit is '+Math.round(max/1024/1024)+' MB.',413);
  let n=0;const chunks=[];
  for await(const c of req){n+=c.length;if(n>max)throw new HttpError('That’s too large. The limit is '+Math.round(max/1024/1024)+' MB.',413);chunks.push(c);}
  return Buffer.concat(chunks);
}
async function readJsonBody(req,max=20_000){
  if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json') throw new HttpError('Use application/json.',415);
  try{return JSON.parse((await readBody(req,max)).toString('utf8'));}catch(e){if(e instanceof HttpError)throw e;throw new HttpError('Invalid JSON.');}
}
// Minimal multipart/form-data parser for one bounded, fully buffered request.
export function parseMultipart(buf,contentType){
  const m=/boundary=(?:"([^"]{1,70})"|([^;\s]{1,70}))/i.exec(contentType||'');
  if(!m) throw new HttpError('Send the form as multipart/form-data.',415);
  const boundary=Buffer.from('--'+(m[1]||m[2]));
  const fields={},files=[];
  let pos=buf.indexOf(boundary);
  if(pos!==0) throw new HttpError('Malformed upload.');
  for(;;){
    let start=pos+boundary.length;
    if(buf[start]===45&&buf[start+1]===45) break; // closing "--"
    if(buf[start]!==13||buf[start+1]!==10) throw new HttpError('Malformed upload.');
    start+=2;
    const next=buf.indexOf(Buffer.concat([Buffer.from('\r\n'),boundary]),start);
    if(next<0) throw new HttpError('Malformed upload.');
    const part=buf.subarray(start,next);
    const headEnd=part.indexOf('\r\n\r\n');
    if(headEnd<0) throw new HttpError('Malformed upload.');
    const head=part.subarray(0,headEnd).toString('utf8');
    const content=part.subarray(headEnd+4);
    const name=/name="([^"]{1,40})"/i.exec(head)?.[1];
    const filename=/filename="([^"]{0,255})"/i.exec(head)?.[1];
    if(!name) throw new HttpError('Malformed upload.');
    if(filename!==undefined) files.push({field:name,filename,data:content});
    else{ if(content.length>2000) throw new HttpError('A form field is too long.'); fields[name]=content.toString('utf8'); }
    if(Object.keys(fields).length+files.length>20) throw new HttpError('Too many form fields.');
    pos=next+2;
  }
  return {fields,files};
}

function limiter(now,{max,windowMs}){
  const hits=new Map();
  return key=>{
    const t=now().getTime();
    const list=(hits.get(key)||[]).filter(x=>t-x<windowMs);
    list.push(t);hits.set(key,list);
    if(hits.size>10_000) for(const [k,v] of hits) if(!v.some(x=>t-x<windowMs)) hits.delete(k);
    return list.length<=max;
  };
}
const EMAIL=/^[^\s@<>"]{1,64}@[^\s@<>"]{1,180}\.[a-z]{2,24}$/i;
const clean=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';

export function createPortal({
  encKey=process.env.PORTAL_ENC_KEY, previousKeys=[],
  dataDir=join(ROOT,'portal/var'), distDir=join(ROOT,'dist'),
  siteOrigin='http://127.0.0.1:4175', publicOrigin='', secureCookies=false,
  now=()=>new Date(), retentionDays=30, maxUploadBytes=15*1024*1024,
  idleMs=30*MIN, absoluteMs=12*HOUR, lockAfter=5, lockMs=15*MIN,
  requireStaffMfa=true, scryptN, notify=null, uploadsPerHour=10,
}={}){
  const ring=keyring(keyFromBase64(encKey),previousKeys.map((k,i)=>keyFromBase64(k,'PORTAL_ENC_KEY_PREVIOUS #'+(i+1))));
  const files={accounts:join(dataDir,'accounts.json'),audit:join(dataDir,'audit.log'),uploads:join(dataDir,'uploads'),packets:join(dataDir,'packets')};
  mkdirSync(dataDir,{recursive:true,mode:0o700});
  const cookieName=secureCookies?'__Host-summit_portal':'summit_portal';
  const sessions=new Map(); // sha256(token) -> session. In memory: a restart signs everyone out.
  const loginLimit=limiter(now,{max:20,windowMs:15*MIN});
  const uploadLimit=limiter(now,{max:uploadsPerHour,windowMs:HOUR});
  const nowMs=()=>now().getTime();
  const iso=()=>now().toISOString();

  // ---- Accounts ----
  const loadAccounts=()=>readJson(files.accounts,{users:[]});
  const saveAccounts=a=>writeFileAtomic(files.accounts,JSON.stringify(a,null,2));
  const publicUser=u=>({id:u.id,email:u.email,name:u.name,role:u.role,disabled:!!u.disabled,mfa:!!u.totp?.enabled,
    mustChange:!!u.mustChange,locked:(u.lockedUntil||0)>nowMs(),createdAt:u.createdAt,lastLoginAt:u.lastLoginAt||null});
  function updateUser(id,fn){const a=loadAccounts();const u=a.users.find(x=>x.id===id);if(!u)throw new HttpError('Account not found.',404);fn(u);saveAccounts(a);return u;}

  async function createUser({email,name,role='agent',password,mustChange=!password,by='cli'}){
    email=clean(email,200).toLowerCase(); name=clean(name,100);
    if(!EMAIL.test(email)) throw new HttpError('Enter a valid email address.');
    if(!name) throw new HttpError('Enter the person’s name.');
    if(!['agent','staff'].includes(role)) throw new HttpError('Unknown role.');
    const a=loadAccounts();
    if(a.users.some(u=>u.email===email)) throw new HttpError('There’s already an account for that email.',409);
    const temp=password?null:tempPassword();
    if(password){const p=passwordProblem(password,email);if(p)throw new HttpError(p);}
    const user={id:randomBytes(12).toString('hex'),email,name,role,hash:await hashPassword(password||temp,{N:scryptN}),
      mustChange,disabled:false,failed:0,lockedUntil:0,totp:null,createdAt:iso(),createdBy:by};
    a.users.push(user);saveAccounts(a);
    audit({actor:by,action:'account.create',target:user.id,detail:role+' '+email});
    return {user:publicUser(user),tempPassword:temp};
  }

  // ---- Audit log: append-only JSON lines, each entry chained to the previous by hash ----
  let lastHash=(()=>{try{const lines=readFileSync(files.audit,'utf8').trim().split('\n');return JSON.parse(lines.at(-1)).hash;}catch{return '0'.repeat(64);}})();
  function audit({actor,action,target='',detail='',ip=''}){
    const entry={at:iso(),actor,action,target,detail,ip,prev:lastHash};
    entry.hash=sha256(JSON.stringify(entry)).toString('hex');
    mkdirSync(dataDir,{recursive:true,mode:0o700});
    appendFileSync(files.audit,JSON.stringify(entry)+'\n',{mode:0o600});
    lastHash=entry.hash;
  }
  function readAudit(limit=500){
    try{return readFileSync(files.audit,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)).slice(-limit).reverse();}catch{return [];}
  }
  function verifyAuditChain(){
    let prev='0'.repeat(64);
    for(const e of readAudit(Infinity).reverse()){
      const {hash,...rest}=e;
      if(rest.prev!==prev||sha256(JSON.stringify(rest)).toString('hex')!==hash) return false;
      prev=hash;
    }
    return true;
  }

  // ---- Sessions ----
  function startSession(user,res){
    const t=token();
    const s={userId:user.id,role:user.role,csrf:token(),created:nowMs(),seen:nowMs(),
      stage:user.mustChange?'password':(user.role==='staff'&&requireStaffMfa&&!user.totp?.enabled)?'mfa':'full'};
    sessions.set(sha256(t).toString('hex'),s);
    res.setHeader('Set-Cookie',`${cookieName}=${t}; Path=/; HttpOnly; SameSite=Strict${secureCookies?'; Secure':''}; Max-Age=${Math.floor(absoluteMs/1000)}`);
    return s;
  }
  const clearCookie=res=>res.setHeader('Set-Cookie',`${cookieName}=; Path=/; HttpOnly; SameSite=Strict${secureCookies?'; Secure':''}; Max-Age=0`);
  function getSession(req){
    const raw=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='));
    if(!raw) return null;
    const key=sha256(raw.slice(cookieName.length+1)).toString('hex');
    const s=sessions.get(key);
    if(!s) return null;
    const t=nowMs();
    if(t-s.seen>idleMs||t-s.created>absoluteMs){sessions.delete(key);return null;}
    const user=loadAccounts().users.find(u=>u.id===s.userId);
    if(!user||user.disabled){sessions.delete(key);return null;}
    s.seen=t;
    return {...s,key,user};
  }
  const endUserSessions=(userId,except)=>{for(const [k,s] of sessions) if(s.userId===userId&&k!==except) sessions.delete(k);};

  // ---- Uploads ----
  const uploadId=id=>{if(!/^[a-f0-9]{32}$/.test(String(id)))throw new HttpError('Not found.',404);return id;};
  const metaFile=id=>join(files.uploads,uploadId(id)+'.json');
  const blobFile=id=>join(files.uploads,uploadId(id)+'.bin');
  function listUploads(){
    if(!existsSync(files.uploads)) return [];
    return readdirSync(files.uploads).filter(f=>/^[a-f0-9]{32}\.json$/.test(f)).map(f=>readJson(join(files.uploads,f),null)).filter(Boolean)
      .sort((a,b)=>b.receivedAt.localeCompare(a.receivedAt));
  }
  const describe=m=>({id:m.id,receivedAt:m.receivedAt,size:m.size,type:m.type,purgeAfter:m.purgeAfter,
    ...openJson(ring,m.contact,'upload-meta:'+m.id)});
  function storeUpload({data,type,contact}){
    const id=randomBytes(16).toString('hex');
    const received=now();
    const meta={id,receivedAt:received.toISOString(),purgeAfter:new Date(received.getTime()+retentionDays*DAY).toISOString(),
      size:data.length,type,sha256:sha256(data).toString('hex'),keyId:ring.current.id.toString('hex'),
      contact:sealJson(ring,contact,'upload-meta:'+id)};
    writeFileAtomic(blobFile(id),seal(ring,data,'upload:'+id));
    writeFileAtomic(metaFile(id),JSON.stringify(meta,null,2));
    return meta;
  }
  function readUpload(id){
    const meta=readJson(metaFile(id),null);
    if(!meta) throw new HttpError('Not found.',404);
    const data=open(ring,readFileSync(blobFile(id)),'upload:'+id);
    if(sha256(data).toString('hex')!==meta.sha256) throw new Error('Checksum mismatch.');
    return {meta,data};
  }
  function deleteUpload(id){
    for(const f of [blobFile(id),metaFile(id)]) if(existsSync(f)) unlinkSync(f);
  }
  function purge({dryRun=true,actor='system'}={}){
    const t=nowMs();
    const due=listUploads().filter(m=>Date.parse(m.purgeAfter)<=t).map(m=>({id:m.id,receivedAt:m.receivedAt,purgeAfter:m.purgeAfter}));
    if(!dryRun){
      for(const m of due) deleteUpload(m.id);
      if(due.length||actor!=='system') audit({actor,action:'upload.purge',detail:due.length+' file(s) past '+retentionDays+' days'});
    }
    return {dryRun,retentionDays,due};
  }

  // ---- Agent packets (appraisal prep), one encrypted file per agent ----
  const packetFile=userId=>join(files.packets,String(userId).replace(/[^a-f0-9]/g,'')+'.bin');
  function loadPackets(userId){
    const f=packetFile(userId);
    if(!existsSync(f)) return [];
    return JSON.parse(open(ring,readFileSync(f),'packets:'+userId).toString('utf8'));
  }
  const savePackets=(userId,list)=>writeFileAtomic(packetFile(userId),seal(ring,Buffer.from(JSON.stringify(list)),'packets:'+userId));
  const packetSummary=p=>({id:p.id,title:p.title,role:p.snapshot.role,updatedAt:p.updatedAt});
  const packetTitle=s=>s.property.address||('Untitled '+(s.role==='buyer'?'buyer’s':'listing')+' packet');

  // ---- HTTP ----
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Cross-Origin-Opener-Policy','same-origin');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    if(secureCookies) res.setHeader('Strict-Transport-Security','max-age=31536000');
    const send=(status,data,headers=JSON_TYPE)=>{if(res.headersSent)return;res.writeHead(status,headers);res.end(headers===JSON_TYPE?JSON.stringify(data):data);};
    const ip=req.socket.remoteAddress||'';
    try{
      const host=req.headers.host||'';
      if(!publicOrigin&&!/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(host)) throw new HttpError('Use the local portal address.',421);
      const origin=publicOrigin||((secureCookies?'https://':'http://')+host);
      const url=new URL(req.url,origin);
      const path=url.pathname;
      const isWrite=req.method!=='GET'&&req.method!=='HEAD';
      if(isWrite&&(req.headers.origin!==origin||req.headers['x-summit-portal']!=='1'))
        throw new HttpError('Open the portal in this same window to make changes.',403);
      const session=getSession(req);
      const needCsrf=()=>{if(!session||!safeEqual(req.headers['x-csrf-token'],session.csrf))throw new HttpError('Your session expired. Reload the page and sign in again.',403);};
      const need=(role)=>{
        if(!session) throw new HttpError('Sign in first.',401);
        if(session.stage!=='full') throw new HttpError(session.stage==='password'?'Choose a new password first.':'Set up two-step sign-in first.',403,{stage:session.stage});
        if(role&&session.user.role!==role) throw new HttpError('Not found.',404);
        if(isWrite) needCsrf();
        return session;
      };

      // Pages and assets
      if(req.method==='GET'&&pages.has(path)){
        const [name,type]=pages.get(path);send(200,readFileSync(join(PUBLIC,name)),{'Content-Type':type});return;
      }
      if(req.method==='GET'&&path.startsWith('/portal-assets/')){
        const name=path.slice('/portal-assets/'.length);
        if(!/^[a-z0-9-]+\.(?:css|mjs)$/.test(name)||!existsSync(join(PUBLIC,name))) throw new HttpError('Not found.',404);
        send(200,readFileSync(join(PUBLIC,name)),{'Content-Type':assets[extname(name)]});return;
      }
      if(req.method==='GET'&&path==='/agent/appraisal-prep/'){
        if(!session||session.stage!=='full'||session.user.role!=='agent'){res.writeHead(303,{Location:'/'});res.end();return;}
        // The public tool, plus the portal's "save to my account" panel. The portal's own CSP header still applies.
        const html=readFileSync(join(distDir,'realtors/appraisal-prep/index.html'),'utf8')
          .replace("connect-src 'none'","connect-src 'self'")
          .replace('</head>','<link rel="stylesheet" href="/portal-assets/ap-account.css"><script type="module" src="/portal-assets/ap-account.mjs"></script></head>');
        send(200,html,{'Content-Type':'text/html; charset=utf-8'});return;
      }
      if(req.method==='GET'&&!path.startsWith('/api/')){
        const ext=extname(path).toLowerCase();
        if(assets[ext]){ // read-only public site assets (styles, fonts, images, the appraisal prep module)
          const abs=normalize(join(distDir,decodeURIComponent(path)));
          if(abs.startsWith(normalize(distDir)+sep)&&existsSync(abs)&&statSync(abs).isFile()){send(200,readFileSync(abs),{'Content-Type':assets[ext]});return;}
          throw new HttpError('Not found.',404);
        }
        if(ext===''||ext==='.html'){res.writeHead(302,{Location:siteOrigin+path});res.end();return;} // public pages live on the site
        throw new HttpError('Not found.',404);
      }

      // ---- Session API ----
      if(req.method==='GET'&&path==='/api/session'){
        if(!session){send(200,{signedIn:false});return;}
        send(200,{signedIn:true,stage:session.stage,csrf:session.csrf,user:publicUser(session.user),
          idleMinutes:idleMs/MIN,ariveAgentUrl:ARIVE_AGENT_URL,siteOrigin});return;
      }
      if(req.method==='POST'&&path==='/api/login'){
        if(!loginLimit(ip)) throw new HttpError('Too many sign-in attempts from this connection. Wait 15 minutes and try again.',429);
        const b=await readJsonBody(req);
        const email=clean(b?.email,200).toLowerCase();
        const user=loadAccounts().users.find(u=>u.email===email);
        const ok=await verifyPassword(typeof b?.password==='string'?b.password:'',user?.hash);
        const fail=(why)=>{
          if(user) updateUser(user.id,u=>{u.failed=(u.failed||0)+1;if(u.failed>=lockAfter){u.lockedUntil=nowMs()+lockMs;u.failed=0;audit({actor:u.email,action:'login.locked',target:u.id,ip});}});
          audit({actor:email||'(blank)',action:'login.fail',detail:why,ip});
          throw new HttpError('That email and password didn’t work. After '+lockAfter+' wrong tries an account is locked for '+lockMs/MIN+' minutes.',401);
        };
        if(!user) fail('unknown');
        if((user.lockedUntil||0)>nowMs()){audit({actor:email,action:'login.fail',detail:'locked',ip});throw new HttpError('That email and password didn’t work. After '+lockAfter+' wrong tries an account is locked for '+lockMs/MIN+' minutes.',401);}
        if(user.disabled) fail('disabled');
        if(!ok) fail('password');
        if(user.totp?.enabled){
          if(!b.code) throw new HttpError('Enter the 6-digit code from your authenticator app.',401,{needCode:true});
          const secret=base32Decode(openJson(ring,user.totp.secret,'totp:'+user.id));
          const step=verifyTotp(secret,String(b.code).replace(/\s/g,''),nowMs(),user.totp.lastStep??-1);
          if(step<0) fail('code');
          updateUser(user.id,u=>{u.totp.lastStep=step;});
        }
        const fresh=updateUser(user.id,u=>{u.failed=0;u.lockedUntil=0;u.lastLoginAt=iso();});
        const s=startSession(fresh,res);
        audit({actor:email,action:'login.ok',target:user.id,ip});
        send(200,{ok:true,stage:s.stage,role:fresh.role});return;
      }
      if(req.method==='POST'&&path==='/api/logout'){
        if(session){needCsrf();sessions.delete(session.key);audit({actor:session.user.email,action:'logout',ip});}
        clearCookie(res);send(200,{ok:true});return;
      }
      if(req.method==='POST'&&path==='/api/password'){
        if(!session) throw new HttpError('Sign in first.',401);
        needCsrf();
        const b=await readJsonBody(req);
        if(!await verifyPassword(String(b?.current??''),session.user.hash)) throw new HttpError('Your current password isn’t right.',400);
        const problem=passwordProblem(b?.next,session.user.email);
        if(problem) throw new HttpError(problem);
        if(b.next===b.current) throw new HttpError('Choose a password you haven’t just used.');
        const hash=await hashPassword(b.next,{N:scryptN});
        const u=updateUser(session.userId,x=>{x.hash=hash;x.mustChange=false;});
        sessions.delete(session.key);endUserSessions(u.id);
        const s=startSession(u,res);
        audit({actor:u.email,action:'password.change',target:u.id,ip});
        send(200,{ok:true,stage:s.stage});return;
      }
      if(req.method==='POST'&&path==='/api/totp/setup'){
        if(!session||session.stage==='password') throw new HttpError('Sign in first.',401);
        needCsrf();
        const secret=base32Encode(randomBytes(20));
        sessions.get(session.key).pendingTotp=secret; // kept server-side until confirmed
        send(200,{secret,uri:'otpauth://totp/'+encodeURIComponent('Summit Home Loans:'+session.user.email)+'?secret='+secret+'&issuer='+encodeURIComponent('Summit Home Loans')});return;
      }
      if(req.method==='POST'&&path==='/api/totp/confirm'){
        if(!session||session.stage==='password') throw new HttpError('Sign in first.',401);
        needCsrf();
        const pending=sessions.get(session.key).pendingTotp;
        if(!pending) throw new HttpError('Start two-step setup again.');
        const b=await readJsonBody(req);
        const step=verifyTotp(base32Decode(pending),String(b?.code??'').replace(/\s/g,''),nowMs());
        if(step<0) throw new HttpError('That code didn’t match. Check the time on your phone and try the next code.');
        updateUser(session.userId,u=>{u.totp={enabled:true,secret:sealJson(ring,pending,'totp:'+u.id),lastStep:step};});
        const live=sessions.get(session.key);delete live.pendingTotp;live.stage='full';
        audit({actor:session.user.email,action:'mfa.enable',target:session.userId,ip});
        send(200,{ok:true,stage:'full'});return;
      }

      // ---- Public secure upload ----
      if(req.method==='POST'&&path==='/api/uploads'){
        if(!uploadLimit(ip)) throw new HttpError('Too many uploads from this connection. Wait an hour or call Summit at 801-855-8535.',429);
        const ct=req.headers['content-type']||'';
        if(!/^multipart\/form-data;/i.test(ct)) throw new HttpError('Send the form as multipart/form-data.',415);
        const {fields,files:parts}=parseMultipart(await readBody(req,maxUploadBytes+64*1024),ct);
        if(fields.website) {send(200,{ok:true,reference:'RECEIVED'});return;} // honeypot: bots fill hidden fields
        const name=clean(fields.name,100), email=clean(fields.email,200).toLowerCase(), phone=clean(fields.phone,30), loanRef=clean(fields.loanRef,40);
        if(!name) throw new HttpError('Enter your name.');
        if(!email&&!phone) throw new HttpError('Enter an email address or phone number so we can match the document to you.');
        if(email&&!EMAIL.test(email)) throw new HttpError('Check the email address.');
        if(phone&&!/^[0-9+().\-\s]{7,30}$/.test(phone)) throw new HttpError('Check the phone number.');
        if(loanRef&&!/^[A-Za-z0-9-]{1,40}$/.test(loanRef)) throw new HttpError('Loan reference can use letters, numbers and dashes only.');
        if(fields.consent!=='yes') throw new HttpError('Check the box to confirm you want Summit to receive this document.');
        if(parts.length!==1||parts[0].field!=='file') throw new HttpError('Choose one file to upload.');
        const file=parts[0];
        if(!file.data.length) throw new HttpError('That file is empty.');
        if(file.data.length>maxUploadBytes) throw new HttpError('That file is over '+Math.round(maxUploadBytes/1024/1024)+' MB.',413);
        const detected=detectType(file.data), byName=typeForName(file.filename);
        if(!detected||detected!==byName) throw new HttpError('Upload a PDF, JPG, PNG or HEIC file. The file’s contents must match its type.',415);
        const fileName=clean(file.filename.split(/[\\/]/).pop(),120).replace(/[^\w .()-]/g,'_')||'document';
        const meta=storeUpload({data:file.data,type:detected,contact:{name,email,phone,loanRef,fileName,
          consent:'Uploader confirmed they want Summit Home Loans to receive this document.',ip}});
        audit({actor:'public',action:'upload.receive',target:meta.id,detail:detected+' '+meta.size+' bytes',ip});
        // HOOK (not wired): tell the Summit team a document arrived. Send only the id and time, never the file or
        // contact details, and only to a verified Summit-owned destination approved by Alan. For example:
        //   await notify?.({event:'upload.received',id:meta.id,receivedAt:meta.receivedAt});
        //   → HighLevel workflow webhook or a staff email ("A new document is waiting in the portal").
        if(typeof notify==='function'){try{await notify({event:'upload.received',id:meta.id,receivedAt:meta.receivedAt});}catch{}}
        send(200,{ok:true,reference:meta.id.slice(0,8).toUpperCase()});return;
      }

      // ---- Agent API ----
      if(path==='/api/packets'||path.startsWith('/api/packets/')){
        const s=need('agent');
        const id=path.split('/')[3]||'';
        if(id&&!/^[a-f0-9]{24}$/.test(id)) throw new HttpError('Not found.',404);
        const list=loadPackets(s.userId);
        if(req.method==='GET'&&!id){send(200,{packets:list.map(packetSummary)});return;}
        if(req.method==='GET'){const p=list.find(x=>x.id===id);if(!p)throw new HttpError('Not found.',404);send(200,{packet:p});return;}
        if(req.method==='POST'&&!id){
          const b=await readJsonBody(req,100_000);
          const snapshot=cleanSnapshot(b?.snapshot);
          if(!snapshot) throw new HttpError('That packet couldn’t be read.');
          const existing=b.id&&list.find(x=>x.id===b.id);
          if(b.id&&!existing) throw new HttpError('Not found.',404);
          if(!existing&&list.length>=50) throw new HttpError('You can keep up to 50 packets. Delete one first.');
          const p=existing||{id:randomBytes(12).toString('hex'),createdAt:iso()};
          Object.assign(p,{snapshot,title:packetTitle(snapshot),updatedAt:iso()});
          if(!existing) list.unshift(p);
          savePackets(s.userId,list);
          send(200,{ok:true,packet:packetSummary(p)});return;
        }
        if(req.method==='POST'&&id&&url.searchParams.get('action')==='delete'){
          const next=list.filter(x=>x.id!==id);
          if(next.length===list.length) throw new HttpError('Not found.',404);
          savePackets(s.userId,next);send(200,{ok:true});return;
        }
        throw new HttpError('Not found.',404);
      }

      // ---- Staff API ----
      if(path.startsWith('/api/staff/')){
        const s=need('staff');
        const actor=s.user.email;
        const parts=path.split('/').slice(3); // e.g. ['uploads', id, 'download']
        if(req.method==='GET'&&path==='/api/staff/uploads'){
          const list=listUploads().map(m=>{try{return describe(m);}catch{return {id:m.id,receivedAt:m.receivedAt,size:m.size,type:m.type,error:'Can’t decrypt details'};}});
          audit({actor,action:'upload.list',detail:list.length+' shown',ip});
          send(200,{uploads:list,retentionDays});return;
        }
        if(req.method==='GET'&&parts[0]==='uploads'&&parts[2]==='download'){
          const {meta,data}=readUpload(parts[1]);
          const info=describe(meta);
          audit({actor,action:'upload.download',target:meta.id,ip});
          const ext=UPLOAD_TYPES[meta.type].ext[0];
          send(200,data,{'Content-Type':UPLOAD_TYPES[meta.type].mime,'Content-Length':String(data.length),
            'Content-Disposition':`attachment; filename="summit-upload-${meta.id.slice(0,8)}${ext}"; filename*=UTF-8''${encodeURIComponent(info.fileName)}`,
            'Content-Security-Policy':"default-src 'none'; sandbox"});return;
        }
        if(req.method==='POST'&&parts[0]==='uploads'&&parts[2]==='delete'){
          if(!existsSync(metaFile(parts[1]))) throw new HttpError('Not found.',404);
          deleteUpload(parts[1]);audit({actor,action:'upload.delete',target:parts[1],ip});
          send(200,{ok:true});return;
        }
        if(req.method==='GET'&&path==='/api/staff/audit'){send(200,{entries:readAudit(500),chainOk:verifyAuditChain()});return;}
        if(req.method==='GET'&&path==='/api/staff/purge'){send(200,purge({dryRun:true}));return;}
        if(req.method==='POST'&&path==='/api/staff/purge'){send(200,purge({dryRun:false,actor}));return;}
        if(req.method==='GET'&&path==='/api/staff/accounts'){send(200,{accounts:loadAccounts().users.map(publicUser)});return;}
        if(req.method==='POST'&&path==='/api/staff/accounts'){
          const b=await readJsonBody(req);
          const r=await createUser({email:b?.email,name:b?.name,role:b?.role==='staff'?'staff':'agent',by:actor});
          send(200,r);return; // the temporary password is shown once and never stored in plain text
        }
        if(req.method==='POST'&&parts[0]==='accounts'&&/^[a-f0-9]{24}$/.test(parts[1]||'')){
          const id=parts[1], act=parts[2];
          if(id===s.userId) throw new HttpError('Ask another staff member to change your own account.');
          if(act==='reset-password'){
            const temp=tempPassword();const hash=await hashPassword(temp,{N:scryptN});
            const u=updateUser(id,x=>{x.hash=hash;x.mustChange=true;x.failed=0;x.lockedUntil=0;});
            endUserSessions(id);audit({actor,action:'account.reset-password',target:id,detail:u.email,ip});
            send(200,{ok:true,tempPassword:temp});return;
          }
          if(act==='reset-mfa'){const u=updateUser(id,x=>{x.totp=null;});endUserSessions(id);audit({actor,action:'account.reset-mfa',target:id,detail:u.email,ip});send(200,{ok:true});return;}
          if(act==='disable'||act==='enable'){
            const u=updateUser(id,x=>{x.disabled=act==='disable';});
            if(act==='disable') endUserSessions(id);
            audit({actor,action:'account.'+act,target:id,detail:u.email,ip});send(200,{ok:true});return;
          }
          if(act==='unlock'){const u=updateUser(id,x=>{x.failed=0;x.lockedUntil=0;});audit({actor,action:'account.unlock',target:id,detail:u.email,ip});send(200,{ok:true});return;}
        }
        throw new HttpError('Not found.',404);
      }
      throw new HttpError('Not found.',404);
    }catch(error){
      if(error instanceof HttpError){send(error.status,{error:error.message,...error.extra});return;}
      send(500,{error:'Something went wrong. Nothing was changed.'});
    }
  });
  server.requestTimeout=120_000;
  server.headersTimeout=15_000;
  server.portal={createUser,purge,audit,readAudit,verifyAuditChain,sessions,files,ring,storeUpload,readUpload,listUploads};
  return server;
}

// ---- Command line ----
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [cmd,...args]=process.argv.slice(2);
  const opts={
    encKey:process.env.PORTAL_ENC_KEY,
    previousKeys:(process.env.PORTAL_ENC_KEY_PREVIOUS||'').split(',').map(s=>s.trim()).filter(Boolean),
    retentionDays:Number(process.env.PORTAL_RETENTION_DAYS||30),
    siteOrigin:process.env.PORTAL_SITE_ORIGIN||'http://127.0.0.1:4175',
  };
  let portal;
  try{portal=createPortal(opts);}catch(e){console.error(e.message+'\nCreate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64\'))"\nThen set PORTAL_ENC_KEY in your shell (never in a file in this folder).');process.exit(1);}
  if(cmd==='create-staff'||cmd==='create-agent'){
    const [email,...name]=args;
    portal.portal.createUser({email,name:name.join(' '),role:cmd==='create-staff'?'staff':'agent',by:'cli'})
      .then(r=>{console.log('Created '+r.user.role+' '+r.user.email+'.\nTemporary password (shown once, must be changed at first sign-in): '+r.tempPassword);})
      .catch(e=>{console.error(e.message);process.exit(1);});
  }else if(cmd==='purge'){
    const r=portal.portal.purge({dryRun:args.includes('--dry-run'),actor:'cli'});
    console.log((r.dryRun?'Dry run. Would delete ':'Deleted ')+r.due.length+' upload(s) older than '+r.retentionDays+' days.');
    for(const d of r.due) console.log('  '+d.id+'  received '+d.receivedAt);
  }else if(!cmd){
    const port=Number(process.env.PORTAL_PORT||4185);
    portal.listen(port,'127.0.0.1',()=>console.log('Summit portal prototype: http://127.0.0.1:'+port+'/  (upload: /upload/, staff: /staff/)'));
    const tick=()=>{try{const r=portal.portal.purge({dryRun:false});if(r.due.length)console.log('Purged '+r.due.length+' upload(s).');}catch(e){console.error('Purge failed:',e.message);}};
    tick();setInterval(tick,HOUR).unref();
  }else{
    console.error('Usage: node portal/server.mjs [create-staff|create-agent <email> <name> | purge [--dry-run]]');process.exit(1);
  }
}
