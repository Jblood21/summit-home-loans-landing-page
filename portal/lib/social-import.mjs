// Imports Alan's posts into the content library from Instagram, a Facebook Page and a YouTube channel.
// Switched off: a source runs only when its tokens are in the environment AND LO_SOCIAL_IMPORT=on.
// dryRun returns what would be added and writes nothing. Written against the documented APIs (checked
// 2026-12-08): Instagram Graph API GET /{ig-user-id}/media; Graph API GET /{page-id}/feed; YouTube Data API v3
// channels.list (contentDetails) and playlistItems.list (snippet,contentDetails).
//
// Environment:
//   LO_SOCIAL_IMPORT=on            master switch (anything else = off)
//   META_GRAPH_VERSION             default v27.0
//   IG_USER_ID, IG_ACCESS_TOKEN    Instagram professional account id and a user access token
//                                  (instagram_basic + pages_read_engagement or pages_show_list)
//   FB_PAGE_ID, FB_PAGE_TOKEN      Facebook Page id and a Page access token (pages_read_engagement, pages_read_user_content)
//   YOUTUBE_CHANNEL_ID, YOUTUBE_API_KEY   channel id and a YouTube Data API key
import {stripJpegMetadata,isJpeg,jpegSize} from './image.mjs';

export const SOURCES={
  instagram:{label:'Instagram',env:['IG_USER_ID','IG_ACCESS_TOKEN']},
  facebook:{label:'Facebook Page',env:['FB_PAGE_ID','FB_PAGE_TOKEN']},
  youtube:{label:'YouTube channel',env:['YOUTUBE_CHANNEL_ID','YOUTUBE_API_KEY']},
};
// Thumbnails are fetched only from these hosts (and their subdomains).
export const THUMB_HOSTS=['cdninstagram.com','fbcdn.net','ytimg.com','ggpht.com'];

export function importStatus(env=process.env){
  const master=env.LO_SOCIAL_IMPORT==='on';
  return Object.fromEntries(Object.entries(SOURCES).map(([k,s])=>{
    const missing=s.env.filter(n=>!env[n]);
    return [k,{label:s.label,on:master&&!missing.length,need:[...(master?[]:['LO_SOCIAL_IMPORT=on']),...missing]}];
  }));
}

const clip=(s,n)=>String(s??'').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,' ').trim().slice(0,n);
const firstLine=s=>clip(String(s??'').split('\n')[0],90);
async function getJson(fetchImpl,url){
  const r=await fetchImpl(url,{headers:{accept:'application/json'},signal:AbortSignal.timeout(20_000)});
  const data=await r.json().catch(()=>null);
  if(!r.ok) throw new Error('The '+new URL(url).hostname+' API returned '+r.status+(data?.error?.message?': '+clip(data.error.message,160):'')+'.');
  return data;
}

// Each normaliser turns one API item into a library post (minus the stored thumbnail).
export const normalize={
  instagram:m=>({source:'instagram',sourceId:String(m.id),platform:'Instagram',
    mediaType:m.media_type==='VIDEO'?'video':m.media_type==='CAROUSEL_ALBUM'?'carousel':'image',
    title:firstLine(m.caption)||'Instagram post',caption:clip(m.caption,2200),link:m.permalink||'',
    thumbUrl:m.media_type==='VIDEO'?(m.thumbnail_url||''):(m.media_url||m.thumbnail_url||''),postedAt:m.timestamp||null}),
  facebook:p=>({source:'facebook',sourceId:String(p.id),platform:'Facebook',mediaType:p.full_picture?'image':'text',
    title:firstLine(p.message)||'Facebook post',caption:clip(p.message,2200),link:p.permalink_url||'',
    thumbUrl:p.full_picture||'',postedAt:typeof p.created_time==='string'?p.created_time:null}),
  youtube:i=>{
    const t=i.snippet?.thumbnails||{}, best=t.maxres||t.standard||t.high||t.medium||t.default||{};
    const id=i.contentDetails?.videoId||i.snippet?.resourceId?.videoId;
    return {source:'youtube',sourceId:String(id),platform:'YouTube',mediaType:'video',title:clip(i.snippet?.title,90)||'YouTube video',
      caption:clip(i.snippet?.description,2200),link:id?'https://www.youtube.com/watch?v='+encodeURIComponent(id):'',
      thumbUrl:best.url||'',postedAt:i.contentDetails?.videoPublishedAt||i.snippet?.publishedAt||null};
  },
};

