import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import http from 'node:http';
import {createPortal,parseMultipart,parseTrustProxy,clientIp} from '../server.mjs';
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
      async refresh(){const s=await api('/api/session');csrf=s.data.csrf||'';return s;},
      setCsrf(v){csrf=v;},setCookie(v){cookie=v;},get cookie(){return cookie;},get csrf(){return csrf;}};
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
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code,current:PW_S}})).status,200);
  await c.refresh(); // the session id and CSRF token change after two-step setup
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

test('wrong passwords slow an account down (1, 2, 4 … 60 s) instead of locking out the real user',async t=>{
  const env=await start(t,{loginsPerWindow:1000});
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  for(let i=0;i<3;i++) assert.equal((await c.login('agent-a@example.com','wrong password '+i)).status,401,'three free tries');
  const slowed=await c.login('agent-a@example.com',PW_A);
  assert.equal(slowed.status,429,'even the right password waits out the delay');
  assert.equal(slowed.data.retryAfter,1);assert.equal(slowed.res.headers.get('retry-after'),'1');
  env.clock.t+=1000;
  assert.equal((await c.login('agent-a@example.com','wrong password 3')).status,401);
  assert.equal((await c.login('agent-a@example.com',PW_A)).data.retryAfter,2,'delay doubles');
  // Keep failing: the delay caps at 60 seconds, and the account never hard-locks below the high threshold.
  for(let i=0;i<10;i++){env.clock.t+=60_000;assert.equal((await c.login('agent-a@example.com','wrong '+i)).status,401);}
  assert.equal((await c.login('agent-a@example.com',PW_A)).data.retryAfter,60,'capped at 60 s');
  env.clock.t+=60_000;
  assert.equal((await c.login('agent-a@example.com',PW_A)).status,200,'the real user gets in after waiting');
  assert.equal((await env.client().login('agent-a@example.com','wrong again')).status,401,'success resets the count');
  assert.ok(!env.p.readAudit().some(e=>e.action==='login.locked'));
  assert.ok(env.p.verifyAuditChain());
});

test('unknown emails get the same throttle replies as real accounts',async t=>{
  const env=await start(t,{loginsPerWindow:1000});
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const run=async email=>{
    const c=env.client(), out=[];
    for(let i=0;i<5;i++){const r=await c.login(email,'wrong password '+i);out.push([r.status,r.data.error,r.data.retryAfter??null]);}
    return out;
  };
  const known=await run('agent-a@example.com'), unknown=await run('nobody@example.com');
  assert.deepEqual(unknown,known);
  assert.deepEqual(known.map(x=>x[0]),[401,401,401,429,429]);
});

test('after many wrong tries the account pauses for an hour, staff are told in the audit log, and staff can unlock it',async t=>{
  const env=await start(t,{loginsPerWindow:1000,hardLockAfter:8});
  const {c:staff}=await staffClient(env);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  for(let i=0;i<8;i++){env.clock.t+=60_000;assert.equal((await c.login('agent-a@example.com','wrong password '+i)).status,401);}
  env.clock.t+=5*60_000;
  const paused=await c.login('agent-a@example.com',PW_A);
  assert.equal(paused.status,429);assert.match(paused.data.error,/paused/);
  const entry=env.p.readAudit().find(e=>e.action==='login.locked');
  assert.ok(entry,'staff notice in the audit log');assert.match(entry.detail,/Staff:/);assert.ok(entry.target);
  const acct=(await staff.api('/api/staff/accounts')).data.accounts.find(a=>a.email==='agent-a@example.com');
  assert.equal(acct.locked,true,'shown as locked on the staff page');
  assert.equal((await staff.api('/api/staff/accounts/'+acct.id+'/unlock',{method:'POST',body:{}})).status,200);
  assert.equal((await c.login('agent-a@example.com',PW_A)).status,200,'unlock clears the pause and the delay');
  // Without staff, the pause ends by itself after an hour.
  for(let i=0;i<8;i++){env.clock.t+=60_000;await c.login('agent-a@example.com','wrong password '+i);}
  env.clock.t+=59*60_000;
  assert.equal((await c.login('agent-a@example.com',PW_A)).status,429);
  env.clock.t+=2*60_000;
  assert.equal((await c.login('agent-a@example.com',PW_A)).status,200);
});

test('sign-in attempts are also limited per client IP',async t=>{
  const env=await start(t);
  const c=env.client();
  for(let i=0;i<20;i++) await c.login('user'+i+'@example.com','wrong password');
  const r=await c.login('another@example.com','wrong password');
  assert.equal(r.status,429);assert.match(r.data.error,/this connection/);
});

