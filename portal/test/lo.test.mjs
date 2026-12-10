// Loan officer area: roles, profile drafts and approval, content library and import, caption checks,
// export archive, and the switched-off integrations. Synthetic people and example.com addresses only;
// team pages are temporary copies of dist/, so the real site is never written.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomBytes,createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createPortal} from '../server.mjs';
import {totp,base32Decode} from '../lib/security.mjs';
import {encodePng,decodePng,encodeJpeg,jpegSegments,jpegSize,stripJpegMetadata,isJpeg,HEADSHOT} from '../lib/image.mjs';
import {checkCompliance,personalizeCaption,cleanProfileEdit,contactLine,COMPANY} from '../public/lo-rules.mjs';
import {importStatus,runImport,normalize,allowedThumb} from '../lib/social-import.mjs';
import {aiStatus,rewriteCaption,AI_MODEL} from '../lib/ai-caption.mjs';
import {highLevelStatus,sendToHighLevel} from '../lib/highlevel-social.mjs';

const ROOT=fileURLToPath(new URL('../..',import.meta.url));
const KEY=randomBytes(32).toString('base64');
const PW_ADMIN='violet fixture passphrase 0011', PW_LO='teal fixture passphrase 0012', PW_AGENT='gray fixture passphrase 0013';
const SLUG='brandt-bennett'; // any licensed team page with a booking path
const sha=b=>createHash('sha256').update(b).digest('hex');

function image(width,height,seed=1){
  const rgba=Buffer.alloc(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;rgba[i]=(x*seed)&255;rgba[i+1]=(y*3)&255;rgba[i+2]=(x+y)&255;rgba[i+3]=255;}
  return {width,height,rgba};
}
const png=(w,h,seed)=>encodePng(image(w,h,seed));
// A JPEG carrying an EXIF/GPS-style APP1 segment and a comment, as a camera would write.
function jpegWithMetadata(){
  const j=encodeJpeg(image(32,24));
  const seg=(marker,data)=>Buffer.concat([Buffer.from([0xff,marker,(data.length+2)>>8,(data.length+2)&255]),data]);
  const app1=seg(0xe1,Buffer.from('Exif\0\0GPS 40.9 -111.9')), com=seg(0xfe,Buffer.from('camera'));
  return Buffer.concat([j.subarray(0,2),app1,com,j.subarray(2)]);
}

