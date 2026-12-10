// Team page builder: content/team/<slug>.json -> dist/team_member/<slug>/ (between marker comments).
// Works on temporary copies of the real pages; never writes to dist/ or content/.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,MARK,applyProfile,readProfile,writeProfile,complianceFooter,extractProfile,renderProfile} from '../team/build-team-pages.mjs';

const ROOT=fileURLToPath(new URL('../..',import.meta.url));
const DIST=path.join(ROOT,'dist'), CONTENT=path.join(ROOT,'content/team');
const SLUGS=fs.readdirSync(path.join(DIST,'team_member')).filter(s=>fs.existsSync(path.join(DIST,'team_member',s,'index.html')));

function scratch(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'summit-team-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const dist=path.join(dir,'dist'), content=path.join(dir,'content');
  fs.cpSync(path.join(DIST,'team_member'),path.join(dist,'team_member'),{recursive:true});
  fs.cpSync(path.join(DIST,'about-us/team'),path.join(dist,'about-us/team'),{recursive:true});
  fs.cpSync(CONTENT,content,{recursive:true});
  const page=slug=>fs.readFileSync(path.join(dist,'team_member',slug,'index.html'),'utf8');
  return {dist,content,page};
}
const stripMarkers=html=>html.split(MARK.profile[0]).join('').split(MARK.profile[1]).join('').split(MARK.bio[0]).join('').split(MARK.bio[1]).join('');

test('every team page has a profile file and both marker pairs',()=>{
  assert.ok(SLUGS.length>=20);
  for(const slug of SLUGS){
    const html=fs.readFileSync(path.join(DIST,'team_member',slug,'index.html'),'utf8');
    assert.ok(fs.existsSync(path.join(CONTENT,slug+'.json')),slug+' has content/team JSON');
    for(const [a,b] of Object.values(MARK)){assert.equal(html.split(a).length,2,slug+' '+a);assert.equal(html.split(b).length,2,slug+' '+b);}
  }
});

test('the real pages are in step with content/team (check mode writes nothing)',()=>{
  const r=build({dist:DIST,content:CONTENT,check:true,seo:false});
  assert.deepEqual(r.changed,[],'run node tools/team/build-team-pages.mjs to bring the pages in step');
  assert.deepEqual(r.extracted,[]);
});

test('a second build is a no-op (idempotent)',t=>{
  const s=scratch(t);
  const r=build({dist:s.dist,content:s.content});
  assert.deepEqual(r.changed,[]);
});

test('first run on a page without markers extracts its data and reproduces the page',t=>{
  const s=scratch(t);
  const slug=SLUGS.find(x=>x!=='alan-blood');
  const marked=s.page(slug), file=path.join(s.dist,'team_member',slug,'index.html');
  // Bio markers on pages without a bio are empty; take the page back to its pre-marker shape.
  fs.writeFileSync(file,stripMarkers(marked));
  fs.rmSync(path.join(s.content,slug+'.json'));
  const r=build({dist:s.dist,content:s.content,slugs:[slug],seo:false});
  assert.deepEqual(r.extracted,[slug]);
  assert.equal(s.page(slug),marked,'markers added, nothing else changed');
  assert.deepEqual(readProfile(s.content,slug),readProfile(CONTENT,slug));
});

test('extract and render round-trip for every page profile block',()=>{
  for(const slug of SLUGS){
    const html=fs.readFileSync(path.join(DIST,'team_member',slug,'index.html'),'utf8');
    const p=extractProfile(stripMarkers(html),slug);
    assert.ok(html.includes(MARK.profile[0]+renderProfile(p)+MARK.profile[1]),slug);
  }
});

test('Alan’s bio is in the JSON and his page carries the compliance footer',()=>{
  const p=readProfile(CONTENT,'alan-blood');
  assert.ok(p.bio.length>=1);
  assert.match(p.nmls,/^\d+$/);
  const html=fs.readFileSync(path.join(DIST,'team_member/alan-blood/index.html'),'utf8');
  assert.ok(html.includes(complianceFooter(p)));
  assert.match(complianceFooter(p),/NMLS #1790749/);
  assert.match(complianceFooter(p),/Equal Housing Opportunity/);
});

test('James Blood stays contact-only: no NMLS, no booking path',()=>{
  const p=readProfile(CONTENT,'james-blood');
  assert.equal(p.licensed,false);
  assert.equal(p.bookingAllowed,false);
  assert.equal(p.nmls,null);
  const html=fs.readFileSync(path.join(DIST,'team_member/james-blood/index.html'),'utf8');
  assert.ok(!/calendar|book a time|schedule/i.test(html.slice(html.indexOf(MARK.profile[0]),html.indexOf(MARK.profile[1]))),'no booking link in the profile block');
});

test('an approved change rewrites only the marked sections and the directory card',t=>{
  const s=scratch(t);
  const slug=SLUGS.find(x=>x!=='alan-blood'&&x!=='james-blood');
  const before=s.page(slug);
  const p=readProfile(s.content,slug);
  Object.assign(p,{title:'Senior Loan Officer',bio:['First paragraph about <helping> families.','Second paragraph.'],
    languages:['English','Spanish'],specialties:['VA loans'],counties:['Davis','Weber']});
  writeProfile(s.content,p);
  const r=build({dist:s.dist,content:s.content,slugs:[slug]});
  assert.ok(r.changed.includes(slug));
  assert.ok(r.changed.includes('about-us/team'));
  const after=s.page(slug);
  assert.match(after,/Senior Loan Officer/);
  assert.match(after,/First paragraph about &lt;helping&gt; families\./,'bio text is escaped');
  assert.ok(after.includes(complianceFooter(p)));
  assert.match(after,/Spanish/);
  // Everything outside the markers (and the SEO block, which mirrors the visible facts) is unchanged.
  const outside=h=>h.replace(/<!-- summit-team:(\w+) -->[\s\S]*?<!-- \/summit-team:\1 -->/g,'').replace(/<!-- summit-seo -->[\s\S]*?<!-- \/summit-seo -->/,'').replace(/<meta name="description"[^>]*>/,'');
  assert.equal(outside(after),outside(before));
  assert.match(fs.readFileSync(path.join(s.dist,'about-us/team/index.html'),'utf8'),/Senior Loan Officer/);
  // And a rebuild is then a no-op.
  assert.deepEqual(build({dist:s.dist,content:s.content,slugs:[slug]}).changed,[]);
});

test('applyProfile refuses a page without markers',()=>{
  const p=readProfile(CONTENT,'james-blood');
  assert.throws(()=>applyProfile('<html><body></body></html>',p),/missing profile markers/);
});
