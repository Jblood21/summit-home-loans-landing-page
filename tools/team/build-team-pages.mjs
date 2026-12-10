// Builds the LO-editable parts of each team page from content/team/<slug>.json.
//
//   node tools/team/build-team-pages.mjs              build every page (first run extracts the JSON)
//   node tools/team/build-team-pages.mjs alan-blood   build one page
//   node tools/team/build-team-pages.mjs --check      report pages that are out of step, change nothing
//   options: --dist <dir> (default dist)  --content <dir> (default content/team)
//
// What it writes, and only this:
//   - dist/team_member/<slug>/index.html, between <!-- summit-team:profile --> … <!-- /summit-team:profile -->
//     (photo, name, title, NMLS, the page's own contact buttons, social links) and <!-- summit-team:bio --> …
//     <!-- /summit-team:bio --> (bio, languages, specialties, counties, direct contact, compliance footer);
//     the page's description meta and its summit-seo block, rebuilt from the visible facts (tools/seo/site-seo.mjs);
//   - that person's card on dist/about-us/team/ (photo, title, NMLS), and on the homepage team panel when it is there.
// Everything else on the page is left byte for byte. The first run on a page without markers extracts what the page
// already shows into content/team/<slug>.json and refuses to continue if rendering that data wouldn't give back the
// exact same markup. Running it twice changes nothing the second time.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {COMPANY} from '../../portal/public/lo-rules.mjs';
import {listPages,pageFacts,buildGraph,headBlock,stripBlock} from '../seo/site-seo.mjs';

const ROOT=fileURLToPath(new URL('../..',import.meta.url));
export const MARK={
  profile:['<!-- summit-team:profile -->','<!-- /summit-team:profile -->'],
  bio:['<!-- summit-team:bio -->','<!-- /summit-team:bio -->'],
};
const TEAM_EMAIL='myloanteam@summithomeloans.com';

const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const attr=s=>esc(s).replace(/"/g,'&quot;');
const unesc=s=>String(s??'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const firstOf=name=>name.startsWith('David ')?name:name.split(' ')[0];
const tel=phone=>'+1'+String(phone).replace(/\D/g,'').slice(-10);

// ---- Extract (first run) ----
function gridBounds(html){
  const start=html.indexOf('<div class="roster-profile-grid">');
  if(start<0) throw new Error('No profile grid found.');
  const end=html.indexOf('</div></section>',start);
  if(end<0) throw new Error('Profile grid has an unexpected shape.');
  return [start,end];
}
export function extractProfile(html,slug){
  const [s,e]=gridBounds(html);
  const grid=html.slice(s,e);
  const photo=grid.match(/^<div class="roster-profile-grid"><img class="roster-photo" src="([^"]+)" alt="([^"]*)" width="180" height="210" fetchpriority="high">/);
  const initials=grid.match(/^<div class="roster-profile-grid"><span class="roster-photo roster-initials" aria-hidden="true">([^<]+)<\/span>/);
  const name=unesc(grid.match(/<h1>([^<]+)<\/h1>/)[1]);
  const after=grid.slice(grid.indexOf('</h1>')+5);
  const paras=[...after.matchAll(/<p>([^<]*)<\/p>/g)].map(m=>unesc(m[1]));
  const nmls=(after.match(/<p class="advisor-nmls"><a href="[^"]+">NMLS #(\d+)<\/a><\/p>/)||[])[1]||null;
  const actions=(after.match(/<div class="roster-contact advisor-actions">[\s\S]*?<\/div>/)||[])[0];
  if(!actions) throw new Error(slug+': no contact buttons found.');
  const social=[...((after.match(/<ul class="advisor-social"[^>]*>([\s\S]*?)<\/ul>/)||[])[1]||'').matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><\/li>/g)]
    .map(m=>({label:unesc(m[2]),url:unesc(m[1])}));
  const ask=(html.match(/<section id="ask"[\s\S]*?href="mailto:([^"?]+)/)||[])[1]||'';
  const bioDiv=html.match(/<div class="advisor-bio">\s*<h2 id="([^"]+)">([^<]+)<\/h2>([\s\S]*?)<\/div>/);
  const profile={
    slug,name,title:paras[0]||'',highlights:paras.slice(1),nmls,licensed:!!nmls,
    bookingAllowed:/booking-preview|>Meet with |>Call to set a time</.test(actions),
    photo:photo?unesc(photo[1]):null,photoAlt:photo?unesc(photo[2]):'',initials:initials?initials[1]:name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase(),
    phone:'',email:ask&&ask!==TEAM_EMAIL?ask:'',social,languages:[],specialties:[],counties:[],
    bio:bioDiv?[...bioDiv[3].matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m=>unesc(m[1].trim())):[],
    bioHeading:bioDiv?unesc(bioDiv[2]):`Meet ${firstOf(name)}`,
    bioPlacement:bioDiv?'intro':'section',
    company:{name:COMPANY.name,nmls:COMPANY.nmls},
    preserved:{actionsHtml:actions},
  };
  return profile;
}

