import {$,el,api,guard,when} from './portal.mjs';

const say=(id,msg,kind='error')=>{const n=$(id);n.textContent=msg;n.className='status '+(msg?kind:'');};
const show=(v,field)=>v==null||v===''?'—':Array.isArray(v)?(v.length?(typeof v[0]==='object'?v.map(s=>s.label+': '+s.url).join('\n'):v.join(field==='bio'?'\n\n':', ')):'—'):String(v);
const LABEL={photo:'Photo',title:'Title',bio:'Bio',phone:'Phone',email:'Email',social:'Social links',languages:'Languages',specialties:'Specialties',counties:'Counties'};
let data;

function renderDrafts(){
  const pending=data.drafts.filter(d=>d.status==='pending');
  if(!pending.length){$('drafts').replaceChildren(el('p',{text:'Nothing waiting.'}));return;}
  $('drafts').replaceChildren(...pending.map(d=>el('div',{class:'draft'},
    el('h3',{text:`${d.name} · sent ${when(d.submittedAt)} by ${d.submittedBy}`}),
    d.findings.length?el('ul',{class:'findings'},...d.findings.map(f=>el('li',{class:f.level},el('strong',{text:f.level==='hard'?'Problem: ':'Check: '}),f.message))):null,
    el('div',{class:'table-wrap'},el('table',{class:'diff'},
      el('thead',{},el('tr',{},el('th',{scope:'col',text:'Field'}),el('th',{scope:'col',text:'Now'}),el('th',{scope:'col',text:'Proposed'}))),
      el('tbody',{},...d.rows.map(r=>el('tr',{class:r.changed?'changed':''},el('th',{scope:'row',text:LABEL[r.field]+(r.changed?' (changed)':'')}),
        el('td',{class:'val',text:show(r.before,r.field)}),
        r.field==='photo'&&r.changed?el('td',{},el('img',{class:'draft-photo',src:'/api/admin/drafts/'+d.slug+'/photo',alt:'Proposed photo for '+d.name})):el('td',{class:'val',text:show(r.after,r.field)})))))),
    el('div',{class:'actions-row'},
      el('button',{class:'primary',type:'button',text:'Approve and update the page',onclick:async()=>{
        say('approvals-status','Updating the page. This takes a few seconds…','ok');
        try{const r=await api(`/api/admin/drafts/${d.slug}/approve`,{method:'POST',body:{}});say('approvals-status',`Approved. Updated: ${r.changed.join(', ')||'no page change'}. Commit and deploy to publish.`,'ok');load();}
        catch(err){say('approvals-status',err.message);}}}),
      el('button',{class:'danger',type:'button',text:'Send back',onclick:async()=>{
        const note=prompt('What should '+d.name+' change? They’ll see this note.');if(note===null)return;
        try{await api(`/api/admin/drafts/${d.slug}/reject`,{method:'POST',body:{note}});say('approvals-status','Sent back.','ok');load();}
        catch(err){say('approvals-status',err.message);}}})))));
}
function renderAccounts(){
  const names=new Map(data.slugs.map(s=>[s.slug,s.name]));
  $('slug-select').replaceChildren(...data.slugs.map(s=>el('option',{value:s.slug,text:s.name})));
  $('locked-slug').replaceChildren(...data.slugs.map(s=>el('option',{value:s.slug,text:s.name})));
  fillLocked();
  const act=(u,a,label,cls='')=>el('button',{type:'button',class:cls,text:label,onclick:async()=>{
    try{const r=await api(`/api/admin/los/${u.id}/${a}`,{method:'POST',body:{}});
      if(r.tempPassword){$('lo-temp-who').textContent=u.email;$('lo-temp-pass').textContent=r.tempPassword;$('lo-temp').classList.remove('hidden');}
      say('accounts-status','Done.','ok');load();}catch(err){say('accounts-status',err.message);}}});
  $('lo-rows').replaceChildren(...(data.accounts.length?data.accounts.map(u=>el('tr',{},
    el('td',{},el('strong',{text:u.name}),el('br'),el('small',{text:u.email})),el('td',{text:names.get(u.teamSlug)||u.teamSlug}),
    el('td',{text:u.disabled?'Turned off':u.locked?'Paused (wrong tries)':u.mustChange?'Waiting for first sign-in':'Active'}),
    el('td',{text:when(u.lastLoginAt)}),
    el('td',{},el('div',{class:'actions'},u.disabled?act(u,'enable','Turn on'):act(u,'disable','Turn off','danger'),act(u,'reset-password','Reset password'))))):
    [el('tr',{},el('td',{colspan:'5',text:'No loan officer accounts yet.'}))]));
}
function fillLocked(){
  const s=data.slugs.find(x=>x.slug===$('locked-slug').value)||data.slugs[0];if(!s)return;
  const f=$('locked-form');f.nmls.value=s.nmls||'';f.licensed.checked=!!s.licensed;f.bookingAllowed.checked=!!s.bookingAllowed;
}
$('locked-slug').addEventListener('change',fillLocked);
$('locked-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  try{const r=await api('/api/admin/profiles/'+f.slug.value,{method:'POST',body:{nmls:f.nmls.value.trim()||null,licensed:f.licensed.checked,bookingAllowed:f.bookingAllowed.checked}});
    say('locked-status',`Saved. Updated: ${r.changed.join(', ')||'no page change'}.`,'ok');load();}
  catch(err){say('locked-status',err.message);}
});
$('new-lo').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  try{const r=await api('/api/admin/los',{method:'POST',body:{name:f.name.value,email:f.email.value,slug:f.slug.value}});
    $('lo-temp-who').textContent=r.user.email;$('lo-temp-pass').textContent=r.tempPassword;$('lo-temp').classList.remove('hidden');
    f.reset();say('accounts-status','Account added.','ok');load();}
  catch(err){say('accounts-status',err.message);}
});

