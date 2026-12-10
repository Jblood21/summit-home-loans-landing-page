// Agent (Realtor) self-service accounts: sign-up, email confirmation, password reset, closing an account and
// clean-up of unused accounts. Design and go-live steps: docs/portal/agent-accounts.md.
//
// Off unless AGENT_ACCOUNTS_ENABLED=true in the portal's environment. Nobody picks a password until they open the
// emailed link, so a stranger can't set up an account, or its password, for someone else's email address.
import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import {existsSync,unlinkSync} from 'node:fs';
import {token,sha256,safeEqual,passwordProblem,hashPassword} from './security.mjs';

const MIN=60_000, HOUR=60*MIN, DAY=24*HOUR;
export const SIGN_UP_LINK_MS=24*HOUR;
export const RESET_LINK_MS=HOUR;
export const UNUSED_DAYS=730;
// What the agent agreed to. Change it whenever the checkbox (portal/public/index.html), the Terms or the Privacy Policy change.
export const TERMS_VERSION='agent-terms-2026-12-09';
export const STATES=('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND '
  +'OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY').split(' ');

const PHONE='801-855-8535';
const SIGN_OFF='\n\nQuestions? Call Summit at '+PHONE+'.\n\nSummit Home Loans LLC, Company NMLS #1790749\n375 N Main St, Suite 201, Kaysville, UT 84037';
export const MESSAGES={
  confirm:link=>({subject:'Finish setting up your Summit agent account',
    text:'Open this link to choose a password and finish setting up your Summit agent account. It works once, for the next 24 hours.\n\n'+link
      +'\n\nIf you didn’t ask for an account, ignore this email and no account will be made.'+SIGN_OFF}),
  reset:link=>({subject:'Reset your Summit agent account password',
    text:'Open this link to choose a new password. It works once, for the next hour.\n\n'+link
      +'\n\nIf you didn’t ask for this, ignore this email. Your password hasn’t changed.'+SIGN_OFF}),
  exists:link=>({subject:'You already have a Summit account',
    text:'Someone asked to set up a Summit agent account with this email address, but there’s already an account for it. Sign in with the link below. If you’ve forgotten your password, choose “Forgot your password?” on that page.\n\n'+link
      +'\n\nIf that wasn’t you, you don’t need to do anything.'+SIGN_OFF}),
};

