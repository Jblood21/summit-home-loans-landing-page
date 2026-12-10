// "Send to HighLevel Social Planner": designed, switched off.
//
// Built against HighLevel's API v2 (services.leadconnectorhq.com) Social Planner "Create post" endpoint. NOT
// VERIFIED: on 2026-12-08 the create-post doc page returned only its title, so the path, the body field names and
// the OAuth scope below come from HighLevel's published API v2 conventions and must be checked against the
// current docs (marketplace.gohighlevel.com → Social Planner → Create post) before this is switched on.
//
// It stays off unless all of these are set in the environment, and it never runs in tests:
//   HIGHLEVEL_SOCIAL=on                 master switch
//   HIGHLEVEL_TOKEN                     Private Integration token for Summit's own sub-account
//   HIGHLEVEL_LOCATION_ID               Summit's location (sub-account) id
//   HIGHLEVEL_PUBLIC_MEDIA_BASE         https URL where exported images are publicly hosted; HighLevel takes media
//                                       by URL, so the portal (loopback only) can't hand it a file directly
// Each LO also needs their connected social account ids (HighLevel "accountIds") saved by an admin.
export const HL_API='https://services.leadconnectorhq.com';
export const HL_VERSION='2021-07-28';

export function highLevelStatus(env=process.env){
  const need=[];
  if(env.HIGHLEVEL_SOCIAL!=='on') need.push('HIGHLEVEL_SOCIAL=on (after Alan approves)');
  for(const k of ['HIGHLEVEL_TOKEN','HIGHLEVEL_LOCATION_ID','HIGHLEVEL_PUBLIC_MEDIA_BASE']) if(!env[k]) need.push(k);
  need.push('docs check of the create-post endpoint (see portal/lib/highlevel-social.mjs)');
  // Deliberately never "on" in this build: the endpoint shape is unverified.
  return {on:false,need};
}

// The request that would be sent. Pure, so it can be reviewed and tested without a network call.
export function buildHighLevelPost({locationId,accountIds,caption,mediaUrls,scheduleDate=null,userId}){
  return {
    method:'POST',
    url:`${HL_API}/social-media-posting/${encodeURIComponent(locationId)}/posts`,
    headers:{Authorization:'Bearer <HIGHLEVEL_TOKEN>',Version:HL_VERSION,'Content-Type':'application/json',Accept:'application/json'},
    body:{accountIds,summary:caption,media:mediaUrls.map(url=>({url,type:'image/png'})),
      status:scheduleDate?'scheduled':'draft',...(scheduleDate?{scheduleDate}:{}),type:'post',...(userId?{userId}:{})},
  };
}

export async function sendToHighLevel(){
  const e=new Error('Send to HighLevel is switched off. Download the image and copy the caption instead.');
  e.off=true;throw e;
}
