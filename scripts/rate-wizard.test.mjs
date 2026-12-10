import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getDownPayment,isSampleHost,amountProblem,offeredPrograms} from '../dist/mortgage-rates/wizard.mjs';
test('percent or dollars produce the correct base loan',()=>{
 assert.deepEqual(getDownPayment(500000,'percent',10),{dollars:50000,percent:10,base:450000});
 assert.deepEqual(getDownPayment(500000,'dollars',50000),{dollars:50000,percent:10,base:450000});
});
test('reject blank, negative and entire purchase price',()=>{
 for(const v of [null,'',-1,100,101]) assert.equal(getDownPayment(500000,'percent',v),null);
});
test('amounts are checked before the quote: range, cents, blank',()=>{
 const price=v=>amountProblem(v,1000,100000000,'range');
 for(const v of ['','1000','400000.5','400000.55','400000.550','100000000'])assert.equal(price(v),'',v);
 for(const v of ['0','999.99','100000000.01','.'])assert.equal(price(v),'range',v);
 assert.equal(price('400000.555'),'Use no more than two decimal places, like 450000.50.');
 assert.equal(amountProblem('0',0,1000000,'range'),'');
});
test('the 3% program is offered unless the buyer says they are not a first-time buyer',()=>{
 assert.deepEqual(offeredPrograms('yes'),['FHA35','CONV3','CONV5']);
 assert.deepEqual(offeredPrograms('unknown'),['FHA35','CONV3','CONV5']);
 assert.deepEqual(offeredPrograms('no'),['FHA35','CONV5']);
});
test('the PDF code loads only on the download click, and events carry nothing the visitor typed',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('../dist/mortgage-rates/wizard.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/^import .*sample-pdf/m);
 assert.match(source,/await import\('\.\/sample-pdf\.mjs'\)/);
 const {cleanEvent}=await import('../dist/consent.mjs');
 const calls=[...source.matchAll(/track\('(\w+)',\{([^}]*)\}\)/g)];
 assert.deepEqual([...new Set(calls.map(m=>m[1]))].sort(),['quote_complete','quote_pdf_download','quote_step']);
 for(const [,,params] of calls)for(const p of params.split(','))assert.match(p,/^(step|purpose|loan_count|tool_location):/);
 assert.deepEqual(cleanEvent('quote_complete',{purpose:'purchase',loan_count:3,tool_location:'home'}),{purpose:'purchase',loan_count:3,tool_location:'home'});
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