export async function fetchSource(source,{env=process.env,fetchImpl=fetch,limit=25}={}){
  const st=importStatus(env)[source];
  if(!st) throw new Error('Unknown source.');
  if(!st.on){const e=new Error(SOURCES[source].label+' import is off. Needs: '+st.need.join(', ')+'.');e.off=true;throw e;}
  const v=env.META_GRAPH_VERSION||'v27.0', n=Math.min(50,Math.max(1,limit));
  if(source==='instagram'){
    const u=new URL(`https://graph.facebook.com/${v}/${encodeURIComponent(env.IG_USER_ID)}/media`);
    u.searchParams.set('fields','id,caption,media_type,media_url,thumbnail_url,permalink,timestamp');
    u.searchParams.set('limit',String(n));u.searchParams.set('access_token',env.IG_ACCESS_TOKEN);
    return ((await getJson(fetchImpl,u.href)).data||[]).map(normalize.instagram);
  }
  if(source==='facebook'){
    const u=new URL(`https://graph.facebook.com/${v}/${encodeURIComponent(env.FB_PAGE_ID)}/feed`);
    u.searchParams.set('fields','id,message,permalink_url,full_picture,created_time,is_published');
    u.searchParams.set('limit',String(n));u.searchParams.set('access_token',env.FB_PAGE_TOKEN);
    return ((await getJson(fetchImpl,u.href)).data||[]).filter(p=>p.is_published!==false&&(p.message||p.full_picture)).map(normalize.facebook);
  }
  const ch=new URL('https://youtube.googleapis.com/youtube/v3/channels');
  ch.searchParams.set('part','contentDetails');ch.searchParams.set('id',env.YOUTUBE_CHANNEL_ID);ch.searchParams.set('key',env.YOUTUBE_API_KEY);
  const uploads=(await getJson(fetchImpl,ch.href)).items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if(!uploads) throw new Error('That YouTube channel has no uploads playlist.');
  const pl=new URL('https://youtube.googleapis.com/youtube/v3/playlistItems');
  pl.searchParams.set('part','snippet,contentDetails');pl.searchParams.set('playlistId',uploads);
  pl.searchParams.set('maxResults',String(n));pl.searchParams.set('key',env.YOUTUBE_API_KEY);
  return ((await getJson(fetchImpl,pl.href)).items||[]).map(normalize.youtube);
}

export function allowedThumb(url){
  try{const u=new URL(url);return u.protocol==='https:'&&THUMB_HOSTS.some(h=>u.hostname===h||u.hostname.endsWith('.'+h));}catch{return false;}
}
// Downloads one thumbnail: allowed hosts only, JPEG only, 5 MB cap, metadata segments removed.
export async function fetchThumb(url,{fetchImpl=fetch,maxBytes=5*1024*1024}={}){
  if(!allowedThumb(url)) throw new Error('Thumbnail host not allowed.');
  const r=await fetchImpl(url,{redirect:'error',signal:AbortSignal.timeout(20_000)});
  if(!r.ok) throw new Error('Thumbnail download failed ('+r.status+').');
  const buf=Buffer.from(await r.arrayBuffer());
  if(buf.length>maxBytes) throw new Error('Thumbnail is too large.');
  if(!isJpeg(buf)) throw new Error('Thumbnail is not a JPEG.');
  const clean=stripJpegMetadata(buf);
  const {width,height}=jpegSize(clean);
  if(width>4096||height>4096) throw new Error('Thumbnail is too large.');
  return clean;
}

// Runs one source. dryRun: nothing is downloaded or saved; returns the posts that would be added.
// Otherwise addPost(post, jpegBuffer|null) is called for each new post (deduplicated by source + sourceId).
export async function runImport(source,{env=process.env,fetchImpl=fetch,dryRun=true,existing=new Set(),addPost,limit}={}){
  const items=await fetchSource(source,{env,fetchImpl,limit});
  const fresh=items.filter(p=>p.sourceId&&!existing.has(p.source+':'+p.sourceId));
  if(dryRun) return {dryRun:true,source,found:items.length,wouldAdd:fresh.map(({thumbUrl,...p})=>({...p,hasThumb:!!thumbUrl}))};
  const added=[],errors=[];
  for(const p of fresh){
    let thumb=null;
    if(p.thumbUrl){try{thumb=await fetchThumb(p.thumbUrl,{fetchImpl});}catch(e){errors.push(p.sourceId+': '+e.message);}}
    const {thumbUrl,...post}=p;
    added.push(await addPost(post,thumb));
  }
  return {dryRun:false,source,found:items.length,added:added.length,errors};
}
