import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import http from 'node:http';
import {createPortal,parseMultipart} from '../server.mjs';
import {hashPassword,verifyPassword,keyring,seal,open,detectType,typeForName,base32Decode,base32Encode,totp,totpAt,verifyTotp} from '../lib/security.mjs';

// Synthetic fixtures only: made-up people, example.com addresses, generated keys.
const KEY=randomBytes(32).toString('base64');
const PW_A='blue fixture passphrase 0001', PW_B='green fixture passphrase 0002', PW_S='amber fixture passphrase 0003';
const PDF=Buffer.concat([Buffer.from('%PDF-1.7\n'),Buffer.alloc(200,32),Buffer.from('\n%%EOF\n')]);
const PNG=Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),Buffer.alloc(64)]);
const HEIC=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypheic'),Buffer.alloc(64)]);

async function start(t,opts={}){
  const dir=mkdtempSync(join(tmpdir(),'summit-portal-'));
  const clock={t:Date.parse('2026-12-07T17:00:00Z')};
  const server=createPortal({encKey:KEY,dataDir:dir,now:()=>new Date(clock.t),scryptN:1<<14,...opts});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  t.after(async()=>{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true});});
  const p=server.portal;
  // A tiny browser: keeps one cookie and the CSRF token per client.
  const client=()=>{
    let cookie='',csrf='';
    const req=async(path,{method='GET',body,form,headers={}}={})=>{
      const h={...(cookie?{Cookie:cookie}:{}),...(method!=='GET'?{Origin:origin,'X-Summit-Portal':'1'}:{}),...(csrf?{'X-CSRF-Token':csrf}:{}),...headers};
      if(body!==undefined)h['Content-Type']='application/json';
      const r=await fetch(origin+path,{method,headers:h,body:form??(body===undefined?undefined:JSON.stringify(body)),redirect:'manual'});
      const set=r.headers.get('set-cookie');
      if(set){const v=set.split(';')[0];cookie=v.endsWith('=')?'':v;}
      return r;
    };
    const api=async(path,o)=>{const r=await req(path,o);return {status:r.status,data:r.headers.get('content-type')?.includes('json')?await r.json():null,res:r};};
    return {req,api,
      async login(email,password,code){
        const r=await api('/api/login',{method:'POST',body:{email,password,code}});
        if(r.status===200){const s=await api('/api/session');csrf=s.data.csrf||'';}
        return r;
      },
      setCsrf(v){csrf=v;},get cookie(){return cookie;}};
  };
  return {dir,clock,origin,p,client,server};
}
async function staffClient(env){
  await env.p.createUser({email:'staff@example.com',name:'Test Staff',role:'staff',password:PW_S,mustChange:false});
  const c=env.client();
  assert.equal((await c.login('staff@example.com',PW_S)).status,200);
  const setup=await c.api('/api/totp/setup',{method:'POST',body:{}});
  assert.equal(setup.status,200);
  const code=totp(base32Decode(setup.data.secret),env.clock.t);
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code}})).status,200);
  return {c,secret:setup.data.secret};
}
function uploadForm(fields,file,name){
  const f=new FormData();
  for(const [k,v] of Object.entries(fields))f.append(k,v);
  if(file)f.append('file',new Blob([file]),name);
  return f;
}
const goodFields={name:'Pat Example',email:'pat@example.com',phone:'801-555-0100',loanRef:'TEST-001',consent:'yes'};

test('passwords are hashed with scrypt and a unique salt, and verified in constant time',async()=>{
  const a=await hashPassword('correct horse battery',{N:1<<14}), b=await hashPassword('correct horse battery',{N:1<<14});
  assert.match(a,/^scrypt\$16384\$8\$1\$/);
  assert.notEqual(a,b,'salts differ');
  assert.ok(!a.includes('correct'));
  assert.equal(await verifyPassword('correct horse battery',a),true);
  assert.equal(await verifyPassword('correct horse batterY',a),false);
  assert.equal(await verifyPassword('anything',undefined),false,'unknown user still does the work and fails');
});

test('refuses to start without a 32-byte key',()=>{
  assert.throws(()=>createPortal({encKey:''}),/32 random bytes/);
  assert.throws(()=>createPortal({encKey:randomBytes(16).toString('base64')}),/32 random bytes/);
});

