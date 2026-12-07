import test from 'node:test'; import assert from 'node:assert/strict';
import {cleanSnapshot,parseSnapshot,buildPacket,cleanNumber,cleanDate,formatMoney,CHECKLISTS,MAX_UPGRADES,MAX_COMPS,INDEPENDENCE_LINE,STORE_KEY}
  from '../../dist/realtors/appraisal-prep/appraisal-prep.mjs';

const sample={version:1,role:'listing',checked:[true,false,true],
  property:{address:'123 Example St',beds:'4',baths:'2.5',sqft:'2450',yearBuilt:'1998'},
  upgrades:[{item:'Kitchen remodel',year:'2021',cost:'38000'},{item:'',year:'',cost:''}],
  comps:[{address:'456 Sample Ave',date:'2026-09-14',price:'512000',notes:'Same floor plan, no basement finish'}],
  notes:{access:'Lockbox on side door.\nCall first.',hoa:'',repairs:'Roof 2024'}};

test('store key is separate from the Home Plan',()=>{assert.equal(STORE_KEY,'summit.appraisalPrep.v1');});

test('cleanSnapshot keeps valid input and drops empty rows',()=>{
  const s=cleanSnapshot(sample);
  assert.equal(s.role,'listing');
  assert.deepEqual(s.checked,[true,false,true]);
  assert.equal(s.upgrades.length,1);
  assert.equal(s.comps[0].date,'2026-09-14');
  assert.equal(s.notes.access,'Lockbox on side door.\nCall first.');
});

test('cleanSnapshot rejects bad versions and bad values',()=>{
  assert.equal(cleanSnapshot(null),null);
  assert.equal(cleanSnapshot({...sample,version:2}),null);
  const s=cleanSnapshot({...sample,role:'admin',property:{beds:'-1',baths:'abc',sqft:'1e9',yearBuilt:'1998.5'},
    comps:[{address:'x',date:'2026-02-30',price:'-5'}]});
  assert.equal(s.role,'listing');
  assert.deepEqual(s.property,{address:'',beds:'',baths:'',sqft:'',yearBuilt:''});
  assert.equal(s.comps[0].date,''); assert.equal(s.comps[0].price,'');
});

test('row counts are capped',()=>{
  const many=Array.from({length:40},(_,i)=>({item:'Item '+i,year:'2020',cost:'100'}));
  const s=cleanSnapshot({...sample,upgrades:many,comps:many.map(r=>({address:r.item}))});
  assert.equal(s.upgrades.length,MAX_UPGRADES); assert.equal(s.comps.length,MAX_COMPS);
});

test('checklist follows the role',()=>{
  const s=cleanSnapshot({...sample,role:'buyer',checked:[true]});
  assert.equal(s.checked.length,CHECKLISTS.buyer.length);
  assert.deepEqual(s.checked,[true,false,false]);
});

test('parseSnapshot handles junk and oversize input',()=>{
  assert.equal(parseSnapshot('not json'),null);
  assert.equal(parseSnapshot(42),null);
  assert.equal(parseSnapshot('x'.repeat(50000)),null);
  assert.deepEqual(parseSnapshot(JSON.stringify(sample)),cleanSnapshot(sample));
});

test('number, date and money helpers',()=>{
  assert.equal(cleanNumber('2.5',0,50),'2.5'); assert.equal(cleanNumber('2.5',0,50,true),'');
  assert.equal(cleanNumber(' 12 '),'12'); assert.equal(cleanNumber(''),'');
  assert.equal(cleanDate('2024-02-29'),'2024-02-29'); assert.equal(cleanDate('2023-02-29'),'');
  assert.equal(formatMoney('512000'),'$512,000'); assert.equal(formatMoney(''),'');
});

test('buildPacket lays out facts, tables, notes and a footer with no lender branding',()=>{
  const p=buildPacket(sample,new Date('2026-12-07T12:00:00'));
  assert.equal(p.title,'Appraiser packet: 123 Example St');
  assert.match(p.preparedBy,/listing agent on December 7, 2026/);
  assert.deepEqual(p.facts.find(f=>f[0]==='Finished square feet'),['Finished square feet','2,450 sq ft']);
  assert.deepEqual(p.upgrades,[{item:'Kitchen remodel',year:'2021',cost:'$38,000'}]);
  assert.deepEqual(p.comps[0],{address:'456 Sample Ave',date:'Sep 14, 2026',price:'$512,000',notes:'Same floor plan, no basement finish'});
  assert.deepEqual(p.notes.map(n=>n.label),['Access and showing','Recent repairs']);
  assert.equal(p.independence,INDEPENDENCE_LINE);
  // Appraiser independence: the packet must not read as the lender contacting the appraiser.
  assert.match(p.footer,/did not prepare or review this packet/); assert.doesNotMatch(p.footer,/801-855-8535|NMLS/);
  assert.equal(p.isEmpty,false);
});

test('buildPacket with nothing entered still prints a valid packet',()=>{
  const p=buildPacket({version:1});
  assert.equal(p.title,'Appraiser packet'); assert.equal(p.isEmpty,true);
  assert.equal(buildPacket({version:9}),null);
});
