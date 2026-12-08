import {$,el,api,guard,when} from './portal.mjs';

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

  const mfaOn=s.user.mfa;
  $('mfa-state').textContent=mfaOn?'Two-step sign-in is on. You’ll enter a code from your authenticator app each time you sign in.':'Two-step sign-in is off. Turning it on protects your account if your password is ever exposed.';
  $('mfa-start').classList.toggle('hidden',mfaOn);
  $('mfa-start').addEventListener('click',async()=>{
    try{const {secret}=await api('/api/totp/setup',{method:'POST',body:{}});
      $('mfa-secret').textContent=secret.match(/.{1,4}/g).join(' ');$('mfa-setup').classList.remove('hidden');$('mfa-start').classList.add('hidden');}
    catch(e){say('mfa-status',e.message);}
  });
  $('mfa').addEventListener('submit',async e=>{
    e.preventDefault();
    try{await api('/api/totp/confirm',{method:'POST',body:{code:e.target.code.value.trim()}});
      $('mfa-setup').classList.add('hidden');$('mfa-state').textContent='Two-step sign-in is on.';say('mfa-status','Two-step sign-in is on.','ok');}
    catch(err){say('mfa-status',err.message);}
  });
}