// ---- Render ----
export function renderProfile(p){
  const photo=p.photo
    ?`<img class="roster-photo" src="${attr(p.photo)}" alt="${attr(p.photoAlt||'')}" width="180" height="210" fetchpriority="high">`
    :`<span class="roster-photo roster-initials" aria-hidden="true">${esc(p.initials)}</span>`;
  const lines=[p.title,...(p.highlights||[])].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('');
  const nmls=p.licensed&&p.nmls?`<p class="advisor-nmls"><a href="https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/${attr(p.nmls)}">NMLS #${esc(p.nmls)}</a></p>`:'';
  const social=p.social?.length?`<ul class="advisor-social" aria-label="${attr(p.name)} on social media">${p.social.map(s=>`<li><a href="${attr(s.url)}">${esc(s.label)}</a></li>`).join('')}</ul>`:'';
  return `<div class="roster-profile-grid">${photo}<div><h1>${esc(p.name)}</h1>${lines}${nmls}${p.preserved.actionsHtml}${social}</div></div>`;
}
export const complianceFooter=p=>
  `${esc(p.name)}${p.licensed&&p.nmls?`, NMLS #${esc(p.nmls)}`:''}. ${esc(COMPANY.name)}, NMLS #${COMPANY.nmls}. ${COMPANY.eho}.`;
const hasBio=p=>!!(p.bio?.length||p.languages?.length||p.specialties?.length||p.counties?.length);
export function renderBioDiv(p){
  const id='about-'+firstOf(p.name).toLowerCase().replace(/[^a-z0-9]+/g,'-');
  const facts=[['Languages',p.languages],['Specialties',p.specialties],['Counties served',p.counties]].filter(([,v])=>v?.length)
    .map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v.join(', '))}</dd></div>`).join('');
  const direct=[p.phone&&`<a href="tel:${tel(p.phone)}">${esc(p.phone)}</a>`,p.email&&`<a href="mailto:${attr(p.email)}">${esc(p.email)}</a>`].filter(Boolean);
  return `<div class="advisor-bio"><h2 id="${id}">${esc(p.bioHeading||'Meet '+firstOf(p.name))}</h2>`
    +(p.bio||[]).map(t=>`<p>${esc(t)}</p>`).join('')
    +(facts?`<dl class="advisor-facts">${facts}</dl>`:'')
    +(direct.length?`<p class="advisor-direct">Reach ${esc(firstOf(p.name))} directly: ${direct.join(' · ')}</p>`:'')
    +`<p class="advisor-compliance">${complianceFooter(p)}</p></div>`;
}
export function renderBio(p){
  if(p.bioPlacement==='intro') return renderBioDiv(p);
  if(!hasBio(p)) return '';
  const id='about-'+firstOf(p.name).toLowerCase().replace(/[^a-z0-9]+/g,'-');
  return `<section class="advisor-about" aria-labelledby="${id}"><div class="layout">${renderBioDiv(p)}</div></section>`;
}
export function renderCard(p){
  const photo=p.photo?`<img class="roster-photo" src="${attr(p.photo)}" alt="" width="180" height="210" loading="lazy">`:`<span class="roster-photo roster-initials" aria-hidden="true">${esc(p.initials)}</span>`;
  return `<li class="roster-item" data-name="${attr(p.name.toLowerCase())}"><a href="/team_member/${attr(p.slug)}/">${photo}<span class="roster-card-copy"><strong>${esc(p.name)}</strong><span>${esc(p.title)}</span>${p.licensed&&p.nmls?`<small>NMLS #${esc(p.nmls)}</small>`:''}</span></a></li>`;
}

// ---- Apply ----
const between=(html,[a,b])=>{const i=html.indexOf(a),j=html.indexOf(b);return i>=0&&j>i?[i,j+b.length]:null;};
export function addMarkers(html,p){
  if(html.includes(MARK.profile[0])) return html;
  const [s,e]=gridBounds(html);
  const grid=html.slice(s,e);
  if(renderProfile(p)!==grid) throw new Error(p.slug+': the extracted profile doesn’t render back to the same markup; not changing this page.');
  html=html.slice(0,s)+MARK.profile[0]+grid+MARK.profile[1]+html.slice(e);
  if(p.bioPlacement==='intro'){
    const m=html.match(/<div class="advisor-bio">[\s\S]*?<\/div>/);
    html=html.replace(m[0],MARK.bio[0]+m[0]+MARK.bio[1]);
  }else{
    const at=html.indexOf('\n      <section class="advisor-details"');
    if(at<0) throw new Error(p.slug+': no place for the bio section.');
    html=html.slice(0,at)+MARK.bio[0]+MARK.bio[1]+html.slice(at);
  }
  return html;
}
export function applyProfile(html,p){
  for(const [key,render] of [['profile',renderProfile],['bio',renderBio]]){
    const r=between(html,MARK[key]);
    if(!r) throw new Error(p.slug+': missing '+key+' markers.');
    html=html.slice(0,r[0])+MARK[key][0]+render(p)+MARK[key][1]+html.slice(r[1]);
  }
  // Keep the search description in step with the visible title.
  html=html.replace(/<meta name="description" content="Contact ([^,"]+), [^"]*? at Summit Home Loans in Kaysville, Utah\.">/,
    (m,n)=>n===attr(p.name)?`<meta name="description" content="Contact ${attr(p.name)}, ${attr(p.title)} at Summit Home Loans in Kaysville, Utah.">`:m);
  return html;
}
function refreshSeo(html,route,names){
  if(!html.includes('<!-- summit-seo -->')) return html;
  const bare=stripBlock(html);
  const facts=pageFacts(bare);
  return bare.replace(/<\/title>/,'</title>'+headBlock({route,facts,graph:buildGraph({route,facts,html:bare,names,isHome:false})}));
}
export function applyCard(html,p){
  const re=new RegExp(`<li class="roster-item" data-name="[^"]*"><a href="/team_member/${p.slug}/">[\\s\\S]*?</li>`);
  const m=html.match(re);
  if(!m) return html;
  return html.replace(m[0],renderCard(p));
}