test('TOTP matches the RFC 6238 test vector and rejects reuse',()=>{
  const secret=Buffer.from('12345678901234567890');
  assert.equal(totpAt(secret,1),'287082'); // RFC 6238, T=59s, last 6 digits of 94287082
  assert.deepEqual(base32Decode(base32Encode(secret)),secret);
  const t=Date.parse('2026-12-07T17:00:00Z'), code=totp(secret,t);
  const step=verifyTotp(secret,code,t);
  assert.ok(step>0);
  assert.equal(verifyTotp(secret,code,t,step),-1,'same code can’t be used twice');
  assert.equal(verifyTotp(secret,'12345',t),-1);
});

test('locks an account after five wrong passwords, and staff can unlock it',async t=>{
  const env=await start(t);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  for(let i=0;i<5;i++) assert.equal((await c.login('agent-a@example.com','wrong password '+i)).status,401);
  const locked=await c.login('agent-a@example.com',PW_A);
  assert.equal(locked.status,401,'right password is refused while locked');
  assert.match(locked.data.error,/locked for 15 minutes/);
  env.clock.t+=16*60_000;
  assert.equal((await c.login('agent-a@example.com',PW_A)).status,200,'lock expires');
  const audit=env.p.readAudit();
  assert.ok(audit.some(e=>e.action==='login.locked'));
  assert.ok(env.p.verifyAuditChain());
});

test('sessions expire after 30 idle minutes and after 12 hours regardless',async t=>{
  const env=await start(t);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  await c.login('agent-a@example.com',PW_A);
  assert.match(c.cookie,/^summit_portal=/);
  assert.equal((await c.api('/api/packets')).status,200);
  env.clock.t+=29*60_000;
  assert.equal((await c.api('/api/packets')).status,200,'activity keeps it alive');
  env.clock.t+=31*60_000;
  assert.equal((await c.api('/api/packets')).status,401,'idle timeout');

  await c.login('agent-a@example.com',PW_A);
  for(let i=0;i<25;i++){env.clock.t+=29*60_000;await c.api('/api/packets');} // active for 12h05m
  assert.equal((await c.api('/api/packets')).status,401,'absolute timeout');
});

test('cookie is HttpOnly and SameSite=Strict, and Secure under HTTPS',async t=>{
  const env=await start(t);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const r=await env.client().api('/api/login',{method:'POST',body:{email:'agent-a@example.com',password:PW_A}});
  const set=r.res.headers.get('set-cookie');
  assert.match(set,/HttpOnly/);assert.match(set,/SameSite=Strict/);assert.doesNotMatch(set,/Secure/);
  const env2=await start(t,{secureCookies:true,publicOrigin:'https://portal.example.com'});
  await env2.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const r2=await fetch(env2.origin+'/api/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://portal.example.com','X-Summit-Portal':'1'},body:JSON.stringify({email:'agent-a@example.com',password:PW_A})});
  assert.match(r2.headers.get('set-cookie'),/^__Host-summit_portal=.*; Secure/);
});

test('rejects writes without the right origin, header or CSRF token',async t=>{
  const env=await start(t);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  assert.equal((await c.api('/api/login',{method:'POST',body:{email:'agent-a@example.com',password:PW_A},headers:{Origin:'https://evil.example'}})).status,403);
  assert.equal((await c.api('/api/login',{method:'POST',body:{email:'agent-a@example.com',password:PW_A},headers:{'X-Summit-Portal':'0'}})).status,403);
  await c.login('agent-a@example.com',PW_A);
  const snap={version:1,role:'listing',checked:[],property:{address:'1 Test Way'},upgrades:[],comps:[],notes:{}};
  c.setCsrf('');
  assert.equal((await c.api('/api/packets',{method:'POST',body:{snapshot:snap}})).status,403,'missing token');
  c.setCsrf('not-the-token');
  assert.equal((await c.api('/api/packets',{method:'POST',body:{snapshot:snap}})).status,403,'wrong token');
  const up=await c.api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'a.pdf'),headers:{Origin:'https://evil.example'}});
  assert.equal(up.status,403,'cross-site upload refused');
  const status=await new Promise((ok,fail)=>http.get(env.origin+'/api/session',{headers:{Host:'portal.example.com'}},r=>{r.resume();ok(r.statusCode);}).on('error',fail));
  assert.equal(status,421,'only the loopback host');
});