async function start(t,opts={}){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'summit-lo-'));
  const dist=path.join(dir,'dist'), content=path.join(dir,'content');
  fs.cpSync(path.join(ROOT,'dist/team_member'),path.join(dist,'team_member'),{recursive:true});
  fs.cpSync(path.join(ROOT,'dist/about-us/team'),path.join(dist,'about-us/team'),{recursive:true});
  fs.cpSync(path.join(ROOT,'content/team'),content,{recursive:true});
  const clock={t:Date.parse('2026-12-08T17:00:00Z')};
  const server=createPortal({encKey:KEY,dataDir:path.join(dir,'var'),distDir:dist,contentDir:content,env:{},
    now:()=>new Date(clock.t),scryptN:1<<14,...opts});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  t.after(async()=>{await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
  const client=()=>{
    let cookie='',csrf='';
    const req=async(p,{method='GET',body,form,raw,type,headers={}}={})=>{
      const h={...(cookie?{Cookie:cookie}:{}),...(method!=='GET'?{Origin:origin,'X-Summit-Portal':'1'}:{}),...(csrf?{'X-CSRF-Token':csrf}:{}),...headers};
      if(body!==undefined)h['Content-Type']='application/json';
      if(raw)h['Content-Type']=type;
      const r=await fetch(origin+p,{method,headers:h,body:raw??form??(body===undefined?undefined:JSON.stringify(body)),redirect:'manual'});
      const set=r.headers.get('set-cookie');
      if(set){const v=set.split(';')[0];cookie=v.endsWith('=')?'':v;}
      return r;
    };
    const api=async(p,o)=>{const r=await req(p,o);const ct=r.headers.get('content-type')||'';
      return {status:r.status,data:ct.includes('json')?await r.json():null,bytes:ct.includes('json')?null:Buffer.from(await r.arrayBuffer()),type:ct};};
    return {req,api,
      async login(email,password){const r=await api('/api/login',{method:'POST',body:{email,password}});if(r.status===200){const s=await api('/api/session');csrf=s.data.csrf||'';}return r;},
      async refresh(){const s=await api('/api/session');csrf=s.data.csrf||'';return s;}};
  };
  return {dir,dist,content,clock,origin,p:server.portal,client,server};
}
// Signs in and completes two-step setup (required for lo and admin).
async function signedIn(env,{email,name,role,password,teamSlug}){
  await env.p.createUser({email,name,role,password,mustChange:false,teamSlug});
  const c=env.client();
  assert.equal((await c.login(email,password)).status,200);
  const s=await c.api('/api/session');
  assert.equal(s.data.stage,'mfa',role+' must set up two-step sign-in');
  const setup=await c.api('/api/totp/setup',{method:'POST',body:{}});
  const code=totp(base32Decode(setup.data.secret),env.clock.t);
  assert.equal((await c.api('/api/totp/confirm',{method:'POST',body:{code,current:password}})).status,200);
  await c.refresh();
  return c;
}
const admin=env=>signedIn(env,{email:'admin@example.com',name:'Test Admin',role:'admin',password:PW_ADMIN});
const lo=env=>signedIn(env,{email:'lo@example.com',name:'Test Officer',role:'lo',password:PW_LO,teamSlug:SLUG});
const readJson=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const profileFile=(env,slug=SLUG)=>path.join(env.content,slug+'.json');
const pageFile=(env,slug=SLUG)=>path.join(env.dist,'team_member',slug,'index.html');

// ---------------- Image helpers ----------------
test('PNG decode round-trips and JPEG re-encode carries no metadata segments',()=>{
  const img=image(353,401,3), p=encodePng(img), back=decodePng(p);
  assert.equal(back.width,353);assert.equal(back.height,401);
  assert.ok(back.rgba.equals(img.rgba));
  const j=encodeJpeg(back);
  assert.ok(isJpeg(j));
  assert.deepEqual(jpegSegments(j).map(s=>s.name),['APP0','DQT','SOF0','DHT','SOS']);
  assert.deepEqual(jpegSize(j),{width:353,height:401});
});
test('stripJpegMetadata removes EXIF and comment segments and keeps the picture',()=>{
  const dirty=jpegWithMetadata();
  assert.ok(jpegSegments(dirty).some(s=>s.name==='APP1'));
  const clean=stripJpegMetadata(dirty);
  const names=jpegSegments(clean).map(s=>s.name);
  assert.ok(!names.includes('APP1')&&!names.includes('COM'));
  assert.ok(!clean.includes(Buffer.from('GPS')));
  assert.deepEqual(jpegSize(clean),{width:32,height:24});
});
test('decodePng rejects damaged and oversized images',()=>{
  const p=png(8,8);
  const bad=Buffer.from(p);bad[bad.length-20]^=0xff;
  assert.throws(()=>decodePng(bad));
  assert.throws(()=>decodePng(Buffer.from('not a png')));
  const big=Buffer.from(png(4,4));big.writeUInt32BE(5000,16); // IHDR width
  assert.throws(()=>decodePng(big));
});

// ---------------- Compliance rules ----------------
const alan={slug:'alan-example',name:'Pat Example',title:'Loan Officer',nmls:'100001',licensed:true,bookingAllowed:true,phone:'801-555-0100'};
const james={slug:'james-blood',name:'Sam Assistant',title:'Loan Officer Assistant',nmls:null,licensed:false,bookingAllowed:false};
const ok=base=>personalizeCaption(base,alan);
const ids=r=>r.findings.map(f=>f.id);

test('a personalised caption passes with name, NMLS, company NMLS and Equal Housing',()=>{
  const c=ok('Thinking about buying this spring? Here is how the process works.');
  const r=checkCompliance(c,alan);
  assert.equal(r.ok,true,JSON.stringify(r.hard));
  assert.match(c,/NMLS #100001/);assert.match(c,/NMLS #1790749/);assert.match(c,/Equal Housing Opportunity/);
  assert.match(c,/Set a time with Pat/);
});
test('Reg Z trigger terms and unbackable claims are hard fails',()=>{
  const cases={
    'down-payment':['Buy with just 3.5% down!','Down payment as low as $5,000'],
    'payment-amount':['Own for $1,850/month','Monthly payments of $1,200'],
    'term':['360 payments and done','Lock a 30-year fixed today','Pay it off in 15 years'],
    'finance-charge':['Total interest of $90,000 saved'],
    'rate-no-apr':['Rates at 5.99% this week'],
    'guarantee':['Guaranteed approval','We have the lowest rates in Utah','No credit check needed'],
    'other-company':['Brought to you by The Mortgage Expert'],
  };
  for(const [id,samples] of Object.entries(cases)) for(const s of samples){
    const r=checkCompliance(ok(s),alan);
    assert.equal(r.ok,false,s);
    assert.ok(ids(r).includes(id),`${s} -> ${ids(r)}`);
  }
});
test('missing NMLS numbers are hard fails; soft warnings do not block',()=>{
  assert.ok(ids(checkCompliance('Hello',alan)).includes('company-nmls'));
  assert.ok(ids(checkCompliance('Hello NMLS #1790749',alan)).includes('personal-nmls'));
  for(const s of ['Get pre-approved before you shop','Free home buying class','VA loans with zero down','Act now','5.75% rate, 5.91% APR']){
    const r=checkCompliance(ok(s),alan);
    assert.equal(r.ok,true,s+' '+JSON.stringify(r.hard));
    assert.ok(r.soft.length>=1,s);
  }
});
test('James-style contact-only profile: contact link, no booking, no personal NMLS required',()=>{
  const c=personalizeCaption('Questions about the process?',james);
  assert.match(contactLine(james),/#ask$/);
  assert.doesNotMatch(c,/Set a time/);
  const r=checkCompliance(c,james);
  assert.equal(r.ok,true);
  assert.ok(ids(r).includes('unlicensed'));
});
test('profile edits are cleaned: phone normalised, https links only, bio limits',()=>{
  const {value,problems}=cleanProfileEdit({title:'Loan Officer',bio:'One.\n\nTwo.',phone:'(801) 555-0100',
    social:[{label:'LinkedIn',url:'https://www.linkedin.com/in/example'},{label:'Bad',url:'javascript:alert(1)'}],languages:'English, Spanish',counties:['Davis']});
  assert.equal(value.phone,'801-555-0100');
  assert.deepEqual(value.bio,['One.','Two.']);
  assert.deepEqual(value.languages,['English','Spanish']);
  assert.equal(value.social.length,1);
  assert.equal(problems.length,1);
  assert.ok(cleanProfileEdit({title:'',bio:'a\n\nb\n\nc\n\nd\n\ne'}).problems.length>=2);
});

// ---------------- Roles and accounts ----------------
test('admin creates an LO linked to a team page; LO and admin need two-step sign-in; roles are kept apart',async t=>{
  const env=await start(t);
  const a=await admin(env);
  const created=await a.api('/api/admin/los',{method:'POST',body:{name:'New Officer',email:'new@example.com',slug:SLUG}});
  assert.equal(created.status,200);
  assert.equal(created.data.user.role,'lo');
  assert.equal(created.data.user.teamSlug,SLUG);
  assert.ok(created.data.tempPassword.length>=12);
  // One active LO account per page; unknown pages are refused.
  assert.equal((await a.api('/api/admin/los',{method:'POST',body:{name:'Dup',email:'dup@example.com',slug:SLUG}})).status,409);
  assert.equal((await a.api('/api/admin/los',{method:'POST',body:{name:'X',email:'x@example.com',slug:'no-such-person'}})).status,404);
  // The temporary password must be changed first.
  const n=env.client();
  assert.equal((await n.login('new@example.com',created.data.tempPassword)).status,200);
  assert.equal((await n.api('/api/session')).data.stage,'password');
  assert.equal((await n.api('/api/lo/profile')).status,403);
  // Disable, enable, reset.
  const id=created.data.user.id;
  assert.equal((await a.api(`/api/admin/los/${id}/disable`,{method:'POST',body:{}})).status,200);
  assert.equal((await env.client().login('new@example.com',created.data.tempPassword)).status!==200,true);
  assert.equal((await a.api(`/api/admin/los/${id}/enable`,{method:'POST',body:{}})).status,200);
  const reset=await a.api(`/api/admin/los/${id}/reset-password`,{method:'POST',body:{}});
  assert.equal(reset.status,200);assert.ok(reset.data.tempPassword);
  const ov=await a.api('/api/admin/overview');
  assert.equal(ov.data.accounts.length,1);
  assert.ok(ov.data.slugs.some(s=>s.slug==='james-blood'&&s.bookingAllowed===false));
  assert.equal(ov.data.features.ai.on,false);
  assert.equal(ov.data.features.highLevel.on,false);
  assert.ok(Object.values(ov.data.features.import).every(s=>!s.on));

  // Cross-role: LO can't reach admin routes, admin isn't an LO, agents reach neither (wrong role reads as Not found).
  const l=await lo(env);
  assert.equal((await l.api('/api/admin/overview')).status,404);
  assert.equal((await a.api('/api/lo/profile')).status,404);
  await env.p.createUser({email:'agent@example.com',name:'Agent',role:'agent',password:PW_AGENT,mustChange:false});
  const g=env.client();await g.login('agent@example.com',PW_AGENT);
  assert.equal((await g.api('/api/lo/library')).status,404);
  assert.equal((await g.api('/api/admin/exports')).status,404);
  // An LO can't turn two-step sign-in off.
  assert.equal((await l.api('/api/totp/disable',{method:'POST',body:{current:PW_LO}})).status,403);
  // Pages are served.
  for(const p of ['/lo/','/lo-admin/']){const r=await env.client().req(p);assert.equal(r.status,200);}
});

// ---------------- Profile draft -> approval -> page ----------------
test('LO profile change and photo go to a draft; admin sees the diff, approves, and the page is rebuilt',async t=>{
  const env=await start(t);
  const a=await admin(env), l=await lo(env);
  const before=readJson(profileFile(env));
  const pageBefore=fs.readFileSync(pageFile(env),'utf8');
  const me=await l.api('/api/lo/profile');
  assert.equal(me.status,200);
  assert.equal(me.data.locked.nmls,before.nmls);
  assert.deepEqual(me.data.headshot,HEADSHOT);

  // Locked fields sent by an LO are ignored.
  const edit={title:'Senior Loan Officer',bio:'I help families in Davis County.\n\nCall me any time.',phone:'801-555-0142',email:'officer@example.com',
    languages:'English, Spanish',specialties:'VA loans, First-time buyers',counties:['Davis','Weber'],social:[{label:'LinkedIn',url:'https://www.linkedin.com/in/example'}],
    nmls:'999999',name:'Someone Else',licensed:false,bookingAllowed:false};
  assert.equal((await l.api('/api/lo/profile',{method:'POST',body:edit})).status,200);
  // Bio wording Summit can't publish is refused.
  const badBio=await l.api('/api/lo/profile',{method:'POST',body:{...edit,bio:'Guaranteed approval and the lowest rates.'}});
  assert.equal(badBio.status,422);

  // Photo: only an exact-size PNG; stored as a clean JPEG.
  assert.equal((await l.api('/api/lo/profile/photo',{method:'POST',raw:png(300,300),type:'image/png'})).status,422);
  assert.equal((await l.api('/api/lo/profile/photo',{method:'POST',raw:jpegWithMetadata(),type:'image/jpeg'})).status,415);
  const up=await l.api('/api/lo/profile/photo',{method:'POST',raw:png(HEADSHOT.width,HEADSHOT.height,5),type:'image/png'});
  assert.equal(up.status,200,JSON.stringify(up.data));
  const draftPhoto=await l.api('/api/lo/profile/photo-draft');
  assert.equal(draftPhoto.status,200);
  assert.deepEqual(jpegSegments(draftPhoto.bytes).map(s=>s.name),['APP0','DQT','SOF0','DHT','SOS']);
  assert.deepEqual(jpegSize(draftPhoto.bytes),HEADSHOT);

  // Nothing public has changed yet.
  assert.deepEqual(readJson(profileFile(env)),before);
  assert.equal(fs.readFileSync(pageFile(env),'utf8'),pageBefore);

  const ov=await a.api('/api/admin/overview');
  const d=ov.data.drafts.find(x=>x.slug===SLUG);
  assert.equal(d.status,'pending');
  const row=f=>d.rows.find(r=>r.field===f);
  assert.equal(row('title').changed,true);assert.equal(row('title').after,'Senior Loan Officer');
  assert.equal(row('photo').changed,true);
  assert.equal((await a.api(`/api/admin/drafts/${SLUG}/photo`)).status,200);

  const ap=await a.api(`/api/admin/drafts/${SLUG}/approve`,{method:'POST',body:{}});
  assert.equal(ap.status,200,JSON.stringify(ap.data));
  assert.ok(ap.data.changed.includes(SLUG));
  const after=readJson(profileFile(env));
  assert.equal(after.title,'Senior Loan Officer');
  assert.equal(after.nmls,before.nmls,'NMLS unchanged');
  assert.equal(after.name,before.name,'name unchanged');
  assert.equal(after.licensed,before.licensed);
  assert.equal(after.photo,`/images/team/${SLUG}.jpg`);
  assert.equal(after.approvedBy,'admin@example.com');
  assert.ok(fs.existsSync(path.join(env.dist,'images/team',SLUG+'.jpg')));
  const page=fs.readFileSync(pageFile(env),'utf8');
  assert.match(page,/Senior Loan Officer/);
  assert.match(page,/I help families in Davis County\./);
  assert.match(page,new RegExp(`NMLS #${before.nmls}\\. Summit Home Loans LLC, NMLS #1790749\\. Equal Housing Opportunity\\.`));
  assert.match(fs.readFileSync(path.join(env.dist,'about-us/team/index.html'),'utf8'),/Senior Loan Officer/);
  // Draft cleared.
  assert.equal((await a.api('/api/admin/overview')).data.drafts.length,0);
  assert.equal((await a.api(`/api/admin/drafts/${SLUG}/approve`,{method:'POST',body:{}})).status,404);
});

test('admin can send a draft back with a note, and edit the locked fields',async t=>{
  const env=await start(t);
  const a=await admin(env), l=await lo(env);
  await l.api('/api/lo/profile',{method:'POST',body:{title:'Loan Officer',bio:'Short bio.'}});
  assert.equal((await a.api(`/api/admin/drafts/${SLUG}/reject`,{method:'POST',body:{note:'Please add your counties.'}})).status,200);
  const me=await l.api('/api/lo/profile');
  assert.equal(me.data.draft.status,'rejected');
  assert.equal(me.data.draft.note,'Please add your counties.');
  assert.equal((await a.api(`/api/admin/drafts/${SLUG}/approve`,{method:'POST',body:{}})).status,404,'rejected drafts can’t be approved');

  assert.equal((await a.api(`/api/admin/profiles/${SLUG}`,{method:'POST',body:{nmls:'12ab'}})).status,400);
  const r=await a.api(`/api/admin/profiles/${SLUG}`,{method:'POST',body:{nmls:'1234567',bookingAllowed:false}});
  assert.equal(r.status,200);
  const p=readJson(profileFile(env));
  assert.equal(p.nmls,'1234567');assert.equal(p.bookingAllowed,false);
  assert.match(fs.readFileSync(pageFile(env),'utf8'),/NMLS #1234567/);
});

// ---------------- Library, import, export archive ----------------
const fixtures={
  instagram:{data:[
    {id:'17900000000000001',caption:'Spring buying tips\nThree things to do first.',media_type:'IMAGE',media_url:'https://scontent.cdninstagram.com/a.jpg',permalink:'https://www.instagram.com/p/EXAMPLE1/',timestamp:'2026-11-01T15:00:00+0000'},
    {id:'17900000000000002',caption:'Reel: what an appraisal is',media_type:'VIDEO',media_url:'https://video.cdninstagram.com/v.mp4',thumbnail_url:'https://scontent.cdninstagram.com/t.jpg',permalink:'https://www.instagram.com/reel/EXAMPLE2/',timestamp:'2026-11-02T15:00:00+0000'},
  ]},
  facebook:{data:[
    {id:'100_200',message:'Open house checklist',permalink_url:'https://www.facebook.com/100/posts/200',full_picture:'https://scontent.xx.fbcdn.net/p.jpg',created_time:'2026-11-03T15:00:00+0000'},
    {id:'100_201',message:'Draft',is_published:false},
  ]},
  ytChannels:{items:[{contentDetails:{relatedPlaylists:{uploads:'UUexample'}}}]},
  ytItems:{items:[{snippet:{title:'How closing works',description:'A walk through closing day.',thumbnails:{high:{url:'https://i.ytimg.com/vi/abc/hqdefault.jpg'}},resourceId:{videoId:'abc'}},contentDetails:{videoId:'abc',videoPublishedAt:'2026-11-04T15:00:00Z'}}]},
};
function fakeFetch(calls=[]){
  return async(url,opts={})=>{
    calls.push({url:String(url),opts});
    const u=new URL(url);
    const json=d=>new Response(JSON.stringify(d),{status:200,headers:{'content-type':'application/json'}});
    if(u.hostname==='graph.facebook.com') return json(u.pathname.endsWith('/media')?fixtures.instagram:fixtures.facebook);
    if(u.pathname.endsWith('/channels')) return json(fixtures.ytChannels);
    if(u.pathname.endsWith('/playlistItems')) return json(fixtures.ytItems);
    if(u.hostname==='api.anthropic.com') return json({model:AI_MODEL,stop_reason:'end_turn',content:[{type:'text',text:'Rewritten caption text.'}]});
    return new Response(jpegWithMetadata(),{status:200,headers:{'content-type':'image/jpeg'}});
  };
}
const IMPORT_ENV={LO_SOCIAL_IMPORT:'on',IG_USER_ID:'1789',IG_ACCESS_TOKEN:'test-token-ig',FB_PAGE_ID:'100',FB_PAGE_TOKEN:'test-token-fb',YOUTUBE_CHANNEL_ID:'UCexample',YOUTUBE_API_KEY:'test-key-yt'};

test('importers are off without env, and normalise documented API shapes',async()=>{
  const st=importStatus({});
  assert.ok(Object.values(st).every(s=>!s.on&&s.need.includes('LO_SOCIAL_IMPORT=on')));
  assert.equal(importStatus({IG_USER_ID:'1',IG_ACCESS_TOKEN:'x'}).instagram.on,false,'master switch required');
  assert.equal(importStatus(IMPORT_ENV).instagram.on,true);
  await assert.rejects(runImport('instagram',{env:{},fetchImpl:fakeFetch()}),e=>e.off===true);
  assert.equal(normalize.instagram(fixtures.instagram.data[1]).thumbUrl,'https://scontent.cdninstagram.com/t.jpg');
  assert.equal(normalize.instagram(fixtures.instagram.data[0]).title,'Spring buying tips');
  assert.equal(normalize.youtube(fixtures.ytItems.items[0]).link,'https://www.youtube.com/watch?v=abc');
  assert.ok(allowedThumb('https://i.ytimg.com/vi/abc/hq.jpg'));
  assert.ok(!allowedThumb('https://evil.example.com/a.jpg'));
  assert.ok(!allowedThumb('http://i.ytimg.com/a.jpg'));
  assert.ok(!allowedThumb('https://ytimg.com.evil.example/a.jpg'));
});

test('admin library: upload, dry-run import, real import with clean thumbnails, delete',async t=>{
  const calls=[];
  const env=await start(t,{env:IMPORT_ENV,fetchImpl:fakeFetch(calls)});
  const a=await admin(env);
  const f=new FormData();
  for(const [k,v] of Object.entries({title:'First-time buyer tips',platform:'Instagram',mediaType:'image',link:'https://www.instagram.com/p/EXAMPLE0/',caption:'Three things first-time buyers ask.'})) f.append(k,v);
  f.append('thumb',new Blob([png(64,64)]),'thumb.png');
  const up=await a.api('/api/admin/library',{method:'POST',form:f});
  assert.equal(up.status,200,JSON.stringify(up.data));
  assert.equal(up.data.post.hasThumb,true);
  const media=await a.api('/api/admin/media/'+up.data.post.id);
  assert.ok(isJpeg(media.bytes));

  const bad=new FormData();bad.append('caption','x');bad.append('link','http://insecure.example.com');
  assert.equal((await a.api('/api/admin/library',{method:'POST',form:bad})).status,400);

  const dry=await a.api('/api/admin/import',{method:'POST',body:{source:'instagram',dryRun:true}});
  assert.equal(dry.status,200);
  assert.equal(dry.data.wouldAdd.length,2);
  assert.equal((await a.api('/api/admin/library')).data.posts.length,1,'dry run saves nothing');
  assert.ok(!calls.some(c=>c.url.includes('cdninstagram')),'dry run downloads nothing');
  assert.ok(calls.some(c=>c.url.startsWith('https://graph.facebook.com/v27.0/1789/media?')));

  const real=await a.api('/api/admin/import',{method:'POST',body:{source:'instagram',dryRun:false}});
  assert.equal(real.data.added,2);
  const fb=await a.api('/api/admin/import',{method:'POST',body:{source:'facebook',dryRun:false}});
  assert.equal(fb.data.added,1,'unpublished posts skipped');
  const yt=await a.api('/api/admin/import',{method:'POST',body:{source:'youtube',dryRun:false}});
  assert.equal(yt.data.added,1);
  const again=await a.api('/api/admin/import',{method:'POST',body:{source:'instagram',dryRun:true}});
  assert.equal(again.data.wouldAdd.length,0,'deduplicated');
  const posts=(await a.api('/api/admin/library')).data.posts;
  assert.equal(posts.length,5);
  assert.equal(posts.filter(p=>p.source!=='upload'&&p.hasThumb).length,4,'every imported post got its thumbnail');
  for(const p of posts.filter(p=>p.source!=='upload'&&p.hasThumb)){
    const m=await a.api('/api/admin/media/'+p.id);
    const names=jpegSegments(m.bytes).map(s=>s.name);
    assert.ok(!names.includes('APP1')&&!names.includes('COM'),'imported thumbnails have metadata removed');
  }
  assert.equal((await a.api(`/api/admin/library/${up.data.post.id}/delete`,{method:'POST',body:{}})).status,200);
  assert.equal((await a.api('/api/admin/library')).data.posts.length,4);
});

async function exportForm(postId,caption,{square=png(1080,1080),vertical=png(1080,1920)}={}){
  const f=new FormData();
  f.append('postId',postId);f.append('caption',caption);f.append('template','band');f.append('aiUsed','no');
  f.append('square',new Blob([square]),'square.png');f.append('vertical',new Blob([vertical]),'vertical.png');
  return f;
}

test('export is blocked on a hard fail, archived with image hashes on success, and reviewable by the admin',async t=>{
  const env=await start(t);
  const a=await admin(env), l=await lo(env);
  const f=new FormData();f.append('title','Closing day');f.append('caption','What happens on closing day.');f.append('platform','Instagram');
  const post=(await a.api('/api/admin/library',{method:'POST',form:f})).data.post;
  const prof=readJson(profileFile(env));
  const good=personalizeCaption(post.caption,prof);

  const chk=await l.api('/api/lo/check',{method:'POST',body:{caption:good}});
  assert.equal(chk.data.ok,true,JSON.stringify(chk.data.hard));
  const bad=await l.api('/api/lo/export',{method:'POST',form:await exportForm(post.id,good+'\n\nOnly $1,500/month!')});
  assert.equal(bad.status,422);
  assert.ok(bad.data.findings.some(x=>x.id==='payment-amount'));
  const wrong=await l.api('/api/lo/export',{method:'POST',form:await exportForm(post.id,good,{square:png(1000,1000)})});
  assert.equal(wrong.status,422);

  const sq=png(1080,1080,7), vt=png(1080,1920,9);
  const ex=await l.api('/api/lo/export',{method:'POST',form:await exportForm(post.id,good+'\n\nGet pre-approved first.',{square:sq,vertical:vt})});
  assert.equal(ex.status,200,JSON.stringify(ex.data));
  assert.equal(ex.data.images.square.sha256,sha(sq));
  assert.equal(ex.data.images.vertical.sha256,sha(vt));

  const mine=await l.api('/api/lo/exports');
  assert.equal(mine.data.exports.length,1);
  const arch=await a.api('/api/admin/exports');
  assert.equal(arch.data.chainOk,true);
  assert.equal(arch.data.retentionYears,2);
  const e=arch.data.exports[0];
  assert.equal(e.by.email,'lo@example.com');
  assert.equal(e.by.slug,SLUG);
  assert.equal(e.post.id,post.id);
  assert.match(e.caption,/NMLS #1790749/);
  assert.ok(e.warnings.includes('approval'));
  assert.equal(e.retainUntil,'2028-12-08T17:00:00.000Z');
  const img=await a.api(`/api/admin/exports/${e.id}/square`);
  assert.equal(sha(img.bytes),sha(sq),'stored image matches its fingerprint');

  assert.equal((await a.api(`/api/admin/exports/${e.id}/review`,{method:'POST',body:{note:'Looks fine.'}})).status,200);
  const after=await a.api('/api/admin/exports');
  assert.equal(after.data.exports[0].reviews[0].note,'Looks fine.');
  assert.equal(after.data.chainOk,true);

  // Tampering with the archive is detected.
  const log=path.join(env.dir,'var/social/archive.log');
  fs.writeFileSync(log,fs.readFileSync(log,'utf8').replace('Looks fine.','Changed.'));
  assert.equal((await a.api('/api/admin/exports')).data.chainOk,false);
  // LOs can't read the admin archive or other people's images.
  assert.equal((await l.api(`/api/admin/exports/${e.id}/square`)).status,404);
});

// ---------------- Switched-off integrations ----------------
test('AI rewrite is off without ANTHROPIC_API_KEY and calls the Messages API when on',async t=>{
  assert.equal(aiStatus({}).on,false);
  const env=await start(t);
  const l=await lo(env);
  const off=await l.api('/api/lo/caption/ai',{method:'POST',body:{caption:'Hello'}});
  assert.equal(off.status,503);assert.equal(off.data.off,true);

  const calls=[];
  const r=await rewriteCaption({caption:'Original caption.',profile:{name:'Pat Example',title:'Loan Officer'},apiKey:'test-key',fetchImpl:fakeFetch(calls)});
  assert.equal(r.caption,'Rewritten caption text.');
  const c=calls[0];
  assert.equal(c.url,'https://api.anthropic.com/v1/messages');
  assert.equal(c.opts.headers['x-api-key'],'test-key');
  const body=JSON.parse(c.opts.body);
  assert.equal(body.model,AI_MODEL);
  assert.match(body.system,/rate|APR/i);
  await assert.rejects(rewriteCaption({caption:'x',profile:{name:'a',title:'b'},apiKey:'k',
    fetchImpl:async()=>new Response(JSON.stringify({stop_reason:'refusal',content:[]}),{status:200})}),/declined/);

  const on=await start(t,{env:{ANTHROPIC_API_KEY:'test-key'},fetchImpl:fakeFetch()});
  const l2=await lo(on);
  const ok=await l2.api('/api/lo/caption/ai',{method:'POST',body:{caption:'Hello there'}});
  assert.equal(ok.status,200);assert.equal(ok.data.caption,'Rewritten caption text.');
});

test('Send to HighLevel is designed but stays off',async t=>{
  const st=highLevelStatus({HIGHLEVEL_SOCIAL:'on',HIGHLEVEL_TOKEN:'x',HIGHLEVEL_LOCATION_ID:'y',HIGHLEVEL_PUBLIC_MEDIA_BASE:'https://media.example.com'});
  assert.equal(st.on,false);
  await assert.rejects(sendToHighLevel(),/off/i);
  const env=await start(t);
  const l=await lo(env);
  const r=await l.api('/api/lo/highlevel',{method:'POST',body:{}});
  assert.equal(r.status,503);assert.equal(r.data.off,true);assert.ok(r.data.need.length);
});

test('the company identifiers used everywhere are Summit’s',()=>{
  assert.equal(COMPANY.nmls,'1790749');
  assert.equal(COMPANY.name,'Summit Home Loans LLC');
});
