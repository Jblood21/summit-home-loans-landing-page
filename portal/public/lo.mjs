import {$,el,api,apiRaw,guard,when} from './portal.mjs';
import {UTAH_COUNTIES,SOCIAL_LABELS,personalizeCaption,checkCompliance,COMPANY} from './lo-rules.mjs';
import {TEMPLATES,drawPost,loadFonts,loadImage,toPngBlob} from './lo-canvas.mjs';

const say=(id,msg,kind='error')=>{const n=$(id);n.textContent=msg;n.className='status '+(msg?kind:'');};
let state={profile:null,locked:null,me:null,post:null,template:'band',images:{},aiUsed:false};

// ---------- Profile ----------
function socialRow(s={label:'',url:''}){
  const row=el('div',{class:'social-row'},
    el('label',{},'Site',el('input',{name:'s-label',list:'social-sites',value:s.label,maxlength:'30'})),
    el('label',{},'Link',el('input',{name:'s-url',type:'url',value:s.url,maxlength:'200',placeholder:'https://'})),
    el('button',{type:'button',class:'danger',onclick:()=>row.remove(),text:'Remove'}));
  $('social-rows').append(row);
}
function fillProfile(d){
  const {profile:p,locked:l,draft}=d;
  state.profile=p;state.locked=l;
  $('page-link').href=state.me.siteOrigin+'/team_member/'+p.slug+'/';
  $('lk-name').textContent=l.name;
  $('lk-nmls').textContent=l.licensed&&l.nmls?'#'+l.nmls:'None on file (contact-only role)';
  $('lk-company').textContent=`${l.company.name}, NMLS #${l.company.nmls}`;
  const f=$('profile-form'), src=draft?.fields||p;
  f.title.value=src.title||'';
  f.bio.value=(src.bio||[]).join('\n\n');
  f.phone.value=src.phone||'';f.email.value=src.email||'';
  f.languages.value=(src.languages||[]).join(', ');f.specialties.value=(src.specialties||[]).join(', ');
  const counties=new Set(src.counties||[]);
  $('county-list').replaceChildren(...UTAH_COUNTIES.map(c=>el('label',{class:'check'},el('input',{type:'checkbox',name:'county',value:c,checked:counties.has(c)}),c)));
  f.otherCounties.value=[...counties].filter(c=>!UTAH_COUNTIES.includes(c)).join(', ');
  $('social-rows').replaceChildren();(src.social||[]).forEach(socialRow);
  if(!document.getElementById('social-sites')) document.body.append(el('datalist',{id:'social-sites'},...SOCIAL_LABELS.map(v=>el('option',{value:v}))));
  $('photo-now').replaceChildren(p.photo?el('img',{src:p.photo,alt:'Your current photo',width:'176',height:'200'}):el('span',{class:'initials',text:p.initials}));
  if(draft?.status==='pending') say('draft-state',`Changes sent ${when(draft.submittedAt)} are waiting for the admin.${draft.photo?' Includes a new photo.':''}`,'ok');
  else if(draft?.status==='rejected') say('draft-state','The admin didn’t approve your last changes: '+draft.note,'error');
  else say('draft-state','');
}
async function loadProfile(){
  const d=await api('/api/lo/profile');
  fillProfile(d);
  state.features=d.features;state.headshot=d.headshot;
  const ai=d.features.ai;
  $('ai-caption').disabled=!ai.on;
  $('ai-note').textContent=ai.on?'Uses Claude to reword the caption. Check every fact before you post.':'AI rewrite is off. '+ai.need;
}
$('add-social').addEventListener('click',()=>socialRow());
$('profile-form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  const body={title:f.title.value,bio:f.bio.value,phone:f.phone.value,email:f.email.value,languages:f.languages.value,specialties:f.specialties.value,
    counties:[...f.querySelectorAll('input[name=county]:checked')].map(x=>x.value).concat(f.otherCounties.value.split(',')),
    social:[...document.querySelectorAll('.social-row')].map(r=>({label:r.querySelector('[name=s-label]').value,url:r.querySelector('[name=s-url]').value}))};
  say('profile-status','Sending…','ok');
  try{await api('/api/lo/profile',{method:'POST',body});say('profile-status','Sent. The admin will review your changes.','ok');await loadProfile();}
  catch(err){say('profile-status',err.message);}
});

