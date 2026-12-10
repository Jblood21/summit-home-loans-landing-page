// Loan officer area of the portal: profile drafts and approval, the social media content library, caption
// tools, the export check and the supervision archive. Mounted by portal/server.mjs; every route here runs
// after the server's own origin, session, CSRF and role checks.
import {randomBytes} from 'node:crypto';
import {readFileSync,existsSync,mkdirSync,readdirSync,unlinkSync,appendFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {sha256} from './security.mjs';
import {decodePng,encodeJpeg,isPng,HEADSHOT} from './image.mjs';
import {cleanProfileEdit,checkCompliance,LO_FIELDS,COMPANY} from '../public/lo-rules.mjs';
import {aiStatus,rewriteCaption} from './ai-caption.mjs';
import {importStatus,runImport,SOURCES} from './social-import.mjs';
import {highLevelStatus,sendToHighLevel} from './highlevel-social.mjs';
import {build as buildTeamPages,readProfile,writeProfile} from '../../tools/team/build-team-pages.mjs';

export const EXPORT_SIZES={square:{width:1080,height:1080},vertical:{width:1080,height:1920}};
const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID=/^[a-f0-9]{24}$/;
const clean=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,' ').trim().slice(0,max):'';

// Ads are kept at least 2 years (Fla. Stat. 494.00165, docs/compliance/policy-notes.md "Rules cited").
// The archive is never deleted automatically; retainUntil is the earliest date it may be.
export const ARCHIVE_RETENTION_YEARS=2;