test('forwarding headers are ignored unless PORTAL_TRUST_PROXY is set',async t=>{
  const env=await start(t,{uploadsPerHour:2});
  const c=env.client();
  const up=headers=>c.api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'a.pdf'),headers});
  assert.equal((await up({'X-Forwarded-For':'203.0.113.1'})).status,200);
  assert.equal((await up({'CF-Connecting-IP':'203.0.113.2'})).status,200);
  assert.equal((await up({'X-Forwarded-For':'203.0.113.3','CF-Connecting-IP':'203.0.113.3'})).status,429,'spoofed headers don’t buy a fresh limit');
});

test('behind one trusted proxy, each visitor gets their own limit from the right-most untrusted X-Forwarded-For entry',async t=>{
  const env=await start(t,{uploadsPerHour:2,trustProxy:'1'});
  const c=env.client();
  const up=xff=>c.api('/api/uploads',{method:'POST',form:uploadForm(goodFields,PDF,'a.pdf'),headers:{'X-Forwarded-For':xff}});
  assert.equal((await up('203.0.113.10')).status,200);
  assert.equal((await up('203.0.113.10')).status,200);
  assert.equal((await up('203.0.113.10')).status,429,'visitor A is limited');
  assert.equal((await up('203.0.113.20')).status,200,'visitor B behind the same proxy is not');
  assert.equal((await up('198.51.100.9, 203.0.113.10')).status,429,'a forged left-most entry is ignored');
  const ips=env.p.readAudit().filter(e=>e.action==='upload.receive').map(e=>e.ip);
  assert.ok(ips.includes('203.0.113.20'),'the audit log records the visitor’s IP');
});

test('client IP rules for off, hop counts and Cloudflare',()=>{
  const req=(headers,remote='127.0.0.1')=>({headers,socket:{remoteAddress:remote}});
  assert.equal(parseTrustProxy(''),null);assert.equal(parseTrustProxy('off'),null);
  assert.equal(parseTrustProxy('2'),2);assert.equal(parseTrustProxy('Cloudflare'),'cloudflare');
  assert.throws(()=>parseTrustProxy('yes'),/PORTAL_TRUST_PROXY/);
  assert.throws(()=>createPortal({encKey:KEY,dataDir:join(tmpdir(),'summit-portal-not-created'),trustProxy:'all'}),/PORTAL_TRUST_PROXY/);
  const xff={'x-forwarded-for':'198.51.100.1, 203.0.113.5, 10.0.0.2','cf-connecting-ip':'198.51.100.7'};
  assert.equal(clientIp(req(xff),null),'127.0.0.1','off: socket only');
  assert.equal(clientIp(req(xff),1),'10.0.0.2');
  assert.equal(clientIp(req(xff),2),'203.0.113.5','two hops: skip our second proxy too');
  assert.equal(clientIp(req({'x-forwarded-for':'203.0.113.5'}),3),'203.0.113.5','too few entries: the left-most');
  assert.equal(clientIp(req({'x-forwarded-for':'not-an-ip'}),1),'127.0.0.1','garbage falls back to the socket');
  assert.equal(clientIp(req({'x-forwarded-for':'203.0.113.5:4433'}),1),'203.0.113.5');
  assert.equal(clientIp(req({'x-forwarded-for':'[2001:db8::1]:443'}),1),'2001:db8::1');
  assert.equal(clientIp(req(xff),'cloudflare'),'198.51.100.7');
  assert.equal(clientIp(req({}),'cloudflare'),'127.0.0.1','no CF header: socket');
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

async function agentWithMfa(env){
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  assert.equal((await c.login('agent-a@example.com',PW_A)).status,200);
  const setup=await c.api('/api/totp/setup',{method:'POST',body:{}});
  const secret=base32Decode(setup.data.secret);
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code:totp(secret,env.clock.t)}})).status,400,'turning it on needs the password');
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code:totp(secret,env.clock.t),current:PW_A}})).status,200);
  await c.refresh();
  return {c,secret};
}