// Library: the browser re-draws the picked image as a PNG (max 1600 px) so the server can re-encode it safely.
async function toPng(file){
  const b=await createImageBitmap(file), k=Math.min(1,1600/Math.max(b.width,b.height));
  const c=el('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  return new Promise((ok,fail)=>c.toBlob(x=>x?ok(x):fail(new Error('Couldn’t read that image.')),'image/png'));
}
$('post-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target, form=new FormData();
  for(const k of ['title','platform','mediaType','link','caption']) form.append(k,f[k].value);
  try{
    if(f.thumb.files[0]) form.append('thumb',await toPng(f.thumb.files[0]),'thumb.png');
    await api('/api/admin/library',{method:'POST',form});f.reset();say('post-status','Added.','ok');loadLibrary();
  }catch(err){say('post-status',err.message);}
});
async function loadLibrary(){
  const {posts}=await api('/api/admin/library');
  $('library-rows').replaceChildren(...(posts.length?posts.map(p=>el('tr',{},
    el('td',{},p.hasThumb?el('img',{src:'/api/admin/media/'+p.id,alt:'',width:'56',height:'56',class:'draft-photo'}):null,' ',el('strong',{text:p.title}),p.link?el('div',{},el('a',{href:p.link,rel:'noopener noreferrer',target:'_blank',text:'Original'})):null),
    el('td',{text:p.platform+(p.source!=='upload'?' (imported)':'')}),el('td',{text:when(p.addedAt)}),
    el('td',{},el('button',{type:'button',class:'danger',text:'Remove',onclick:async()=>{if(!confirm('Remove “'+p.title+'” from the library? Past exports stay in the archive.'))return;await api(`/api/admin/library/${p.id}/delete`,{method:'POST',body:{}});loadLibrary();}})))):
    [el('tr',{},el('td',{colspan:'4',text:'The library is empty.'}))]));
}
function renderImport(){
  $('import-rows').replaceChildren(...Object.entries(data.features.import).map(([k,s])=>el('div',{class:'actions-row'},
    el('strong',{text:s.label+': '}),el('span',{text:s.on?'ready':'off. Needs '+s.need.join(', ')}),
    el('button',{type:'button',disabled:!s.on,text:'Preview',onclick:()=>runImport(k,true)}),
    el('button',{type:'button',disabled:!s.on,text:'Import new posts',onclick:()=>runImport(k,false)}))));
}
async function runImport(source,dryRun){
  say('import-status','Working…','ok');
  try{const r=await api('/api/admin/import',{method:'POST',body:{source,dryRun}});
    say('import-status',dryRun?`Found ${r.found}; ${r.wouldAdd.length} would be added: ${r.wouldAdd.map(p=>p.title).slice(0,8).join('; ')}`:`Added ${r.added} post(s).${r.errors.length?' Problems: '+r.errors.join('; '):''}`,'ok');
    if(!dryRun)loadLibrary();}
  catch(err){say('import-status',err.message);}
}
async function loadArchive(){
  const {exports,chainOk,retentionYears}=await api('/api/admin/exports');
  $('retention-years').textContent=retentionYears;
  say('archive-chain',chainOk?'Archive integrity check passed: no entry has been changed or removed.':'Integrity check FAILED: an archive entry was changed or removed. Investigate before relying on it.',chainOk?'ok':'error');
  $('archive-rows').replaceChildren(...(exports.length?exports.map(x=>el('tr',{},
    el('td',{},el('span',{text:when(x.at)}),el('br'),el('small',{text:'Keep until '+when(x.retainUntil)})),
    el('td',{text:`${x.by.name} (${x.by.email})`}),
    el('td',{},el('span',{text:x.post.title}),el('br'),el('small',{text:`${x.template} layout${x.aiUsed?', AI-rewritten caption':''}`})),
    el('td',{},el('details',{},el('summary',{text:x.warnings.length?`${x.warnings.length} note(s): ${x.warnings.join(', ')}`:'No warnings'}),el('pre',{class:'caption-pre',text:x.caption}))),
    el('td',{},...Object.entries(x.images).map(([k,v])=>el('div',{},el('a',{href:`/api/admin/exports/${x.id}/${k}`,text:k}),el('div',{class:'hash',text:v.sha256})))),
    el('td',{},...x.reviews.map(r=>el('div',{},el('small',{text:`${when(r.at)} ${r.by}: ${r.note}`}))),
      el('button',{type:'button',text:'Mark reviewed',onclick:async()=>{const note=prompt('Review note (optional)','Reviewed.');if(note===null)return;
        try{await api(`/api/admin/exports/${x.id}/review`,{method:'POST',body:{note}});loadArchive();}catch(err){say('archive-status',err.message);}}})))):
    [el('tr',{},el('td',{colspan:'6',text:'No exports yet.'}))]));
}
function renderSwitches(){
  const f=data.features;
  $('switch-list').replaceChildren(
    el('li',{},el('strong',{text:'AI caption rewrite: '}),f.ai.on?`on (${f.ai.model})`:'off. '+f.ai.need),
    ...Object.values(f.import).map(s=>el('li',{},el('strong',{text:s.label+' import: '}),s.on?'on':'off. Needs '+s.need.join(', '))),
    el('li',{},el('strong',{text:'Send to HighLevel Social Planner: '}),'off. Needs '+f.highLevel.need.join('; ')),
    el('li',{},el('strong',{text:'Publishing approved profiles: '}),'manual. Commit the changed files and deploy (see docs/portal/lo-tools.md).'));
}
async function load(){
  data=await api('/api/admin/overview');
  renderDrafts();renderAccounts();renderImport();renderSwitches();
}
(async()=>{
  if(!await guard('admin'))return;
  try{await load();await Promise.all([loadLibrary(),loadArchive()]);}catch(err){say('approvals-status',err.message);}
})();
