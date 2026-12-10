import {$,el,api,guard,when,size} from './portal.mjs';

const s=await guard('staff');
if(s){
  const say=(id,msg,kind='error')=>{const n=$(id);n.textContent=msg;n.className='status '+(msg?kind:'');};
  const btn=(text,label,onclick,cls='')=>el('button',{type:'button',class:cls,'aria-label':label,text,onclick});

  async function drawUploads(){
    const {uploads,retentionDays}=await api('/api/staff/uploads');
    $('retention-days').textContent=retentionDays;
    const rows=$('upload-rows');
    if(!uploads.length){rows.replaceChildren(el('tr',{},el('td',{colspan:'5',text:'No uploads waiting.'})));return;}
    rows.replaceChildren(...uploads.map(u=>el('tr',{},
      el('td',{text:when(u.receivedAt)}),
      el('td',{},el('strong',{text:u.name||'—'}),el('br'),document.createTextNode([u.email,u.phone].filter(Boolean).join(' · '))),
      el('td',{text:u.loanRef||'—'}),
      el('td',{text:(u.fileName||u.type)+' · '+u.type.toUpperCase()+' · '+size(u.size)}),
      el('td',{},el('div',{class:'actions'},
        el('a',{class:'button',href:'/api/staff/uploads/'+u.id+'/download','aria-label':'Download file from '+(u.name||'uploader'),text:'Download'}),
        btn('Delete','Delete file from '+(u.name||'uploader'),async()=>{
          if(!confirm('Delete this upload? It can’t be recovered.'))return;
          try{await api('/api/staff/uploads/'+u.id+'/delete',{method:'POST',body:{}});say('uploads-status','Deleted.','ok');refresh();}
          catch(e){say('uploads-status',e.message);}
        },'danger')))
    )));
  }

  async function drawAccounts(){
    const {accounts}=await api('/api/staff/accounts');
    $('account-rows').replaceChildren(...accounts.map(a=>{
      const state=[a.disabled?'Disabled':'Active',a.locked?'locked':'',a.mustChange?'temporary password':'',a.mfa?'two-step on':'',a.license?'license '+a.license.state+' '+a.license.number+(a.license.checkedAt?' (checked)':' (not checked)'):'',a.tools?.highLevel.ready?'HighLevel ready':'',a.tools?.touradoor.ready?'Touradoor ready':''].filter(Boolean).join(', ');
      const act=(path,done,confirmText)=>async()=>{
        if(confirmText&&!confirm(confirmText))return;
        try{const r=await api('/api/staff/accounts/'+a.id+'/'+path,{method:'POST',body:{}});
          if(r.tempPassword)showTemp(a.email,r.tempPassword);
          say('accounts-status',done,'ok');drawAccounts();drawAudit();}
        catch(e){say('accounts-status',e.message);}
      };
      const self=a.id===s.user.id;
      return el('tr',{},el('td',{text:a.name}),el('td',{text:a.email}),el('td',{text:a.role==='staff'?'Summit team':'Agent'}),
        el('td',{text:state}),el('td',{text:when(a.lastLoginAt)}),
        el('td',{},el('div',{class:'actions'},
          self?null:btn('Reset password','Reset password for '+a.name,act('reset-password','Password reset. Give the temporary password to the person directly.','Reset '+a.name+'’s password? They’ll be signed out.')),
          a.license&&!a.license.checkedAt?btn('License checked','License checked for '+a.name,act('license-checked','Marked as checked.')):null,
          a.tools?btn('Tools','Tools for '+a.name,()=>openTools(a)):null,
          a.locked?btn('Unlock','Unlock '+a.name,act('unlock','Unlocked.')):null,
          !self&&a.mfa?btn('Reset two-step','Reset two-step sign-in for '+a.name,act('reset-mfa','Two-step sign-in reset.','Turn off '+a.name+'’s two-step sign-in? Do this only after confirming who they are.')):null,
          !self?btn(a.disabled?'Enable':'Disable',(a.disabled?'Enable ':'Disable ')+a.name,act(a.disabled?'enable':'disable',a.disabled?'Enabled.':'Disabled and signed out.'),a.disabled?'':'danger'):null)));
    }));
  }
  const tf=$('tools-form');
  let toolsFor='';
  const closeTools=()=>{toolsFor='';tf.reset();tf.classList.add('hidden');};
  function openTools(a){
    toolsFor=a.id;$('tools-who').textContent=a.name;
    tf.highLevel.value=a.tools.highLevel.ready?'ready':'';tf.highLevelLocationId.value=a.tools.highLevel.locationId;tf.touradoor.value=a.tools.touradoor.ready?'ready':'';
    tf.highLevelLocationId.removeAttribute('aria-invalid');say('tools-status','');say('accounts-status','');
    tf.classList.remove('hidden');$('h-tools-form').focus();
  }
  $('tools-cancel').addEventListener('click',closeTools);
  tf.addEventListener('submit',async e=>{
    e.preventDefault();
    const who=$('tools-who').textContent;
    tf.highLevelLocationId.removeAttribute('aria-invalid');
    try{
      await api('/api/staff/accounts/'+toolsFor+'/tools',{method:'POST',body:{highLevelReady:tf.highLevel.value==='ready',highLevelLocationId:tf.highLevelLocationId.value,touradoorReady:tf.touradoor.value==='ready'}});
      closeTools();say('accounts-status','Tools saved for '+who+'.','ok');drawAccounts();drawAudit();
    }catch(err){
      say('tools-status',err.message);
      if(err.data?.field){const f=tf.elements[err.data.field];f.setAttribute('aria-invalid','true');f.setAttribute('aria-describedby','tools-status');f.focus();}
    }
  });
  function showTemp(who,pass){$('temp-who').textContent=who;$('temp-pass').textContent=pass;$('temp-box').classList.remove('hidden');}

  async function drawAudit(){
    const {entries,chainOk}=await api('/api/staff/audit');
    $('chain').textContent=chainOk?'The log’s integrity check passed: no entry has been changed or removed.':'Warning: the log’s integrity check failed. An entry may have been changed or removed.';
    $('audit-rows').replaceChildren(...entries.slice(0,200).map(e=>el('tr',{},
      el('td',{text:when(e.at)}),el('td',{text:e.actor}),el('td',{text:e.action}),el('td',{text:e.target?e.target.slice(0,8):''}),el('td',{text:e.detail}))));
  }
  const refresh=()=>{drawUploads().catch(e=>say('uploads-status',e.message));drawAudit().catch(()=>{});};

  $('new-account').addEventListener('submit',async e=>{
    e.preventDefault();
    const f=e.target;
    try{const r=await api('/api/staff/accounts',{method:'POST',body:{name:f.name.value,email:f.email.value,role:f.role.value}});
      showTemp(r.user.email,r.tempPassword);f.reset();say('accounts-status','Account added.','ok');drawAccounts();drawAudit();}
    catch(err){say('accounts-status',err.message);}
  });
  const drawPurge=r=>{
    $('purge-list').replaceChildren(...r.due.map(d=>el('li',{text:d.id.slice(0,8)+' · received '+when(d.receivedAt)})));
    say('purge-status',(r.dryRun?'Due for deletion: ':'Deleted: ')+r.due.length+'.','ok');
  };
  $('purge-check').addEventListener('click',async()=>{try{drawPurge(await api('/api/staff/purge'));}catch(e){say('purge-status',e.message);}});
  $('purge-run').addEventListener('click',async()=>{
    if(!confirm('Delete every upload past the retention period now?'))return;
    try{drawPurge(await api('/api/staff/purge',{method:'POST',body:{}}));refresh();}catch(e){say('purge-status',e.message);}
  });
  refresh();drawAccounts().catch(e=>say('accounts-status',e.message));
}
