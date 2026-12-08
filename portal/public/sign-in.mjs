import {$,api,session} from './portal.mjs';

const steps=['step-sign-in','step-password','step-mfa'];
const show=id=>{for(const s of steps)$(s).classList.toggle('hidden',s!==id);$(id).querySelector('h1').focus?.();};
const say=(id,msg,kind='error')=>{const n=$(id);n.textContent=msg;n.className='status '+(msg?kind:'');};

async function route(){
  const s=await session();
  if(!s.signedIn){show('step-sign-in');return;}
  if(s.stage==='password'){$('password-code-row').classList.toggle('hidden',!s.user.mfa);show('step-password');return;}
  if(s.stage==='mfa'){
    show('step-mfa');
    const {secret}=await api('/api/totp/setup',{method:'POST',body:{}});
    $('mfa-secret').textContent=secret.match(/.{1,4}/g).join(' ');
    return;
  }
  location.replace(s.user.role==='staff'?'/staff/':'/agent/');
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
$('password').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target;
  try{await api('/api/password',{method:'POST',body:{current:f.current.value,next:f.next.value,currentCode:f.currentCode.value.trim()||undefined}});f.reset();await route();}
  catch(err){say('password-status',err.message);}
});
$('mfa').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target;
  try{await api('/api/totp/confirm',{method:'POST',body:{code:f.code.value.trim(),current:f.current.value}});f.reset();await route();}
  catch(err){say('mfa-status',err.message);}
});
for(const s of steps)$(s).querySelector('h1').tabIndex=-1;
route().catch(()=>say('sign-in-status','The portal isn’t responding. Try again in a moment.'));
