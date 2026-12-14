import test from 'node:test';
import assert from 'node:assert/strict';
import { socialPostNotes } from './social-check.mjs';

test('plain posts pass', () => {
  assert.deepEqual(socialPostNotes('Thinking about buying in Kaysville this spring? Let us help you plan.'), []);
  assert.deepEqual(socialPostNotes(''), []);
});

test('a rate without APR is flagged; with APR it is not', () => {
  assert.equal(socialPostNotes('Rates from 6.25% this week').length, 1);
  assert.deepEqual(socialPostNotes('6.25% rate (6.41% APR)'), []);
});

test('trigger terms are flagged', () => {
  assert.match(socialPostNotes('Buy with 3% down!').join(' '), /down payment amount/);
  assert.match(socialPostNotes('Payments as low as $1,850/mo').join(' '), /payment amount/);
  assert.match(socialPostNotes('Lock a 30-year fixed today').join(' '), /repayment period/);
});