test('new accounts must change the temporary password; staff must set up two-step sign-in',async t=>{
  const env=await start(t);
  const {tempPassword}=await env.p.createUser({email:'agent-a@example.com',name:'Agent A',role:'agent'});
  assert.equal(tempPassword.length,16);
  assert.ok(!readFileSync(join(env.dir,'accounts.json'),'utf8').includes(tempPassword));
  const c=env.client();
  await c.login('agent-a@example.com',tempPassword);
  const blocked=await c.api('/api/packets');
  assert.equal(blocked.status,403);assert.equal(blocked.data.stage,'password');
  assert.equal((await c.api('/api/password',{method:'POST',body:{current:tempPassword,next:'short'}})).status,400);
  assert.equal((await c.api('/api/password',{method:'POST',body:{current:tempPassword,next:PW_A}})).status,200);
  const s=await c.api('/api/session');c.setCsrf(s.data.csrf);
  assert.equal((await c.api('/api/packets')).status,200);

  await env.p.createUser({email:'staff@example.com',name:'Test Staff',role:'staff',password:PW_S,mustChange:false});
  const sc=env.client();
  await sc.login('staff@example.com',PW_S);
  assert.equal((await sc.api('/api/staff/uploads')).status,403,'staff without two-step sign-in can’t see uploads');
});

test('two-step sign-in is required at login once enabled',async t=>{
  const env=await start(t);
  const {secret}=await staffClient(env);
  const c=env.client();
  const first=await c.login('staff@example.com',PW_S);
  assert.equal(first.status,401);assert.equal(first.data.needCode,true);
  env.clock.t+=60_000;
  assert.equal((await c.login('staff@example.com',PW_S,'000000')).status,401);
  assert.equal((await c.login('staff@example.com',PW_S,totp(base32Decode(secret),env.clock.t))).status,200);
  assert.equal((await c.api('/api/staff/uploads')).status,200);
});

test('upload accepts real PDF/PNG/HEIC and rejects wrong types, disguised files, oversize and missing consent',async t=>{
  const env=await start(t,{maxUploadBytes:1024,uploadsPerHour:50});
  const c=env.client();
  const send=(fields,file,name)=>c.api('/api/uploads',{method:'POST',form:uploadForm(fields,file,name)});
  const ok=await send(goodFields,PDF,'statement.pdf');
  assert.equal(ok.status,200);assert.match(ok.data.reference,/^[A-F0-9]{8}$/);
  assert.equal((await send(goodFields,PNG,'photo.png')).status,200);
  assert.equal((await send(goodFields,HEIC,'IMG_0001.HEIC')).status,200);
  assert.equal((await send(goodFields,Buffer.from('MZ\x90\x00 this is an exe pretending'),'statement.pdf')).status,415,'disguised by extension');
  assert.equal((await send(goodFields,PDF,'statement.exe')).status,415,'real PDF with the wrong name');
  assert.equal((await send(goodFields,PNG,'photo.pdf')).status,415,'content and name disagree');
  assert.equal((await send(goodFields,Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),'x.svg')).status,415);
  assert.equal((await send(goodFields,Buffer.concat([PDF,Buffer.alloc(2048)]),'big.pdf')).status,413);
  assert.equal((await send({...goodFields,consent:''},PDF,'a.pdf')).status,400);
  assert.equal((await send({...goodFields,email:'',phone:''},PDF,'a.pdf')).status,400);
  assert.equal((await send({...goodFields,loanRef:'<script>'},PDF,'a.pdf')).status,400);
  assert.equal(env.p.listUploads().length,3);
  assert.equal(detectType(Buffer.from([0xff,0xd8,0xff,0xe0,0,0,0,0,0,0,0,0])),'jpg');
  assert.equal(typeForName('scan.JPEG'),'jpg');
});

test('upload rate limit per connection',async t=>{
  const env=await start(t);
  const c=env.client();
  for(let i=0;i<10;i++) assert.equal((await c.api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'a.pdf')})).status,200);
  assert.equal((await c.api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'a.pdf')})).status,429);
});

