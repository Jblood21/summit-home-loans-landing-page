import {$,api,size} from './portal.mjs';

const MAX=15*1024*1024, OK=/\.(pdf|jpe?g|png|heic|heif)$/i;
const form=$('upload'), status=$('upload-status');
const say=(msg,kind='error')=>{status.textContent=msg;status.className='status '+(msg?kind:'');};

form.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=form.elements, file=f.file.files[0];
  if(!f.name.value.trim()){say('Enter your name.');f.name.focus();return;}
  if(!f.email.value.trim()&&!f.phone.value.trim()){say('Enter an email address or phone number.');f.email.focus();return;}
  if(!file){say('Choose a file to send.');f.file.focus();return;}
  if(!OK.test(file.name)){say('Choose a PDF, JPG, PNG or HEIC file.');f.file.focus();return;}
  if(file.size>MAX){say('That file is '+size(file.size)+'. The limit is 15 MB.');f.file.focus();return;}
  if(!f.consent.checked){say('Check the box to confirm you want Summit to receive this document.');f.consent.focus();return;}
  const button=form.querySelector('button[type=submit]');
  button.disabled=true;say('Sending…','ok');
  try{
    const r=await api('/api/uploads',{method:'POST',form:new FormData(form)});
    form.reset();
    say('Received. Your confirmation code is '+r.reference+'. Summit will be in touch if anything else is needed.','ok');
  }catch(err){say(err.message);}
  finally{button.disabled=false;}
});
