// "Save to my account" panel for the appraisal prep tool, shown only inside the signed-in agent portal.
import {appraisalPrepApi,cleanSnapshot} from '/realtors/appraisal-prep/appraisal-prep.mjs';
import {el,api,session} from '/portal-assets/portal.mjs';

const anchor=document.querySelector('.ap-store');
const s=await session();
if(anchor&&appraisalPrepApi&&s.signedIn&&s.stage==='full'){
  let currentId=new URLSearchParams(location.search).get('packet')||'';
  const status=el('p',{class:'status',role:'status','aria-live':'polite'});
  const say=(msg,kind='ok')=>{status.textContent=msg;status.className='status '+kind;};
  const saveBtn=el('button',{type:'button',class:'ap-primary',text:'Save to my account'});
  const newBtn=el('button',{type:'button',class:'ap-quiet',text:'Save as a new packet'});
  const panel=el('div',{class:'ap-account'},
    el('p',{},el('strong',{text:'Signed in as '+s.user.name+'. '}),'Packets you save here stay in your Summit account. Other agents can’t see them. ',el('a',{href:'/agent/',text:'Back to your account'})),
    el('div',{class:'ap-store-actions'},saveBtn,newBtn),status);
  anchor.before(panel);

  const save=async asNew=>{
    const snapshot=appraisalPrepApi.read();
    try{
      const r=await api('/api/packets',{method:'POST',body:{snapshot,id:asNew?undefined:(currentId||undefined)}});
      currentId=r.packet.id;
      history.replaceState(null,'','?packet='+currentId);
      say('Saved to your account as “'+r.packet.title+'”.');
    }catch(e){say(e.status===401||e.status===403?'You’ve been signed out. Choose “Save on this device” below, then sign in again, open this tool and choose “Resume saved copy.”':e.message,'error');}
  };
  saveBtn.addEventListener('click',()=>save(false));
  newBtn.addEventListener('click',()=>save(true));

  // Filling in a packet counts as activity, so a long one doesn't sign the agent out before saving.
  let pinged=Date.now();
  document.addEventListener('input',()=>{if(Date.now()-pinged>60*1000){pinged=Date.now();session().catch(()=>{});}});

  if(currentId){
    try{
      const {packet}=await api('/api/packets/'+encodeURIComponent(currentId));
      const snap=cleanSnapshot(packet.snapshot);
      if(snap){appraisalPrepApi.write(snap);say('Opened “'+packet.title+'” from your account.');}
    }catch(e){currentId='';say('That saved packet couldn’t be opened.','error');}
  }
}