test('files and contact details are encrypted at rest; tampering is detected',async t=>{
  const env=await start(t);
  await env.client().api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'statement.pdf')});
  const [meta]=env.p.listUploads();
  const blobPath=join(env.dir,'uploads',meta.id+'.bin');
  const raw=readFileSync(blobPath);
  assert.ok(!raw.includes(Buffer.from('%PDF')),'file bytes are not readable on disk');
  const metaText=readFileSync(join(env.dir,'uploads',meta.id+'.json'),'utf8');
  for(const s of ['Pat Example','pat@example.com','555-0100','statement.pdf','TEST-001']) assert.ok(!metaText.includes(s),s+' is encrypted');
  assert.deepEqual(env.p.readUpload(meta.id).data,PDF,'round trip');
  const bad=Buffer.from(raw);bad[bad.length-1]^=1;writeFileSync(blobPath,bad);
  assert.throws(()=>env.p.readUpload(meta.id),'flipped bit is caught by GCM');
  // A blob moved under another record's id fails too (the id is bound as AAD).
  const ring=keyring(Buffer.from(KEY,'base64'));
  const sealed=seal(ring,Buffer.from('x'),'upload:a');
  assert.equal(open(ring,sealed,'upload:a').toString(),'x');
  assert.throws(()=>open(ring,sealed,'upload:b'));
  assert.throws(()=>open(keyring(randomBytes(32)),sealed,'upload:a'),/key/);
  // Old files stay readable after rotation when the previous key is loaded.
  const rotated=keyring(randomBytes(32),[Buffer.from(KEY,'base64')]);
  assert.equal(open(rotated,sealed,'upload:a').toString(),'x');
});

test('staff can list, download (logged) and delete uploads; agents and the public cannot',async t=>{
  const env=await start(t);
  const {c:staff}=await staffClient(env);
  await env.client().api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'statement.pdf')});
  const list=await staff.api('/api/staff/uploads');
  assert.equal(list.status,200);
  const u=list.data.uploads[0];
  assert.equal(u.name,'Pat Example');assert.equal(u.fileName,'statement.pdf');
  const dl=await staff.req('/api/staff/uploads/'+u.id+'/download');
  assert.equal(dl.status,200);
  assert.match(dl.headers.get('content-disposition'),/^attachment/);
  assert.equal(dl.headers.get('content-type'),'application/pdf');
  assert.deepEqual(Buffer.from(await dl.arrayBuffer()),PDF);
  assert.equal((await env.client().api('/api/staff/uploads/'+u.id+'/download')).status,401,'public');
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const agent=env.client();await agent.login('agent-a@example.com',PW_A);
  assert.equal((await agent.api('/api/staff/uploads')).status,404,'agent');
  assert.equal((await staff.api('/api/staff/uploads/'+u.id+'/delete',{method:'POST',body:{}})).status,200);
  assert.equal(readdirSync(join(env.dir,'uploads')).length,0);
  const actions=env.p.readAudit().map(e=>e.action);
  for(const a of ['upload.receive','upload.list','upload.download','upload.delete']) assert.ok(actions.includes(a),a+' is logged');
  const dlEntry=env.p.readAudit().find(e=>e.action==='upload.download');
  assert.equal(dlEntry.actor,'staff@example.com');assert.equal(dlEntry.target,u.id);assert.ok(dlEntry.at);
  // Editing a log line breaks the hash chain.
  const logPath=join(env.dir,'audit.log');
  writeFileSync(logPath,readFileSync(logPath,'utf8').replace('upload.download','upload.view'));
  assert.equal(env.p.verifyAuditChain(),false);
});

test('agent A cannot read, change or delete agent B’s packets',async t=>{
  const env=await start(t);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  await env.p.createUser({email:'agent-b@example.com',name:'Agent B',password:PW_B,mustChange:false});
  const a=env.client(), b=env.client();
  await a.login('agent-a@example.com',PW_A);await b.login('agent-b@example.com',PW_B);
  const snap={version:1,role:'buyer',checked:[true],property:{address:'123 Example St',beds:'3'},upgrades:[],comps:[],notes:{access:'Lockbox'}};
  const saved=await b.api('/api/packets',{method:'POST',body:{snapshot:snap}});
  assert.equal(saved.status,200);
  const id=saved.data.packet.id;
  assert.equal(saved.data.packet.title,'123 Example St');
  assert.equal((await b.api('/api/packets/'+id)).data.packet.snapshot.property.beds,'3');
  assert.deepEqual((await a.api('/api/packets')).data.packets,[],'A sees none of B’s packets');
  assert.equal((await a.api('/api/packets/'+id)).status,404);
  assert.equal((await a.api('/api/packets',{method:'POST',body:{id,snapshot:snap}})).status,404,'A can’t overwrite by id');
  assert.equal((await a.api('/api/packets/'+id+'?action=delete',{method:'POST',body:{}})).status,404);
  assert.equal((await b.api('/api/packets')).data.packets.length,1);
  assert.equal((await b.api('/api/packets',{method:'POST',body:{snapshot:{version:9}}})).status,400,'snapshots are validated');
  const files=readdirSync(join(env.dir,'packets'));
  assert.equal(files.length,1);
  assert.ok(!readFileSync(join(env.dir,'packets',files[0])).includes(Buffer.from('Example St')),'packets are encrypted');
  // Swapping B's file in as A's fails decryption instead of leaking.
  const aId=JSON.parse(readFileSync(join(env.dir,'accounts.json'),'utf8')).users.find(u=>u.email==='agent-a@example.com').id;
  writeFileSync(join(env.dir,'packets',aId+'.bin'),readFileSync(join(env.dir,'packets',files[0])));
  assert.equal((await a.api('/api/packets')).status,500);
});

