import {$,api,session,showKey} from './portal.mjs';

const steps=['step-sign-in','step-sign-up','step-forgot','step-sent','step-set-password','step-password','step-mfa'];
let linkToken='';
const show=id=>{for(const s of steps)$(s).classList.toggle('hidden',s!==id);const h=$(id).querySelector('h1');document.title=h.textContent+' | Summit Home Loans portal';h.focus();};
const say=(id,msg,kind='error')=>{const n=$(id);n.textContent=msg;n.className='status '+(msg?kind:'');};

// Agent forms: one request at a time, and an error points at the field it's about.
function agentForm(id,run){
  const f=$(id), status=id+'-status', button=f.querySelector('button[type=submit]'), label=button.textContent;
  f.addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');e.target.removeAttribute('aria-describedby');});
  f.addEventListener('submit',async e=>{
    e.preventDefault();
    if(button.disabled)return;
    button.disabled=true;button.textContent=id==='sign-up'||id==='forgot'?'Sending…':'Saving…';say(status,'');f.append($(status));
    let field;
    try{await run(f);}
    catch(err){say(status,err.message);field=f.elements[err.data?.field];}
    finally{button.disabled=false;button.textContent=label;}
    if(field){field.closest('label').after($(status));field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',status);field.focus();}
  });
}

async function route(){
  const s=await session();
  const f=s.features||{};
  $('local-note').classList.toggle('hidden',!f.local);
  $('upload-link').classList.toggle('hidden',!f.upload);
  $('self-service').classList.toggle('hidden',!f.signUp);
  $('call-us').classList.toggle('hidden',!!f.signUp);
  const hash=location.hash.slice(1);
  if(f.signUp&&hash.startsWith('set-password=')){
    linkToken=hash.slice('set-password='.length);
    history.replaceState(null,'',location.pathname); // keep the link's code out of the address bar and history
    show('step-set-password');return;
  }
  if(hash==='closed'&&!s.signedIn){
    history.replaceState(null,'',location.pathname);
    show('step-sign-in');say('sign-in-status','Your account is closed and your saved packets are deleted.','ok');return;
  }
  if(!s.signedIn){show(f.signUp&&hash==='sign-up'?'step-sign-up':f.signUp&&hash==='forgot'?'step-forgot':'step-sign-in');return;}
  if(s.stage==='password'){$('password-code-row').classList.toggle('hidden',!s.user.mfa);show('step-password');return;}
  if(s.stage==='mfa'){
    show('step-mfa');
    showKey(await api('/api/totp/setup',{method:'POST',body:{}}));
    return;
  }
  location.replace({staff:'/staff/',lo:'/lo/',admin:'/lo-admin/'}[s.user.role]||'/agent/');
}

$('sign-in').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target;
  if(!f.email.value||!f.password.value){say('sign-in-status','Enter your email and password.');return;}
  say('sign-in-status','Signing in…','ok');
  try{
    await api('/api/login',{method:'POST',body:{email:f.email.value,password:f.password.value,code:f.code.value||undefined}});
    f.password.value='';f.code.value='';
    await route();
  }catch(err){
    if(err.data?.needCode){$('code-row').classList.remove('hidden');f.code.focus();}
    say('sign-in-status',err.message);
  }
});
const sent=text=>{$('sent-text').textContent=text;history.replaceState(null,'',location.pathname);show('step-sent');};
agentForm('sign-up',async f=>{
  const email=f.email.value.trim();
  await api('/api/agent/sign-up',{method:'POST',body:{name:f.name.value,email,license:f.license.value,licenseState:f.licenseState.value,agree:f.agree.checked,website:f.website.value}});
  f.reset();
  sent('Look for a message from Summit at '+email+'. If you’re new, its link works for 24 hours. If you already have an account, it’ll tell you how to sign in.');
});
agentForm('forgot',async f=>{
  const email=f.email.value.trim();
  await api('/api/agent/forgot',{method:'POST',body:{email}});
  f.reset();
  sent('If there’s an agent account for '+email+', a link to choose a new password is on its way.');
});
agentForm('set-password',async f=>{
  const r=await api('/api/agent/set-password',{method:'POST',body:{token:linkToken,password:f.password.value}});
  linkToken='';f.reset();
  show('step-sign-in');
  say('sign-in-status',r.created?'Your password is saved. Sign in, then connect your authenticator app.':'You’ve changed your password. Sign in with the new one.','ok');
});
$('password').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target;
  try{await api('/api/password',{method:'POST',body:{current:f.current.value,next:f.next.value,currentCode:f.currentCode.value.trim()||undefined}});f.reset();await route();}
  catch(err){say('password-status',err.message);}
});
agentForm('mfa',async f=>{
  await api('/api/totp/confirm',{method:'POST',body:{code:f.code.value.trim(),current:f.current.value}});
  f.reset();await route();
});
for(const s of steps)$(s).querySelector('h1').tabIndex=-1;
const start=()=>route().catch(()=>{show('step-sign-in');say('sign-in-status','The portal isn’t responding. Try again in a moment.');});
window.addEventListener('hashchange',start);
start();
