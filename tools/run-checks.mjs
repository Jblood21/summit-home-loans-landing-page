// Runs every included check. No dependencies; Python is not required.
import {spawnSync} from 'node:child_process';
const node=process.execPath;
const steps=[
  ['Links and anchors',[node,'tools/links.mjs','dist']],
  ['Calculators',[node,'scripts/check-tools.mjs']],
  ['Home budget',[node,'scripts/home-budget.test.mjs']],
  ['Home Plan seller credit',[node,'scripts/home-plan-seller-credit.test.mjs']],
  ['Quote wizard, engine, PDF, ZIP',[node,'--test','scripts/rate-wizard.test.mjs','scripts/sample-engine.test.mjs','scripts/sample-pdf.test.mjs','scripts/zip-counties.test.mjs']],
  ['Quote report, SEO, Realtor tools',[node,'--test','tools/tests/']],
  ['Rate service',[node,'--test','rate-service/test/']],
  ['Admin site',[node,'--test','admin/test/']],
  ['Portal',[node,'--test','portal/test/']],
];
let failed=0;
for(const [name,[cmd,...args]] of steps){
  const r=spawnSync(cmd,args,{encoding:'utf8'});
  const ok=r.status===0; if(!ok) failed++;
  console.log((ok?'PASS ':'FAIL ')+name);
  if(!ok) console.log((r.stdout+r.stderr).split('\n').slice(-25).join('\n'));
}
console.log(failed?`${failed} check group(s) failed.`:'All checks passed.');
process.exit(failed?1:0);