test('purge lists then deletes uploads past the retention period',async t=>{
  const env=await start(t,{retentionDays:30});
  const c=env.client();
  await c.api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'old.pdf')});
  env.clock.t+=20*86_400_000;
  await c.api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PNG,'new.png')});
  env.clock.t+=11*86_400_000; // first is 31 days old, second 11
  const dry=env.p.purge({dryRun:true});
  assert.equal(dry.due.length,1);
  assert.equal(env.p.listUploads().length,2,'dry run deletes nothing');
  const run=env.p.purge({dryRun:false,actor:'test'});
  assert.equal(run.due.length,1);
  assert.equal(env.p.listUploads().length,1);
  assert.equal(env.p.listUploads()[0].type,'png');
  assert.ok(!existsSync(join(env.dir,'uploads',dry.due[0].id+'.bin')));
  assert.ok(env.p.readAudit().some(e=>e.action==='upload.purge'&&e.actor==='test'));
});

test('staff manage accounts: reset password, disable; agents cannot self sign up',async t=>{
  const env=await start(t);
  const {c:staff}=await staffClient(env);
  const made=await staff.api('/api/staff/accounts',{method:'POST',body:{name:'New Agent',email:'new@example.com',role:'agent'}});
  assert.equal(made.status,200);
  const temp=made.data.tempPassword, id=made.data.user.id;
  const agent=env.client();
  assert.equal((await agent.login('new@example.com',temp)).status,200);
  const reset=await staff.api('/api/staff/accounts/'+id+'/reset-password',{method:'POST',body:{}});
  assert.equal(reset.status,200);
  assert.equal((await agent.api('/api/session')).data.signedIn,false,'reset signs the agent out');
  assert.equal((await agent.login('new@example.com',temp)).status,401,'old temp no longer works');
  assert.equal((await staff.api('/api/staff/accounts/'+id+'/disable',{method:'POST',body:{}})).status,200);
  assert.equal((await agent.login('new@example.com',reset.data.tempPassword)).status,401,'disabled');
  assert.equal((await env.client().api('/api/staff/accounts',{method:'POST',body:{name:'x',email:'x@example.com'}})).status,401,'no public sign-up');
});

test('serves noindex pages with a strict CSP and keeps the appraisal page behind agent sign-in',async t=>{
  const env=await start(t);
  const home=await fetch(env.origin+'/');
  assert.equal(home.status,200);
  assert.equal(home.headers.get('x-robots-tag'),'noindex, nofollow');
  assert.match(home.headers.get('content-security-policy'),/default-src 'none'.*frame-ancestors 'none'/);
  assert.equal((await fetch(env.origin+'/agent/appraisal-prep/',{redirect:'manual'})).status,303);
  assert.equal((await fetch(env.origin+'/../server.mjs')).status,404,'paths outside dist are not served');
  assert.equal((await fetch(env.origin+'/%2e%2e/portal/server.mjs')).status,404);
  assert.equal((await fetch(env.origin+'/style.css')).status,200);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const a=env.client();await a.login('agent-a@example.com',PW_A);
  const page=await a.req('/agent/appraisal-prep/');
  const html=await page.text();
  assert.match(html,/ap-account\.mjs/);
  assert.match(html,/connect-src 'self'/);
});

test('multipart parser handles fields and one file',()=>{
  const b='----x';
  const buf=Buffer.concat([Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="name"\r\n\r\nPat\r\n--${b}\r\nContent-Disposition: form-data; name="file"; filename="a.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),PDF,Buffer.from(`\r\n--${b}--\r\n`)]);
  const {fields,files}=parseMultipart(buf,'multipart/form-data; boundary='+b);
  assert.equal(fields.name,'Pat');assert.deepEqual(files[0].data,PDF);assert.equal(files[0].filename,'a.pdf');
});
