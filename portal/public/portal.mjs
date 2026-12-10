// Shared helpers for the portal pages. Every write sends the same-window header and the session's CSRF token.
let csrf='';
export const $=id=>document.getElementById(id);
export function el(tag,attrs={},...kids){
  const n=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(k==='text')n.textContent=v; else if(k.startsWith('on'))n.addEventListener(k.slice(2),v); else if(v!==false&&v!=null)n.setAttribute(k,v===true?'':v);
  }
  n.append(...kids.filter(k=>k!=null));
  return n;
}
export async function api(path,{method='GET',body,form}={}){
  const headers={'X-Summit-Portal':'1'};
  if(csrf)headers['X-CSRF-Token']=csrf;
  if(body!==undefined)headers['Content-Type']='application/json';
  const res=await fetch(path,{method,headers,credentials:'same-origin',body:form??(body===undefined?undefined:JSON.stringify(body))});
  const type=res.headers.get('content-type')||'';
  const data=type.includes('json')?await res.json():null;
  if(!res.ok){const e=new Error(data?.error||'Something went wrong.');e.status=res.status;e.data=data||{};throw e;}
  return data;
}
export async function session(){
  const s=await api('/api/session');
  csrf=s.csrf||'';
  return s;
}
export async function signOut(){
  try{await api('/api/logout',{method:'POST',body:{}});}finally{location.href='/';}
}
export const when=iso=>iso?new Date(iso).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}):'—';
export const size=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
// Two-step setup: show the key, copy it, or hand it to an authenticator app on this device.
export function showKey({secret,uri}){
  $('mfa-secret').textContent=secret.match(/.{1,4}/g).join(' ');
  $('mfa-open').href=uri;
  $('mfa-copy').textContent='Copy key';
  $('mfa-copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(secret);$('mfa-copy').textContent='Copied';}
    catch{getSelection().selectAllChildren($('mfa-secret'));}
  };
}
// Signed-in pages: send people to the right place for their role and session stage.
export async function guard(role){
  const s=await session();
  if(!s.signedIn||s.stage!=='full'||s.user.role!==role){location.replace('/');return null;}
  const out=$('sign-out'); if(out)out.addEventListener('click',signOut);
  const who=$('who'); if(who)who.textContent=s.user.name;
  return s;
}
// Sends a binary body (e.g. a PNG) with the same headers as api().
export async function apiRaw(path,blob,type){
  const headers={'X-Summit-Portal':'1','Content-Type':type};
  if(csrf)headers['X-CSRF-Token']=csrf;
  const res=await fetch(path,{method:'POST',headers,credentials:'same-origin',body:blob});
  const data=(res.headers.get('content-type')||'').includes('json')?await res.json():null;
  if(!res.ok){const e=new Error(data?.error||'Something went wrong.');e.status=res.status;e.data=data||{};throw e;}
  return data;
}
