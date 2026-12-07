import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getDownPayment,isSampleHost} from '../dist/mortgage-rates/wizard.mjs';
test('percent or dollars produce the correct base loan',()=>{
 assert.deepEqual(getDownPayment(500000,'percent',10),{dollars:50000,percent:10,base:450000});
 assert.deepEqual(getDownPayment(500000,'dollars',50000),{dollars:50000,percent:10,base:450000});
});
test('reject blank, negative and entire purchase price',()=>{
 for(const v of [null,'',-1,100,101]) assert.equal(getDownPayment(500000,'percent',v),null);
});
test('sample rates do not run on the production hostname',()=>{
 assert.equal(isSampleHost('summithomeloans.com'),false);
 assert.equal(isSampleHost('www.summithomeloans.com'),false);
 assert.equal(isSampleHost('127.0.0.1'),true);
 assert.equal(isSampleHost('summit-referral-homepage-preview.cfg-home-loa-4885.chatgpt.site'),true);
});

test('both credit menus match the verified benchmark ranges without asking for FICO digits',async()=>{
 const {creditBands}=await import('../dist/mortgage-rates/quote-report.mjs');
 const {readFile}=await import('node:fs/promises');
 for(const file of ['index.html','mortgage-rates/index.html']){
  const html=await readFile(new URL('../dist/'+file,import.meta.url),'utf8');
  const select=html.match(/<select name="creditBand">([\s\S]*?)<\/select>/)?.[1];
  assert.ok(select);
  const labels=[...select.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(m=>m[1].replaceAll('&amp;','&'));
  assert.deepEqual(labels,['Not sure',...creditBands]);
  assert.equal(creditBands.length,11);
  assert.doesNotMatch(html,/name="fico"/);
  assert.match(html,/<progress id="qw-progress-meter" max="3" value="0"/);
 }
});
