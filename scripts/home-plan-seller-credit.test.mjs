import assert from 'node:assert/strict';
import { calculate } from '../dist/home-plan/plan.mjs';

const v={low:400000,high:500000,down:5,closing:3,cushion:5000,saved:22000,monthly:1500,months:6,
  rate:6.5,years:30,other:350,newCost:null,proceeds:25000,current:1800,saleHit:15000};
const without=calculate(v);
assert.equal(without.low.atClosing,32000);
assert.equal(without.high.goal,45000);
assert.equal(without.high.appliedSellerCredit,0);
const withCredit=calculate({...v,sellerCredit:6000});
assert.equal(withCredit.low.atClosing,26000);
assert.equal(withCredit.high.goal,39000);
assert.equal(withCredit.high.short,8000);
assert.equal(withCredit.high.ready,12);
assert.equal(withCredit.high.payment,without.high.payment);
assert.equal(withCredit.downsides[2].extra,5400);
assert.equal(withCredit.downsides[2].buyGap,13400);
assert.equal(withCredit.sellGap,0);
const capped=calculate({...v,sellerCredit:13000});
assert.equal(capped.low.appliedSellerCredit,12000);
assert.equal(capped.low.atClosing,20000);
assert.equal(capped.low.goal,25000);
assert.equal(capped.high.appliedSellerCredit,13000);
assert.equal(capped.high.atClosing,27000);
assert.equal(capped.high.goal,32000);
assert.equal(calculate({...v,sellerCredit:999999}).high.goal,30000);
assert.equal(calculate({...v,sellerCredit:999999,closing:0}).high.goal,30000);
assert.equal(calculate({...v,sellerCredit:1250.45,high:null}).high.goal,35749.55);
console.log('Home Plan seller credit: missing, partial, per-price cap, over-limit, no closing costs, cents, and unchanged payment/overlap checks passed.');