export function readProfile(contentDir,slug){return JSON.parse(fs.readFileSync(path.join(contentDir,slug+'.json'),'utf8'));}
export function writeProfile(contentDir,p){
  fs.mkdirSync(contentDir,{recursive:true});
  fs.writeFileSync(path.join(contentDir,p.slug+'.json'),JSON.stringify(p,null,2)+'\n');
}

export function build({dist=path.join(ROOT,'dist'),content=path.join(ROOT,'content/team'),slugs=[],check=false,seo=true}={}){
  const teamDir=path.join(dist,'team_member');
  const all=fs.readdirSync(teamDir,{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(path.join(teamDir,d.name,'index.html'))).map(d=>d.name).sort();
  const pick=slugs.length?slugs:all;
  for(const s of pick) if(!all.includes(s)) throw new Error('No team page for '+s+'.');
  let names=null;
  const nameMap=()=>names??=new Map(listPages(dist).map(pg=>{const f=pageFacts(fs.readFileSync(pg.file,'utf8'));return [pg.route,(f.h1||f.title.replace(/\s*\|.*$/,'')).slice(0,80)];}));
  const rosterFile=path.join(dist,'about-us/team/index.html');
  let roster=fs.existsSync(rosterFile)?fs.readFileSync(rosterFile,'utf8'):null;
  const rosterBefore=roster;
  const homeFile=path.join(dist,'index.html');
  let home=fs.existsSync(homeFile)?fs.readFileSync(homeFile,'utf8'):null;
  const homeBefore=home;
  const changed=[],extracted=[];
  for(const slug of pick){
    const file=path.join(teamDir,slug,'index.html');
    const before=fs.readFileSync(file,'utf8');
    const jsonFile=path.join(content,slug+'.json');
    let p;
    if(fs.existsSync(jsonFile)) p=readProfile(content,slug);
    else{
      if(before.includes(MARK.profile[0])) throw new Error(slug+': page has markers but '+jsonFile+' is missing.');
      p=extractProfile(before,slug);
      if(roster){const m=roster.match(new RegExp(`<li class="roster-item" data-name="[^"]*"><a href="/team_member/${slug}/">[\\s\\S]*?</li>`));
        if(m&&m[0]!==renderCard(p)) throw new Error(slug+': the team directory card doesn’t match the page; fix it by hand first.');}
      if(!check) writeProfile(content,p);
      extracted.push(slug);
    }
    let after=applyProfile(addMarkers(before,p),p);
    if(seo) after=refreshSeo(after,`/team_member/${slug}/`,nameMap());
    if(after!==before){changed.push(slug);if(!check) fs.writeFileSync(file,after);}
    if(roster) roster=applyCard(roster,p);
    if(home) home=applyCard(home,p);
  }
  if(home!==homeBefore){changed.push('home team panel');if(!check) fs.writeFileSync(homeFile,home);}
  if(roster!==rosterBefore){changed.push('about-us/team');if(!check) fs.writeFileSync(rosterFile,roster);}
  return {pages:pick.length,changed,extracted};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2), opt={slugs:[]};
  for(let i=0;i<args.length;i++){
    if(args[i]==='--check') opt.check=true;
    else if(args[i]==='--dist') opt.dist=path.resolve(args[++i]);
    else if(args[i]==='--content') opt.content=path.resolve(args[++i]);
    else opt.slugs.push(args[i]);
  }
  try{
    const r=build(opt);
    console.log(`${opt.check?'Checked':'Built'} ${r.pages} team page(s). ${r.extracted.length?'Extracted: '+r.extracted.join(', ')+'. ':''}${r.changed.length?(opt.check?'Out of step: ':'Changed: ')+r.changed.join(', '):'Nothing to change.'}`);
    if(opt.check&&r.changed.length) process.exit(1);
  }catch(e){console.error(e.message);process.exit(1);}
}