export function createLoArea({HttpError,readBody,readJsonBody,parseMultipart,writeFileAtomic,readJson,audit,
  createUser,loadAccounts,updateUser,endUserSessions,publicUser,tempPassword,hashPassword,scryptN,
  now,dataDir,distDir,contentDir,env=process.env,fetchImpl=fetch,rebuild=true}){
  const dir={lo:join(dataDir,'lo'),drafts:join(dataDir,'lo','drafts'),media:join(dataDir,'social','media'),
    exports:join(dataDir,'social','exports'),library:join(dataDir,'social','library.json'),archive:join(dataDir,'social','archive.log')};
  for(const d of [dir.drafts,dir.media,dir.exports]) mkdirSync(d,{recursive:true,mode:0o700});
  const iso=()=>now().toISOString();
  const newId=()=>randomBytes(12).toString('hex');

  // ---- Profiles ----
  const teamSlugs=()=>existsSync(contentDir)?readdirSync(contentDir).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).filter(s=>SLUG.test(s)).sort():[];
  const profileOf=slug=>{
    if(!SLUG.test(String(slug))||!existsSync(join(contentDir,slug+'.json'))) throw new HttpError('That team page isn’t set up. Run the team page build first.',404);
    return readProfile(contentDir,slug);
  };
  const draftFile=slug=>join(dir.drafts,slug+'.json');
  const draftPhoto=slug=>join(dir.drafts,slug+'.jpg');
  const loadDraft=slug=>readJson(draftFile(slug),null);
  const lockedView=p=>({name:p.name,nmls:p.nmls,licensed:p.licensed,bookingAllowed:p.bookingAllowed,highlights:p.highlights,company:{name:COMPANY.name,nmls:COMPANY.nmls}});
  const editable=p=>Object.fromEntries(LO_FIELDS.filter(f=>f!=='photo').map(f=>[f,p[f]]));
  function diffOf(slug){
    const p=profileOf(slug), d=loadDraft(slug);
    if(!d) return null;
    const rows=LO_FIELDS.filter(f=>f!=='photo').map(f=>({field:f,before:p[f],after:d.fields[f],changed:JSON.stringify(p[f])!==JSON.stringify(d.fields[f])}));
    rows.unshift({field:'photo',before:p.photo,after:d.photo?'New photo uploaded':p.photo,changed:!!d.photo});
    const bioCheck=checkCompliance([...(d.fields.bio||[]),d.fields.title].join('\n')+` NMLS #${p.nmls||''} ${COMPANY.nmls} Equal Housing`,p);
    return {slug,name:p.name,status:d.status,submittedAt:d.submittedAt,submittedBy:d.submittedBy,note:d.note||'',rows,
      findings:bioCheck.findings.filter(f=>!['company-nmls','personal-nmls','eho','unlicensed'].includes(f.id))};
  }
  function saveDraft(slug,by,change){
    const p=profileOf(slug), d=loadDraft(slug)||{slug,fields:editable(p),photo:false};
    change(d);
    Object.assign(d,{status:'pending',submittedAt:iso(),submittedBy:by,note:''});
    writeFileAtomic(draftFile(slug),JSON.stringify(d,null,2));
    return d;
  }
  function approve(slug,actor){
    const p=profileOf(slug), d=loadDraft(slug);
    if(!d||d.status!=='pending') throw new HttpError('There’s no change waiting for approval.',404);
    Object.assign(p,d.fields);
    if(d.photo){
      if(!existsSync(draftPhoto(slug))) throw new HttpError('The new photo is missing. Ask for it to be uploaded again.',409);
      mkdirSync(join(distDir,'images','team'),{recursive:true});
      copyFileSync(draftPhoto(slug),join(distDir,'images','team',slug+'.jpg'));
      p.photo='/images/team/'+slug+'.jpg';p.photoAlt='';
    }
    p.updatedAt=iso();p.approvedBy=actor;
    writeProfile(contentDir,p);
    const result=rebuild?buildTeamPages({dist:distDir,content:contentDir,slugs:[slug]}):{changed:[]};
    for(const f of [draftFile(slug),draftPhoto(slug)]) if(existsSync(f)) unlinkSync(f);
    return {profile:p,changed:result.changed};
  }

  // ---- Library ----
  const loadLibrary=()=>readJson(dir.library,{posts:[]});
  const saveLibrary=l=>writeFileAtomic(dir.library,JSON.stringify(l,null,2));
  const mediaFile=id=>{if(!ID.test(String(id)))throw new HttpError('Not found.',404);return join(dir.media,id+'.jpg');};
  function addPost(post,thumbJpeg,by){
    const l=loadLibrary();
    const p={id:newId(),title:clean(post.title,90)||'Untitled post',caption:clean(post.caption,2200),link:clean(post.link,300),
      platform:clean(post.platform,30),mediaType:clean(post.mediaType,20)||'image',source:post.source||'upload',sourceId:post.sourceId||null,
      postedAt:post.postedAt||null,hasThumb:!!thumbJpeg,addedBy:by,addedAt:iso()};
    if(thumbJpeg) writeFileAtomic(mediaFile(p.id),thumbJpeg);
    l.posts.unshift(p);saveLibrary(l);
    return p;
  }
  const findPost=id=>{const p=loadLibrary().posts.find(x=>x.id===id);if(!p)throw new HttpError('That post isn’t in the library.',404);return p;};
  function pngToJpeg(buf,{exact,maxSide=2048}={}){
    if(!isPng(buf)) throw new HttpError('Send the picture as a PNG from this page.',415);
    let img;try{img=decodePng(buf);}catch(e){throw new HttpError(e.message,415);}
    if(exact&&(img.width!==exact.width||img.height!==exact.height)) throw new HttpError(`The photo must be ${exact.width} × ${exact.height} pixels. Use the crop tool on this page.`,422);
    if(!exact&&(img.width>maxSide||img.height>maxSide)) throw new HttpError('That picture is too large.',422);
    return encodeJpeg(img,{quality:exact?88:84}); // re-encoded: no EXIF, GPS or camera data survives
  }

  // ---- Archive: append-only JSON lines, hash-chained ----
  let lastHash=(()=>{try{return JSON.parse(readFileSync(dir.archive,'utf8').trim().split('\n').at(-1)).hash;}catch{return '0'.repeat(64);}})();
  function appendArchive(entry){
    const e={...entry,prev:lastHash};
    e.hash=sha256(JSON.stringify(e)).toString('hex');
    appendFileSync(dir.archive,JSON.stringify(e)+'\n',{mode:0o600});
    lastHash=e.hash;return e;
  }
  const readArchive=()=>{try{return readFileSync(dir.archive,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l));}catch{return [];}};
  function verifyArchive(){
    let prev='0'.repeat(64);
    for(const e of readArchive()){const {hash,...rest}=e;if(rest.prev!==prev||sha256(JSON.stringify(rest)).toString('hex')!==hash)return false;prev=hash;}
    return true;
  }
  function archiveView(filter=()=>true){
    const all=readArchive(), reviews=new Map();
    for(const e of all) if(e.type==='review') (reviews.get(e.exportId)||reviews.set(e.exportId,[]).get(e.exportId)).push({at:e.at,by:e.by.email,note:e.note});
    return all.filter(e=>e.type==='export'&&filter(e)).reverse().map(({prev,hash,...e})=>({...e,hash,reviews:reviews.get(e.id)||[]}));
  }
  const retainUntil=d=>{const x=new Date(d);x.setUTCFullYear(x.getUTCFullYear()+ARCHIVE_RETENTION_YEARS);return x.toISOString();};

  // AI calls per LO: 20 an hour.
  const aiHits=new Map();
  const aiAllowed=uid=>{const t=now().getTime(),l=(aiHits.get(uid)||[]).filter(x=>t-x<3_600_000);l.push(t);aiHits.set(uid,l);return l.length<=20;};

  const loOf=session=>{const slug=session.user.teamSlug;if(!slug)throw new HttpError('Your account isn’t linked to a team page. Ask the admin.',409);return {slug,profile:profileOf(slug)};};
  const whoOf=(s,slug)=>({userId:s.userId,email:s.user.email,name:s.user.name,slug});

  async function handle({req,path,url,need,send,ip}){
    // ---------------- LO ----------------
    if(path.startsWith('/api/lo/')){
      const s=need('lo');
      const {slug,profile}=loOf(s);
      const actor=s.user.email;
      if(req.method==='GET'&&path==='/api/lo/profile'){
        const d=loadDraft(slug);
        send(200,{profile:{...editable(profile),photo:profile.photo,initials:profile.initials,slug},locked:lockedView(profile),
          draft:d?{status:d.status,submittedAt:d.submittedAt,note:d.note||'',fields:d.fields,photo:!!d.photo}:null,
          headshot:HEADSHOT,features:{ai:aiStatus(env),highLevel:highLevelStatus(env)}});return true;
      }
      if(req.method==='POST'&&path==='/api/lo/profile'){
        const b=await readJsonBody(req,30_000);
        const {value,problems}=cleanProfileEdit(b);
        if(problems.length) throw new HttpError(problems.join(' '),422,{problems});
        const check=checkCompliance([...value.bio,value.title].join('\n'),null);
        const hard=check.hard.filter(f=>!['company-nmls','personal-nmls'].includes(f.id));
        if(hard.length) throw new HttpError('Your bio has wording Summit can’t publish: '+hard.map(f=>f.message).join(' '),422,{findings:hard});
        saveDraft(slug,actor,d=>{d.fields=value;});
        audit({actor,action:'lo.profile.submit',target:slug,ip});
        send(200,{ok:true,status:'pending'});return true;
      }
      if(req.method==='POST'&&path==='/api/lo/profile/photo'){
        if((req.headers['content-type']||'').split(';')[0].trim()!=='image/png') throw new HttpError('Send the photo as a PNG.',415);
        const jpg=pngToJpeg(await readBody(req,8*1024*1024),{exact:HEADSHOT});
        writeFileAtomic(draftPhoto(slug),jpg);
        saveDraft(slug,actor,d=>{d.photo=true;});
        audit({actor,action:'lo.photo.submit',target:slug,detail:jpg.length+' bytes',ip});
        send(200,{ok:true,status:'pending',bytes:jpg.length});return true;
      }
      if(req.method==='GET'&&path==='/api/lo/profile/photo-draft'){
        if(!existsSync(draftPhoto(slug))) throw new HttpError('Not found.',404);
        send(200,readFileSync(draftPhoto(slug)),{'Content-Type':'image/jpeg'});return true;
      }
      if(req.method==='GET'&&path==='/api/lo/library'){send(200,{posts:loadLibrary().posts});return true;}
      if(req.method==='GET'&&path.startsWith('/api/lo/media/')){
        const f=mediaFile(path.split('/')[4]);
        if(!existsSync(f)) throw new HttpError('Not found.',404);
        send(200,readFileSync(f),{'Content-Type':'image/jpeg'});return true;
      }
      if(req.method==='POST'&&path==='/api/lo/check'){
        const b=await readJsonBody(req,30_000);
        send(200,checkCompliance(clean(b?.caption,5000),profile));return true;
      }
      if(req.method==='POST'&&path==='/api/lo/caption/ai'){
        const st=aiStatus(env);
        if(!st.on) throw new HttpError('AI rewrite is off. '+st.need,503,{off:true});
        if(!aiAllowed(s.userId)) throw new HttpError('That’s a lot of rewrites this hour. Try again later.',429);
        const b=await readJsonBody(req,30_000);
        const base=clean(b?.caption,4000);
        if(!base) throw new HttpError('There’s no caption to rewrite.');
        let r;
        try{r=await rewriteCaption({caption:base,profile,apiKey:env.ANTHROPIC_API_KEY,fetchImpl});}
        catch(e){throw new HttpError(e.message,502);}
        audit({actor,action:'lo.caption.ai',target:slug,detail:r.model,ip});
        send(200,{caption:r.caption,model:r.model});return true;
      }
      if(req.method==='POST'&&path==='/api/lo/highlevel'){
        try{await sendToHighLevel();}catch(e){throw new HttpError(e.message,503,{off:true,need:highLevelStatus(env).need});}
      }
      if(req.method==='POST'&&path==='/api/lo/export'){
        const ct=req.headers['content-type']||'';
        if(!/^multipart\/form-data;/i.test(ct)) throw new HttpError('Send the export as multipart/form-data.',415);
        const {fields,files}=parseMultipart(await readBody(req,24*1024*1024),ct);
        const post=findPost(clean(fields.postId,40));
        const caption=clean(fields.caption,5000).replace(/\r\n/g,'\n');
        const check=checkCompliance(caption,profile);
        if(!check.ok) throw new HttpError('This post can’t be exported yet: '+check.hard.map(f=>f.message).join(' '),422,{findings:check.findings});
        const images={};
        for(const [kind,size] of Object.entries(EXPORT_SIZES)){
          const f=files.find(x=>x.field===kind);
          if(!f) throw new HttpError('Both the square and the vertical image are needed.');
          let img;try{img=decodePng(f.data);}catch{throw new HttpError('The '+kind+' image couldn’t be read.',415);}
          if(img.width!==size.width||img.height!==size.height) throw new HttpError(`The ${kind} image must be ${size.width} × ${size.height}.`,422);
          images[kind]={sha256:sha256(f.data).toString('hex'),bytes:f.data.length,data:f.data};
        }
        const id=newId(), at=iso();
        for(const [kind,v] of Object.entries(images)) writeFileAtomic(join(dir.exports,`${id}-${kind}.png`),v.data);
        const entry=appendArchive({type:'export',id,at,by:whoOf(s,slug),
          post:{id:post.id,title:post.title,link:post.link,platform:post.platform},
          template:clean(fields.template,30),aiUsed:fields.aiUsed==='yes',caption,
          disclosuresOnImage:{name:profile.name,nmls:profile.licensed?profile.nmls:null,companyNmls:COMPANY.nmls,eho:true},
          warnings:check.soft.map(f=>f.id),
          images:Object.fromEntries(Object.entries(images).map(([k,v])=>[k,{sha256:v.sha256,bytes:v.bytes}])),
          retainUntil:retainUntil(at)});
        audit({actor,action:'lo.export',target:id,detail:post.id,ip});
        send(200,{ok:true,id,images:entry.images,warnings:check.soft});return true;
      }
      if(req.method==='GET'&&path==='/api/lo/exports'){send(200,{exports:archiveView(e=>e.by.userId===s.userId)});return true;}
      throw new HttpError('Not found.',404);
    }

    // ---------------- Admin ----------------
    if(path.startsWith('/api/admin/')){
      const s=need('admin');
      const actor=s.user.email;
      const parts=path.split('/').slice(3);
      if(req.method==='GET'&&path==='/api/admin/overview'){
        const accounts=loadAccounts().users.filter(u=>u.role==='lo').map(publicUser);
        const drafts=teamSlugs().map(diffOf).filter(Boolean);
        send(200,{accounts,slugs:teamSlugs().map(slug=>{const p=profileOf(slug);return {slug,name:p.name,title:p.title,licensed:p.licensed,bookingAllowed:p.bookingAllowed,nmls:p.nmls};}),
          drafts,features:{ai:aiStatus(env),import:importStatus(env),highLevel:highLevelStatus(env)},retentionYears:ARCHIVE_RETENTION_YEARS});return true;
      }
      if(req.method==='POST'&&path==='/api/admin/los'){
        const b=await readJsonBody(req);
        const slug=clean(b?.slug,80);
        profileOf(slug);
        if(loadAccounts().users.some(u=>u.role==='lo'&&u.teamSlug===slug&&!u.disabled)) throw new HttpError('That team page already has an active LO account.',409);
        const r=await createUser({email:b?.email,name:b?.name,role:'lo',teamSlug:slug,by:actor});
        send(200,r);return true;
      }
      if(req.method==='POST'&&parts[0]==='los'&&ID.test(parts[1]||'')){
        const target=loadAccounts().users.find(u=>u.id===parts[1]);
        if(!target||target.role!=='lo') throw new HttpError('Not found.',404);
        const act=parts[2];
        if(act==='disable'||act==='enable'){
          updateUser(target.id,u=>{u.disabled=act==='disable';});
          if(act==='disable') endUserSessions(target.id);
          audit({actor,action:'lo.account.'+act,target:target.id,detail:target.email,ip});send(200,{ok:true});return true;
        }
        if(act==='reset-password'){
          const temp=tempPassword(), hash=await hashPassword(temp,{N:scryptN});
          updateUser(target.id,u=>{u.hash=hash;u.mustChange=true;u.failed=0;u.lockedUntil=0;});endUserSessions(target.id);
          audit({actor,action:'lo.account.reset-password',target:target.id,detail:target.email,ip});send(200,{ok:true,tempPassword:temp});return true;
        }
        throw new HttpError('Not found.',404);
      }
      if(parts[0]==='drafts'&&SLUG.test(parts[1]||'')){
        const slug=parts[1];
        if(req.method==='GET'&&parts[2]==='photo'){
          if(!existsSync(draftPhoto(slug))) throw new HttpError('Not found.',404);
          send(200,readFileSync(draftPhoto(slug)),{'Content-Type':'image/jpeg'});return true;
        }
        if(req.method==='POST'&&parts[2]==='approve'){
          const r=approve(slug,actor);
          audit({actor,action:'lo.profile.approve',target:slug,detail:'pages changed: '+(r.changed.join(', ')||'none'),ip});
          send(200,{ok:true,changed:r.changed});return true;
        }
        if(req.method==='POST'&&parts[2]==='reject'){
          const d=loadDraft(slug);
          if(!d||d.status!=='pending') throw new HttpError('There’s no change waiting for approval.',404);
          const b=await readJsonBody(req);
          Object.assign(d,{status:'rejected',note:clean(b?.note,500)||'Not approved.'});
          writeFileAtomic(draftFile(slug),JSON.stringify(d,null,2));
          audit({actor,action:'lo.profile.reject',target:slug,ip});send(200,{ok:true});return true;
        }
      }
      // Admin-only fields: NMLS, licensed, booking path, highlight lines.
      if(req.method==='POST'&&parts[0]==='profiles'&&SLUG.test(parts[1]||'')){
        const p=profileOf(parts[1]), b=await readJsonBody(req);
        if(b.nmls!==undefined){const n=b.nmls===null||b.nmls===''?null:String(b.nmls).trim();if(n!==null&&!/^\d{4,10}$/.test(n))throw new HttpError('An NMLS number is 4 to 10 digits.');p.nmls=n;}
        if(b.licensed!==undefined) p.licensed=!!b.licensed&&!!p.nmls;
        if(b.bookingAllowed!==undefined) p.bookingAllowed=!!b.bookingAllowed;
        if(b.highlights!==undefined) p.highlights=(Array.isArray(b.highlights)?b.highlights:[]).map(x=>clean(String(x),80)).filter(Boolean).slice(0,3);
        p.updatedAt=iso();p.approvedBy=actor;
        writeProfile(contentDir,p);
        const r=rebuild?buildTeamPages({dist:distDir,content:contentDir,slugs:[p.slug]}):{changed:[]};
        audit({actor,action:'lo.profile.admin-edit',target:p.slug,detail:JSON.stringify({nmls:p.nmls,licensed:p.licensed,bookingAllowed:p.bookingAllowed}),ip});
        send(200,{ok:true,changed:r.changed});return true;
      }
      if(req.method==='GET'&&path==='/api/admin/library'){send(200,{posts:loadLibrary().posts});return true;}
      if(req.method==='GET'&&parts[0]==='media'){const f=mediaFile(parts[1]);if(!existsSync(f))throw new HttpError('Not found.',404);send(200,readFileSync(f),{'Content-Type':'image/jpeg'});return true;}
      if(req.method==='POST'&&path==='/api/admin/library'){
        const ct=req.headers['content-type']||'';
        if(!/^multipart\/form-data;/i.test(ct)) throw new HttpError('Send the post as multipart/form-data.',415);
        const {fields,files}=parseMultipart(await readBody(req,12*1024*1024),ct);
        const caption=clean(fields.caption,2200);
        if(!caption) throw new HttpError('Paste the post’s caption.');
        let link=clean(fields.link,300);
        if(link){try{if(new URL(link).protocol!=='https:')throw 0;}catch{throw new HttpError('The original link must start with https://.');}}
        const thumb=files.find(f=>f.field==='thumb');
        const p=addPost({title:fields.title,caption,link,platform:fields.platform,mediaType:fields.mediaType,source:'upload'},thumb?pngToJpeg(thumb.data):null,actor);
        audit({actor,action:'library.add',target:p.id,ip});
        send(200,{ok:true,post:p});return true;
      }
      if(req.method==='POST'&&parts[0]==='library'&&ID.test(parts[1]||'')&&parts[2]==='delete'){
        const l=loadLibrary(), next=l.posts.filter(x=>x.id!==parts[1]);
        if(next.length===l.posts.length) throw new HttpError('Not found.',404);
        saveLibrary({...l,posts:next});
        if(existsSync(mediaFile(parts[1]))) unlinkSync(mediaFile(parts[1]));
        audit({actor,action:'library.delete',target:parts[1],ip});send(200,{ok:true});return true;
      }
      if(req.method==='POST'&&path==='/api/admin/import'){
        const b=await readJsonBody(req);
        const source=String(b?.source||'');
        if(!SOURCES[source]) throw new HttpError('Unknown source.');
        const existing=new Set(loadLibrary().posts.filter(p=>p.sourceId).map(p=>p.source+':'+p.sourceId));
        let r;
        try{r=await runImport(source,{env,fetchImpl,dryRun:b?.dryRun!==false,existing,addPost:(post,thumb)=>addPost(post,thumb,actor)});}
        catch(e){throw new HttpError(e.message,e.off?503:502,{off:!!e.off});}
        audit({actor,action:'library.import'+(r.dryRun?'.dry-run':''),detail:source+' '+(r.dryRun?r.wouldAdd.length:r.added)+' post(s)',ip});
        send(200,r);return true;
      }
      if(req.method==='GET'&&path==='/api/admin/exports'){
        audit({actor,action:'archive.view',ip});
        send(200,{exports:archiveView(),chainOk:verifyArchive(),retentionYears:ARCHIVE_RETENTION_YEARS});return true;
      }
      if(req.method==='GET'&&parts[0]==='exports'&&ID.test(parts[1]||'')&&EXPORT_SIZES[parts[2]]){
        const f=join(dir.exports,`${parts[1]}-${parts[2]}.png`);
        if(!existsSync(f)) throw new HttpError('Not found.',404);
        send(200,readFileSync(f),{'Content-Type':'image/png'});return true;
      }
      if(req.method==='POST'&&parts[0]==='exports'&&ID.test(parts[1]||'')&&parts[2]==='review'){
        if(!readArchive().some(e=>e.type==='export'&&e.id===parts[1])) throw new HttpError('Not found.',404);
        const b=await readJsonBody(req);
        appendArchive({type:'review',exportId:parts[1],at:iso(),by:{userId:s.userId,email:actor},note:clean(b?.note,500)||'Reviewed.'});
        audit({actor,action:'archive.review',target:parts[1],ip});
        send(200,{ok:true});return true;
      }
      throw new HttpError('Not found.',404);
    }
    return false;
  }
  return {handle,approve,addPost,readArchive,verifyArchive,dir};
}