// ---------- Photo crop ----------
const crop={bmp:null,zoom:1,x:0,y:0};
function drawCrop(){
  const c=$('crop'),ctx=c.getContext('2d'),b=crop.bmp;if(!b)return;
  const base=Math.max(c.width/b.width,c.height/b.height), s=base*crop.zoom, w=b.width*s, h=b.height*s;
  crop.x=Math.min(0,Math.max(c.width-w,crop.x));crop.y=Math.min(0,Math.max(c.height-h,crop.y));
  ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(b,crop.x,crop.y,w,h);
}
$('photo-file').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return;
  try{crop.bmp=await createImageBitmap(file);}catch{say('photo-status','That photo couldn’t be opened. Use a JPG or PNG.');return;}
  const c=$('crop');c.width=state.headshot.width;c.height=state.headshot.height;
  crop.zoom=1;$('crop-zoom').value='1';
  const s=Math.max(c.width/crop.bmp.width,c.height/crop.bmp.height);
  crop.x=(c.width-crop.bmp.width*s)/2;crop.y=0;
  $('crop-box').classList.remove('hidden');say('photo-status','');drawCrop();
});
$('crop-zoom').addEventListener('input',e=>{
  const c=$('crop'), old=crop.zoom;crop.zoom=Number(e.target.value);
  const k=crop.zoom/old;crop.x=c.width/2-(c.width/2-crop.x)*k;crop.y=c.height/2-(c.height/2-crop.y)*k;drawCrop();
});
{
  const c=$('crop');let drag=null;
  c.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId);});
  c.addEventListener('pointermove',e=>{if(!drag)return;const r=c.width/c.getBoundingClientRect().width;crop.x+=(e.clientX-drag.x)*r;crop.y+=(e.clientY-drag.y)*r;drag={x:e.clientX,y:e.clientY};drawCrop();});
  c.addEventListener('pointerup',()=>{drag=null;});
  c.addEventListener('keydown',e=>{const d={ArrowLeft:[10,0],ArrowRight:[-10,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];if(d){e.preventDefault();crop.x+=d[0];crop.y+=d[1];drawCrop();}});
}
$('photo-save').addEventListener('click',async()=>{
  say('photo-status','Sending…','ok');
  try{await apiRaw('/api/lo/profile/photo',await toPngBlob($('crop')),'image/png');say('photo-status','Photo sent for approval.','ok');$('crop-box').classList.add('hidden');$('photo-file').value='';await loadProfile();}
  catch(err){say('photo-status',err.message);}
});

// ---------- Social media lab ----------
let assets={};
async function loadLibrary(){
  const {posts}=await api('/api/lo/library');
  const box=$('library');
  if(!posts.length){box.replaceChildren(el('p',{text:'No posts yet. The admin adds them to the library.'}));return;}
  box.replaceChildren(...posts.map(p=>el('button',{type:'button',class:'post-card',role:'radio','aria-checked':'false','data-id':p.id,onclick:()=>pickPost(p)},
    p.hasThumb?el('img',{src:'/api/lo/media/'+p.id,alt:'',width:'160',height:'160',loading:'lazy'}):el('span',{class:'no-thumb',text:p.platform||'Post'}),
    el('strong',{text:p.title}),el('small',{text:[p.platform,p.mediaType==='video'?'video (thumbnail)':''].filter(Boolean).join(' · ')}))));
}
async function pickPost(p){
  state.post=p;state.aiUsed=false;
  for(const b of document.querySelectorAll('.post-card')) b.setAttribute('aria-checked',String(b.dataset.id===p.id));
  $('compose').classList.remove('hidden');
  assets.post=p.hasThumb?await loadImage('/api/lo/media/'+p.id):null;
  $('caption').value=personalizeCaption(p.caption,profileForCaption());
  render();runCheck();
  $('templates').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}
