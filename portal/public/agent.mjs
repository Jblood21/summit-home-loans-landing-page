import {$,el,api,guard,session,when} from './portal.mjs';

const s=await guard('agent');
if(s){
  const say=(id,msg,kind='error')=>{const n=$(id);n.textContent=msg;n.className='status '+(msg?kind:'');};
  async function drawPackets(){
    const {packets}=await api('/api/packets');
    const body=$('packets');
    if(!packets.length){body.replaceChildren(el('tr',{},el('td',{colspan:'4',text:'No saved packets yet. Open the appraisal prep tool and choose “Save to my account”.'})));return;}
    body.replaceChildren(...packets.map(p=>el('tr',{},
      el('td',{},el('a',{href:'/agent/appraisal-prep/?packet='+p.id,text:p.title})),
      el('td',{text:p.role==='buyer'?'Buyer’s agent':'Listing agent'}),
      el('td',{text:when(p.updatedAt)}),
      el('td',{},el('div',{class:'actions'},
        el('button',{type:'button',class:'danger','aria-label':'Delete '+p.title,text:'Delete',onclick:async()=>{
          if(!confirm('Delete “'+p.title+'”? This can’t be undone.'))return;
          try{await api('/api/packets/'+p.id+'?action=delete',{method:'POST',body:{}});say('packets-status','Deleted.','ok');drawPackets();}
          catch(e){say('packets-status',e.message);}
        }})))
    )));
  }
  drawPackets().catch(e=>say('packets-status',e.message));

  // Changing or removing two-step sign-in needs the password and, when it's on, a current code.
  // The server issues a new session after each change, so the CSRF token is re-read with session().
  let mfaOn=s.user.mfa;
  const drawMfa=()=>{
    $('mfa-state').textContent=mfaOn?'Two-step sign-in is on. You’ll enter a code from your authenticator app each time you sign in.':'Two-step sign-in is off. Turning it on protects your account if your password is ever exposed.';
    $('mfa-start').textContent=mfaOn?'Move two-step sign-in to a new phone':'Set up two-step sign-in';
    $('mfa-start').classList.remove('hidden');
    $('mfa-setup').classList.add('hidden');
    $('mfa-off').classList.toggle('hidden',!mfaOn);
    for(const n of document.querySelectorAll('.mfa-old'))n.classList.toggle('hidden',!mfaOn);
  };
  drawMfa();
  $('mfa-start').addEventListener('click',async()=>{
    try{const {secret}=await api('/api/totp/setup',{method:'POST',body:{}});
      $('mfa-secret').textContent=secret.match(/.{1,4}/g).join(' ');$('mfa-setup').classList.remove('hidden');$('mfa-start').classList.add('hidden');}
    catch(e){say('mfa-status',e.message);}
  });
  const afterChange=async(f,msg)=>{f.reset();const fresh=await session();mfaOn=fresh.user.mfa;drawMfa();say('mfa-status',msg,'ok');};
  const onFail=err=>{if(err.status===401){location.replace('/');return;}say('mfa-status',err.message);};
  $('mfa').addEventListener('submit',async e=>{
    e.preventDefault();
    const f=e.target;
    try{await api('/api/totp/confirm',{method:'POST',body:{code:f.code.value.trim(),current:f.current.value,currentCode:f.currentCode.value.trim()||undefined}});
      await afterChange(f,'Two-step sign-in is on.');}
    catch(err){onFail(err);}
  });
  $('mfa-off').addEventListener('submit',async e=>{
    e.preventDefault();
    const f=e.target;
    if(!confirm('Turn off two-step sign-in? Anyone with your password could then sign in.'))return;
    try{await api('/api/totp/disable',{method:'POST',body:{current:f.current.value,currentCode:f.currentCode.value.trim()}});
      await afterChange(f,'Two-step sign-in is off.');}
    catch(err){onFail(err);}
  });
}
