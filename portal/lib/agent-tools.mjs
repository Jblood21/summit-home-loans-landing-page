// The tools an agent sees after signing in (docs/portal/agent-accounts.md).
// Staff set HighLevel and Touradoor access per agent on /staff/. Only a status and the HighLevel sub-account ID are stored:
// no passwords, tokens or web addresses. Access never depends on referrals, and referrals aren't recorded
// (policy-notes C1, 12 CFR 1024.14).
export const LOANBASECAMP_URL='https://loanbasecamp.com/login';
export const TOURADOOR_URL='https://www.touradoor.com/admin';
export const HIGHLEVEL_APP='https://app.gohighlevel.com'; // override with AGENT_HIGHLEVEL_ORIGIN for a white-label address
export const SUMMIT_LOCATION_ID='WvPLbWQpIrQr553xnGHx'; // Summit's own sub-account (docs/alan-decisions.md). Never an agent's.

const LOCATION_ID=/^[A-Za-z0-9]{20}$/;

export function createAgentTools({HttpError,loadAccounts,updateUser,audit,highLevelOrigin=HIGHLEVEL_APP,summitLocationIds=[]}){
  if(!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(highLevelOrigin)) throw new Error('AGENT_HIGHLEVEL_ORIGIN must be an https address with no path.');
  const summitIds=new Set([SUMMIT_LOCATION_ID,...summitLocationIds]);
  const usable=id=>typeof id==='string'&&LOCATION_ID.test(id)&&!summitIds.has(id);
  const settings=u=>({highLevel:{ready:u.tools?.highLevel?.ready===true,locationId:u.tools?.highLevel?.locationId||''},touradoor:{ready:u.tools?.touradoor?.ready===true}});

  // What the signed-in agent gets: links for the tools that are ready, nothing about the others.
  function links(u){
    const t=settings(u);
    return {loanBaseCamp:LOANBASECAMP_URL,
      ...(t.touradoor.ready?{touradoor:TOURADOOR_URL}:{}),
      ...(t.highLevel.ready&&usable(t.highLevel.locationId)?{highLevel:highLevelOrigin+'/v2/location/'+t.highLevel.locationId+'/dashboard'}:{})};
  }

  function save(id,b,{actor,ip}){
    if(typeof b?.highLevelReady!=='boolean'||typeof b?.touradoorReady!=='boolean') throw new HttpError('Choose “Not set up” or “Ready” for each tool.');
    const locationId=typeof b.highLevelLocationId==='string'?b.highLevelLocationId.trim():'';
    const bad=m=>new HttpError(m,400,{field:'highLevelLocationId'});
    if(b.highLevelReady&&!locationId) throw bad('Enter the agent’s HighLevel sub-account ID before you mark HighLevel ready.');
    if(locationId&&!LOCATION_ID.test(locationId)) throw bad('Enter only the sub-account ID: 20 letters and numbers, not a web address.');
    if(summitIds.has(locationId)) throw bad('That’s Summit’s own sub-account. Enter the agent’s.');
    if(locationId&&loadAccounts().users.some(u=>u.id!==id&&u.tools?.highLevel?.locationId===locationId)) throw bad('Another agent’s account already has that sub-account ID.');
    let before;
    const user=updateUser(id,u=>{
      if(u.role!=='agent') throw new HttpError('Tools are set for agent accounts only.');
      before=settings(u);
      u.tools={highLevel:{ready:b.highLevelReady,locationId},touradoor:{ready:b.touradoorReady}};
    });
    const after=settings(user), word=x=>x.ready?'ready':'not set up', changes=[];
    if(before.highLevel.ready!==after.highLevel.ready) changes.push('HighLevel '+word(after.highLevel));
    if(before.highLevel.locationId!==after.highLevel.locationId) changes.push('HighLevel sub-account ID '+(!after.highLevel.locationId?'removed':before.highLevel.locationId?'changed':'added'));
    if(before.touradoor.ready!==after.touradoor.ready) changes.push('Touradoor '+word(after.touradoor));
    if(changes.length) audit({actor,action:'account.tools',target:id,detail:changes.join('; '),ip});
    return after;
  }
  return {settings,links,save};
}
