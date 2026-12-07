import assert from 'node:assert/strict';
import test from 'node:test';
import {lookupCounty} from '../dist/mortgage-rates/zip-counties.mjs';

test('single Utah land intersections return county name and county FIPS', () => {
  const davis={status:'matched',name:'Davis County, Utah',fips:'49011'};
  assert.deepEqual(lookupCounty('84037'),davis);
  assert.deepEqual(lookupCounty(84037),davis);
  assert.deepEqual(lookupCounty(' 84025 '),davis);
  assert.deepEqual(lookupCounty('84101'),{status:'matched',name:'Salt Lake County, Utah',fips:'49035'});
  assert.deepEqual(lookupCounty('84401'),{status:'matched',name:'Weber County, Utah',fips:'49057'});
  assert.deepEqual(lookupCounty('84790'),{status:'matched',name:'Washington County, Utah',fips:'49053'});
});
test('multicounty and interstate ZCTAs never guess a county', () => {
  for (const code of ['84020','84060','84405','84604','86044','82930']) {
    assert.deepEqual(lookupCounty(code),{status:'ambiguous'},code);
  }
});
test('non-ZCTAs, out-of-coverage and invalid ZIP values are unknown', () => {
  for (const value of ['10001','00000','8403','84037-1111','8403x','',null,[],true]) {
    assert.deepEqual(lookupCounty(value),{status:'unknown'});
  }
});
