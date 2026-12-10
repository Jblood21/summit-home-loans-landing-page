import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {buildSamplePdf} from '../dist/mortgage-rates/sample-pdf.mjs';

const option={product:'CONV',label:'Conventional (5% down)',downPct:5,downPayment:22500,baseLoan:427500,upfrontMi:0,
  financedLoan:427500,ratePct:6.375,aprPct:6.57,monthlyPi:2667.1,monthlyMi:103.42,monthlyTax:225,monthlyInsurance:110,monthlyHoa:0,
  monthlyTotal:3105.52,points:2137.5,fees:[{label:'Title work',category:'title',amount:1950,aprCharge:false},
  {label:'Origination',category:'lender',amount:1500,aprCharge:true}],cashToClose:28087.5};
const fixture={generatedAt:'2026-12-07T19:24:00Z',zip:'84037',county:'Davis County',purpose:'Purchase',
  propertyType:'Single-family home',price:450000,term:30,options:[option,{...option,label:'FHA (3.5% down)',ratePct:6.125,aprPct:6.55},
  {...option,label:'Conventional (3% down)',monthlyTax:null,monthlyTotal:null,monthlyKnownTotal:2880.52}]};
const pdfText=quote=>new TextDecoder().decode(buildSamplePdf(quote));

test('PDF uses portrait US Letter and each xref points to its object',()=>{
  const data=pdfText(fixture);
  assert(data.startsWith('%PDF-1.4\n'));
  assert.match(data,/\/MediaBox \[0 0 612 792\]/);
  assert.match(data,/\/Count 1/);
  const pos=Number(data.match(/startxref\n(\d+)\n%%EOF/)[1]);
  assert.equal(data.slice(pos,pos+4),'xref');
  for(const [i,match] of [...data.matchAll(/^(\d{10}) 00000 n $/gm)].entries()){
    const offset=Number(match[1]);
    assert.equal((data.slice(offset).match(/^\d+ 0 obj/)||[])[0],(i+1)+' 0 obj');
  }
  const stream=data.match(/\/Length (\d+) >>\nstream\n([\s\S]+?)\nendstream/);
  assert.equal(stream[2].length,Number(stream[1]));
});

test('sample marker, assumptions, one-to-three columns, credit band but no exact score',()=>{
  const one=pdfText({...fixture,fico:700,creditBand:"700–719",options:[option]});
  assert.match(one,/SAMPLE ONLY \\225 NOT A LIVE QUOTE/);
  assert.match(one,/\(Loan 1\)/);
  assert.doesNotMatch(one,/\(Loan [23]\)/);
  assert.match(one,/\(Interest rate\)/);
  assert.match(one,/HOME FINANCING COMPARISON/);
  assert.match(one,/MONTHLY PAYMENT COMPARISON/);
  assert.doesNotMatch(one,/CASH TO CLOSE/i);
  assert.match(one,/Displayed rates are based on a 700-719 credit score/);
  assert.match(one,/APR/);
  assert.match(one,/84037/);
  assert.match(one,/Davis County/);
  assert.match(one,/Generated Dec 7, 2026, 12:24 PM MT/);
  assert.match(one,/801-855-8535/);
  assert.match(one,/1790749/);
  assert.match(one,/\(700-719\)/);
  assert.doesNotMatch(one,/This payment doesn't include/i);
  const three=pdfText(fixture);
  assert.match(three,/\(Loan 3\)/);
  assert.match(three,/\(\* This payment doesn't include the property taxes, insurance or dues you left blank\. Your actual payment will be higher\.\)/);
  assert.match(three,/Not entered/);
  assert.match(three,/2,880.52/);
  assert.doesNotMatch(pdfText({...fixture,purpose:'refinance',options:[option]}),/Down payment/);
  assert.throws(()=>buildSamplePdf({...fixture,options:[]}),/A sample option/);
});

if(process.env.SUMMIT_SAMPLE_PDF_FIXTURE)await writeFile(process.env.SUMMIT_SAMPLE_PDF_FIXTURE,buildSamplePdf(fixture));