export function createAgentAccounts({HttpError,readJsonBody,readJson,writeFileAtomic,audit,clean,EMAIL,limiter,
  loadAccounts,saveAccounts,updateUser,createUser,endUserSessions,throttleClear,packetFile,
  enabled,mailer,now,dataDir,scryptN,perIpPerHour=40,perEmailPerHour=3}){
  const linksFile=join(dataDir,'agent-links.json'); // sign-ups waiting for confirmation, and reset links. Token hashes only.
  const nowMs=()=>now().getTime();
  const ipLimit=limiter(now,{max:perIpPerHour,windowMs:HOUR});
  const emailLimit=limiter(now,{max:perEmailPerHour,windowMs:HOUR});
  const tokenHash=t=>sha256('agent-link:'+t).toString('hex');
  const loadLinks=()=>readJson(linksFile,[]).filter(l=>l.expires>nowMs());
  const saveLinks=list=>writeFileAtomic(linksFile,JSON.stringify(list,null,2));
  // One live link per email: asking again replaces the earlier one.
  function newLink(entry,ms){
    const t=token();
    saveLinks([...loadLinks().filter(l=>l.email!==entry.email),{...entry,hash:tokenHash(t),expires:nowMs()+ms}]);
    return t;
  }
  const dropLinks=email=>saveLinks(loadLinks().filter(l=>l.email!==email));

  // Mail goes out after the reply, so the response time doesn't show whether an account exists.
  const sending=new Set();
  function mail(to,name,message){
    const job=Promise.resolve().then(()=>mailer({to,name,...message}))
      .catch(e=>audit({actor:'system',action:'mail.fail',detail:String(e?.code||e?.name||'Error').slice(0,60)}))
      .finally(()=>sending.delete(job));
    sending.add(job);
  }

  function removeAgent(user,{actor,detail,ip=''}){
    const a=loadAccounts();
    a.users=a.users.filter(u=>u.id!==user.id);
    saveAccounts(a);
    const f=packetFile(user.id);
    if(existsSync(f)) unlinkSync(f);
    dropLinks(user.email);
    endUserSessions(user.id);
    throttleClear(user.email);
    audit({actor,action:'account.close',target:user.id,detail,ip});
  }

  // Runs with the hourly purge: expired links go, and so do agent accounts nobody has signed in to for two years.
  function purgeAgents({dryRun=true}={}){
    const cutoff=nowMs()-UNUSED_DAYS*DAY;
    const due=loadAccounts().users.filter(u=>u.role==='agent'&&Date.parse(u.lastLoginAt||u.createdAt)<cutoff);
    if(!dryRun){
      for(const u of due) removeAgent(u,{actor:'system',detail:'unused for '+UNUSED_DAYS+' days'});
      if(existsSync(linksFile)&&readJson(linksFile,[]).length!==loadLinks().length) saveLinks(loadLinks());
    }
    return {dryRun,due:due.map(u=>u.id)};
  }

  async function handle({req,path,origin,send,ip,need,checkPassword,checkCurrentCode,clearCookie}){
    if(req.method!=='POST') return false;

    // Closing an account works for anyone who has one, even while sign-up is switched off.
    if(path==='/api/agent/close'){
      const s=need('agent');
      const b=await readJsonBody(req);
      await checkPassword(b);
      checkCurrentCode(b);
      removeAgent(s.user,{actor:'agent',detail:'closed by the account holder',ip});
      clearCookie();
      send(200,{ok:true});return true;
    }

    if(!['/api/agent/sign-up','/api/agent/forgot','/api/agent/set-password'].includes(path)) return false;
    if(!enabled) throw new HttpError('Online sign-up and password reset are switched off. Call Summit at '+PHONE+'.',503,{code:'disabled'});
    if(!ipLimit(ip)) throw new HttpError('Too many tries from this connection. Wait an hour, or call Summit at '+PHONE+'.',429);
    const b=await readJsonBody(req);

    if(path==='/api/agent/sign-up'){
      if(b?.website){send(200,{ok:true});return true;} // honeypot: bots fill hidden fields
      const name=clean(b?.name,100), email=clean(b?.email,200).toLowerCase();
      const license=clean(b?.license,30).toUpperCase(), state=clean(b?.licenseState,2).toUpperCase();
      if(!name) throw new HttpError('Enter your name.',400,{field:'name'});
      if(!EMAIL.test(email)) throw new HttpError('Enter an email address like name@example.com.',400,{field:'email'});
      if(!/^(?=.*\d)[A-Z0-9][A-Z0-9 .-]{2,29}$/.test(license)) throw new HttpError('Enter your real estate license number.',400,{field:'license'});
      if(!STATES.includes(state)) throw new HttpError('Choose the state that issued your license.',400,{field:'licenseState'});
      if(b.agree!==true) throw new HttpError('Check the box to agree to the Terms and Conditions and Privacy Policy.',400,{field:'agree'});
      // The reply is the same whether or not the email already has an account.
      if(emailLimit(email)){
        if(loadAccounts().users.some(u=>u.email===email)) mail(email,name,MESSAGES.exists(origin+'/'));
        else{
          const t=newLink({kind:'sign-up',email,name,license:{number:license,state},terms:{version:TERMS_VERSION,at:now().toISOString()}},SIGN_UP_LINK_MS);
          mail(email,name,MESSAGES.confirm(origin+'/#set-password='+t));
        }
      }
      audit({actor:'public',action:'agent.sign-up',ip});
      send(200,{ok:true});return true;
    }

    if(path==='/api/agent/forgot'){
      const email=clean(b?.email,200).toLowerCase();
      if(!EMAIL.test(email)) throw new HttpError('Enter an email address like name@example.com.',400,{field:'email'});
      if(emailLimit(email)){
        // Agents only. Summit team passwords are still reset by another team member.
        const user=loadAccounts().users.find(u=>u.email===email&&u.role==='agent'&&!u.disabled);
        const waiting=!user&&loadLinks().find(l=>l.email===email&&l.kind==='sign-up');
        if(user) mail(email,user.name,MESSAGES.reset(origin+'/#set-password='+newLink({kind:'reset',email,userId:user.id},RESET_LINK_MS)));
        else if(waiting){
          const {hash,expires,...entry}=waiting;
          mail(email,entry.name,MESSAGES.confirm(origin+'/#set-password='+newLink(entry,SIGN_UP_LINK_MS)));
        }
      }
      audit({actor:'public',action:'agent.forgot',ip});
      send(200,{ok:true});return true;
    }

    // Set a password from an emailed link: finishes a sign-up or a reset.
    const hash=tokenHash(typeof b?.token==='string'?b.token:'');
    const find=()=>loadLinks().find(l=>safeEqual(l.hash,hash));
    const expired=()=>new HttpError('That link has expired or was already used. Sign up again if you’re new, or reset your password.',400,{code:'link'});
    let link=find();
    if(!link) throw expired();
    const problem=passwordProblem(b?.password,link.email);
    if(problem) throw new HttpError(problem,400,{field:'password'});
    const passwordHash=await hashPassword(b.password,{N:scryptN});
    link=find(); // hashing takes a moment; the same link sent twice must only work once
    if(!link) throw expired();
    dropLinks(link.email);
    if(link.kind==='sign-up'){
      await createUser({email:link.email,name:link.name,role:'agent',passwordHash,by:'self sign-up',
        extra:{license:{...link.license,checkedAt:null},terms:link.terms}});
      send(200,{ok:true,created:true});return true;
    }
    const user=loadAccounts().users.find(u=>u.id===link.userId&&u.role==='agent'&&!u.disabled);
    if(!user) throw expired();
    updateUser(user.id,u=>{u.hash=passwordHash;u.mustChange=false;u.failed=0;u.lockedUntil=0;});
    throttleClear(user.email);
    endUserSessions(user.id); // two-step sign-in, when it's on, is still asked for at the next sign-in
    audit({actor:'agent',action:'password.reset',target:user.id,ip});
    send(200,{ok:true,created:false});return true;
  }

  return {handle,purgeAgents,mailIdle:async()=>{while(sending.size) await Promise.all(sending);}};
}