test('a stolen session can’t replace two-step sign-in without the password and a current code',async t=>{
  const env=await start(t);
  const {c,secret}=await agentWithMfa(env);
  env.clock.t+=60_000;
  const setup=await c.api('/api/totp/setup',{method:'POST',body:{}});
  const next=base32Decode(setup.data.secret);
  const newCode=()=>totp(next,env.clock.t), oldCode=()=>totp(secret,env.clock.t);
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code:newCode()}})).status,400,'no password');
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code:newCode(),current:'wrong password here'}})).status,400,'wrong password');
  const noCode=await c.api('/api/totp/confirm',{method:'POST',body:{code:newCode(),current:PW_A}});
  assert.equal(noCode.status,400);assert.equal(noCode.data.needCode,true,'old code required');
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code:newCode(),current:PW_A,currentCode:'000000'}})).status,400,'wrong old code');
  const oldCookie=c.cookie, oldCsrf=c.csrf;
  const ok=await c.api('/api/totp/confirm',{method:'POST',body:{code:newCode(),current:PW_A,currentCode:oldCode()}});
  assert.equal(ok.status,200);
  assert.notEqual(c.cookie,oldCookie,'session id rotated');
  const stale=env.client();stale.setCookie(oldCookie);
  assert.equal((await stale.api('/api/session')).data.signedIn,false,'old session id no longer works');
  assert.notEqual((await c.refresh()).data.csrf,oldCsrf,'CSRF token rotated');
  assert.ok(env.p.readAudit().some(e=>e.action==='mfa.change'));
  // The new authenticator is the one that works at sign-in now.
  env.clock.t+=60_000;
  const d=env.client();
  assert.equal((await d.login('agent-a@example.com',PW_A,totp(secret,env.clock.t))).status,401,'old phone no longer works');
  env.clock.t+=60_000;
  assert.equal((await d.login('agent-a@example.com',PW_A,totp(next,env.clock.t))).status,200);
});

test('turning two-step sign-in off needs the password and a current code; staff can’t turn it off',async t=>{
  const env=await start(t);
  const {c,secret}=await agentWithMfa(env);
  const other=env.client();
  env.clock.t+=60_000;
  assert.equal((await other.login('agent-a@example.com',PW_A,totp(secret,env.clock.t))).status,200);
  assert.equal((await c.api('/api/totp/disable',{method:'POST',body:{current:PW_A}})).status,400,'no code');
  assert.equal((await c.api('/api/totp/disable',{method:'POST',body:{currentCode:totp(secret,env.clock.t)}})).status,400,'no password');
  env.clock.t+=60_000;
  const oldCookie=c.cookie;
  assert.equal((await c.api('/api/totp/disable',{method:'POST',body:{current:PW_A,currentCode:totp(secret,env.clock.t)}})).status,200);
  assert.notEqual(c.cookie,oldCookie,'session id rotated');
  const s=await c.refresh();
  assert.equal(s.data.user.mfa,false);
  assert.equal((await other.api('/api/session')).data.signedIn,false,'other sessions are signed out');
  assert.ok(env.p.readAudit().some(e=>e.action==='mfa.disable'));
  const {c:staff,secret:staffSecret}=await staffClient(env);
  env.clock.t+=60_000;
  assert.equal((await staff.api('/api/totp/disable',{method:'POST',body:{current:PW_S,currentCode:totp(base32Decode(staffSecret),env.clock.t)}})).status,403);
});

test('changing the password needs a current code when two-step is on, and rotates the session',async t=>{
  const env=await start(t);
  const {c,secret}=await agentWithMfa(env);
  const next='violet fixture passphrase 0004';
  env.clock.t+=60_000;
  const noCode=await c.api('/api/password',{method:'POST',body:{current:PW_A,next}});
  assert.equal(noCode.status,400);assert.equal(noCode.data.needCode,true);
  assert.equal((await c.api('/api/password',{method:'POST',body:{current:'wrong password here',next,currentCode:totp(secret,env.clock.t)}})).status,400);
  const oldCookie=c.cookie;
  assert.equal((await c.api('/api/password',{method:'POST',body:{current:PW_A,next,currentCode:totp(secret,env.clock.t)}})).status,200);
  assert.notEqual(c.cookie,oldCookie);
  const stale=env.client();stale.setCookie(oldCookie);
  assert.equal((await stale.api('/api/session')).data.signedIn,false);
  assert.equal((await c.refresh()).data.signedIn,true);
});

test('five wrong re-entries of the password sign the session out',async t=>{
  const env=await start(t);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  await c.login('agent-a@example.com',PW_A);
  for(let i=0;i<4;i++) assert.equal((await c.api('/api/password',{method:'POST',body:{current:'guess number '+i,next:'violet fixture passphrase 0004'}})).status,400);
  assert.equal((await c.api('/api/password',{method:'POST',body:{current:'guess number 5',next:'violet fixture passphrase 0004'}})).status,401);
  assert.equal((await c.api('/api/session')).data.signedIn,false);
  assert.ok(env.p.readAudit().some(e=>e.action==='reauth.signout'));
});

test('signing in issues a new session id and ends the one the browser already had',async t=>{
  const env=await start(t);
  await env.p.createUser({email:'agent-a@example.com',name:'Agent A',password:PW_A,mustChange:false});
  const c=env.client();
  await c.login('agent-a@example.com',PW_A);
  const first=c.cookie;
  await c.login('agent-a@example.com',PW_A);
  assert.notEqual(c.cookie,first);
  const stale=env.client();stale.setCookie(first);
  assert.equal((await stale.api('/api/session')).data.signedIn,false);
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