const profileForCaption=()=>({...state.profile,name:state.locked.name,nmls:state.locked.nmls,licensed:state.locked.licensed,bookingAllowed:state.locked.bookingAllowed});
function render(){
  if(!state.post)return;
  const opts={template:state.template,post:state.post,postImg:assets.post,head:assets.head,logo:assets.logo,profile:profileForCaption()};
  drawPost($('out-square'),{...opts,size:'square'});
  drawPost($('out-vertical'),{...opts,size:'vertical'});
}
function setTemplates(){
  $('templates').replaceChildren(...TEMPLATES.map(t=>el('label',{class:'check'},
    el('input',{type:'radio',name:'template',value:t.id,checked:t.id===state.template,onchange:()=>{state.template=t.id;render();}}),t.label)));
}
function runCheck(){
  const r=checkCompliance($('caption').value,profileForCaption());
  const item=f=>el('li',{class:f.level},el('strong',{text:f.level==='hard'?'Must fix: ':'Check: '}),f.message,f.match?el('span',{class:'match',text:` (“${f.match}”)`}):null);
  $('check').replaceChildren(
    r.ok?el('p',{class:'ok',text:r.soft.length?'No blocking problems. Read the notes below before you post.':'No problems found. The image carries your NMLS, Summit’s NMLS and the Equal Housing mark.'})
      :el('p',{class:'bad',text:'Fix these before you can download:'}),
    ...(r.findings.length?[el('ul',{class:'findings'},...r.hard.map(item),...r.soft.map(item))]:[]));
  $('export').disabled=!r.ok;
  return r;
}
$('caption').addEventListener('input',runCheck);
$('reset-caption').addEventListener('click',()=>{$('caption').value=personalizeCaption(state.post.caption,profileForCaption());state.aiUsed=false;runCheck();});
$('ai-caption').addEventListener('click',async()=>{
  say('caption-status','Rewriting…','ok');$('ai-caption').disabled=true;
  try{
    const {caption}=await api('/api/lo/caption/ai',{method:'POST',body:{caption:state.post.caption}});
    $('caption').value=personalizeCaption(caption,profileForCaption());state.aiUsed=true;runCheck();
    say('caption-status','Rewritten. Read it through and check every fact before you post.','ok');
  }catch(err){say('caption-status',err.message);}
  finally{$('ai-caption').disabled=!state.features.ai.on;}
});
async function copyCaption(){
  try{await navigator.clipboard.writeText($('caption').value);return true;}catch{return false;}
}
function download(blob,name){
  const a=el('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10_000);
}
$('copy').addEventListener('click',async()=>{const ok=await copyCaption();say('export-status',ok?'Caption copied.':'Couldn’t copy. Select the caption and copy it by hand.',ok?'ok':'error');});
$('highlevel').addEventListener('click',async()=>{
  try{await api('/api/lo/highlevel',{method:'POST',body:{}});}
  catch(err){say('export-status',err.message+(err.data?.need?' Needs: '+err.data.need.join('; ')+'.':''));}
});
$('export').addEventListener('click',async()=>{
  if(!runCheck().ok)return;
  say('export-status','Checking and saving a record…','ok');
  try{
    const sq=await toPngBlob($('out-square')), vt=await toPngBlob($('out-vertical'));
    const form=new FormData();
    form.append('postId',state.post.id);form.append('caption',$('caption').value);form.append('template',state.template);form.append('aiUsed',state.aiUsed?'yes':'');
    form.append('square',sq,'square.png');form.append('vertical',vt,'vertical.png');
    const r=await api('/api/lo/export',{method:'POST',form});
    const base=`summit-${state.profile.slug}-${r.id.slice(0,6)}`;
    download(sq,base+'-square.png');download(vt,base+'-vertical.png');
    const copied=await copyCaption();
    say('export-status',`Downloaded both images${copied?' and copied the caption':''}. Saved to Summit’s records.`,'ok');
    loadHistory();
  }catch(err){say('export-status',err.message);}
});

async function loadHistory(){
  const {exports}=await api('/api/lo/exports');
  $('history-rows').replaceChildren(...(exports.length?exports.map(x=>el('tr',{},el('td',{text:when(x.at)}),el('td',{text:x.post.title}),
    el('td',{},el('details',{},el('summary',{text:x.caption.split('\n')[0].slice(0,60)+'…'}),el('pre',{class:'caption-pre',text:x.caption}))))):[el('tr',{},el('td',{colspan:'3',text:'Nothing yet.'}))]));
}

(async()=>{
  const s=await guard('lo');if(!s)return;state.me=s;
  try{
    await loadProfile();setTemplates();
    await loadFonts();
    [assets.logo,assets.head]=await Promise.all([loadImage('/images/summit-logo.svg'),loadImage(state.profile.photo)]);
    await Promise.all([loadLibrary(),loadHistory()]);
  }catch(err){say('draft-state',err.message);}
})();