// ---- Mail ----
// Local: each message is saved as a text file in <dataDir>/outbox and handed to onMessage. Nothing is sent.
export function outboxMailer({dataDir,writeFileAtomic,now,onMessage=()=>{}}){
  return async m=>{
    writeFileAtomic(join(dataDir,'outbox',now().getTime()+'-'+randomBytes(4).toString('hex')+'.txt'),
      'To: '+m.to+'\nSubject: '+m.subject+'\n\n'+m.text+'\n');
    onMessage(m);
  };
}

// Live: Summit's own HighLevel sub-account. Finds or creates the contact (no tags, so no workflow starts), then sends
// one email. Endpoints checked 2026-12-09 at marketplace.gohighlevel.com/docs/ghl: contacts/upsert-contact and
// conversations/send-a-new-message (scopes contacts.write and conversations/message.write). Not yet run against
// the real account: send one to a test address before go-live.
export function highLevelMailer({env,fetchImpl=fetch}){
  for(const k of ['HIGHLEVEL_TOKEN','HIGHLEVEL_LOCATION_ID','AGENT_MAIL_FROM']) if(!env[k]) throw new Error('Agent account email needs '+k+'.');
  const post=async(path,body)=>{
    const r=await fetchImpl('https://services.leadconnectorhq.com'+path,{method:'POST',body:JSON.stringify(body),signal:AbortSignal.timeout(15_000),
      headers:{authorization:'Bearer '+env.HIGHLEVEL_TOKEN,version:env.HIGHLEVEL_API_VERSION||'v3','content-type':'application/json',accept:'application/json'}});
    if(!r.ok) throw Object.assign(new Error('HighLevel refused the request.'),{code:'highlevel '+path.split('/')[1]+' '+r.status});
    return r.json();
  };
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  return async m=>{
    const c=await post('/contacts/upsert',{locationId:env.HIGHLEVEL_LOCATION_ID,email:m.to,source:'summithomeloans.com / Agent account'});
    if(!c?.contact?.id) throw Object.assign(new Error('No contact id.'),{code:'highlevel no contact'});
    const html=m.text.split('\n\n').map(p=>'<p>'+esc(p).replace(/https?:\/\/\S+/g,u=>'<a href="'+u+'">'+u+'</a>').replace(/\n/g,'<br>')+'</p>').join('');
    await post('/conversations/messages',{type:'Email',contactId:c.contact.id,status:'pending',subject:m.subject,html,message:m.text,
      emailFrom:env.AGENT_MAIL_FROM,emailTo:m.to});
  };
}
