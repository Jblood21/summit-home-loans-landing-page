import {quoteReport,money,titleNote} from './quote-report.mjs';
import {logo} from './report-logo.mjs';
import {reportFonts} from './report-type.mjs';
const ENCODER=new TextEncoder();
const navy='0.07 0.16 0.30', blue='0.12 0.30 0.48', gray='0.25 0.33 0.4', rule='0.80 0.85 0.89';
const pale='0.89 0.93 0.96', cloud='0.95 0.97 0.98', white='1 1 1';
const clean=x=>String(x??'').replace(/[\x00-\x1f]+/g,' ').trim();
const truncate=(x,max)=>clean(x).length>max?clean(x).slice(0,max-3).trimEnd()+'...':clean(x);
function literal(value){
  return String(value??'').replace(/[\r\n\t]+/g,' ').replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
    .replace(/[–—]/g,'-').replace(/[^\x20-\x7e•·]/g,'').replace(/[\\()]/g,'\\$&')
    .replace(/•/g,'\\225').replace(/·/g,'\\267');
}
function addPdf(content){
  const font=(id,descriptor)=>'<< /Type /Font /Subtype /TrueType /BaseFont /'+reportFonts[id].name+' /FirstChar 32 /LastChar 255 /Widths ['+reportFonts[id].widths.join(' ')+'] /Encoding /WinAnsiEncoding /FontDescriptor '+descriptor+' 0 R >>';
  const fontPayload=(f,n)=>{
    const descriptor='<< /Type /FontDescriptor /FontName /'+f.name+' /Flags 32 /FontBBox ['+f.bbox.join(' ')+'] /ItalicAngle 0 /Ascent '+f.ascent+' /Descent '+f.descent+' /CapHeight '+f.cap+' /StemV 85 /FontFile2 '+n+' 0 R >>';
    return [descriptor,'<< /Filter [/ASCIIHexDecode /FlateDecode] /Length '+(f.hex.length+1)+' /Length1 '+f.length+' >>\nstream\n'+f.hex+'>\nendstream'];
  };
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 9 0 R >> /XObject << /Logo 8 0 R >> >> /Contents 6 0 R >>',
    font(0,10),
    font(1,12),
    '<< /Length '+ENCODER.encode(content).length+' >>\nstream\n'+content+'\nendstream',
    '<< /Title (Home Financing Comparison) /Author (Summit Home Loans) >>',
    '<< /Type /XObject /Subtype /Image /Width '+logo.width+' /Height '+logo.height+' /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter [/ASCIIHexDecode /DCTDecode] /Length '+(logo.hex.length+1)+' >>\nstream\n'+logo.hex+'>\nendstream',font(2,14),...reportFonts.flatMap((f,i)=>fontPayload(f,11+i*2))
  ];
  let pdf='%PDF-1.4\n';
  const offsets=[0];
  for(const [i,obj] of objects.entries()){
    offsets.push(ENCODER.encode(pdf).length);
    pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  }
  const xref=ENCODER.encode(pdf).length;
  pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n';
  for(const offset of offsets.slice(1))pdf+=String(offset).padStart(10,'0')+' 00000 n \n';
  pdf+='trailer\n<< /Size '+offsets.length+' /Root 1 0 R /Info 7 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return ENCODER.encode(pdf);
}

export function buildSamplePdf(quote){
  const options=Array.isArray(quote?.options)?quote.options.slice(0,3).filter(o=>o&&typeof o==='object'):[];
  if(!options.length)throw new TypeError('A sample option is needed to generate this PDF.');
  const report=quoteReport({...quote,options}), commands=[];
  const rect=(x,y,w,h,fill)=>commands.push(fill+' rg '+x+' '+y+' '+w+' '+h+' re f');
  const line=(x,y,x2,y2,ink=rule)=>commands.push(ink+' RG 0.5 w '+x+' '+y+' m '+x2+' '+y2+' l S');
  const put=(x,y,s,size=10,bold=false,ink=navy)=>commands.push(ink+' rg BT /'+(bold==='heading'?'F3':bold?'F2':'F1')+' '+size+' Tf 1 0 0 1 '+x+' '+y+' Tm ('+literal(s)+') Tj ET');
  const left=30,right=582,width=552,label=173,column=(width-label)/options.length;
  const at=i=>Number((left+label+11+i*column).toFixed(2));
  commands.push('q 136 0 0 64 30 704 cm /Logo Do Q');
  put(54,697,'NMLS #1790749',8.5,true,gray);
  put(185,747,'HOME FINANCING COMPARISON',24,'heading');
  put(185,725,report.scenario+' scenario'+'  |  '+(report.scenario==='Refinance'?'Home value ':'Purchase price ')+money(quote.price),11,true);
  put(185,708,[quote.zip?'ZIP '+truncate(quote.zip,10):'',truncate(quote.county,28),truncate(quote.propertyType??quote.property,31)].filter(Boolean).join('  |  '),9.5,false,gray);
  put(185,693,'Generated '+report.date,8.3,false,gray);
  line(left,683,right,683,navy);
  rect(left,654,width,20,cloud);
  put(left+10,661,'SAMPLE ONLY • NOT A LIVE QUOTE',9.4,true,blue);
  put(left,636,'LOAN ASSUMPTIONS',12,'heading');
  rect(left,590,width,37,cloud);
  report.summary.forEach(([k,v],i)=>{
    const x=left+i*(width/5);if(i)line(x,596,x,621);
    put(x+9,613,k.toUpperCase(),7.5,true,gray);
    put(x+9,599,truncate(v,20),10.2,true);
  });
  function table(title,top,rows,details){
    put(left,top,title,13,'heading');top-=8;
    rect(left,top-28,width,28,navy);
    put(left+9,top-18,details,9.4,true,white);
    options.forEach((o,i)=>{
      put(at(i),top-11,'Loan '+(i+1),9.9,true,white);
      put(at(i),top-22,truncate(report.labels[i],options.length===3?26:41),7.8,false,white);
    });
    // Tighten rows when itemized fees make the report longer, so it stays on one page.
    const count=report.payment.length+report.closing.length;
    const rowH=count>24?12.9:count>19?14.2:15.4;
    rows.forEach(({title,values,style},j)=>{
      const y=Number((top-28-(j+1)*rowH).toFixed(2));
      if(style==='total'||style==='rate')rect(left,y,width,rowH,style==='total'?pale:cloud);
      else if(j%2===0)rect(left,y,width,rowH,'0.976 0.982 0.988');
      line(left,y,right,y);
      put(left+9,y+4.8,title,8.9,!!style);
      values.forEach((v,i)=>put(at(i),y+4.8,truncate(v,options.length===3?25:38),style==='total'?10.5:9.1,!!style));
    });
    const bottom=Number((top-28-rows.length*rowH).toFixed(2));
    for(let i=0;i<options.length;i++){const x=at(i)-11;line(x,bottom,x,top-28);}
    return bottom;
  }
  const afterPayment=table('MONTHLY PAYMENT COMPARISON',568,report.payment,'Loan details');
  const afterClosing=table('ESTIMATED CASH TO CLOSE',afterPayment-24,report.closing,'Closing cost details');
  rect(left,afterClosing-56,width,40,cloud);
  rect(left,afterClosing-56,3,40,blue);
  put(left+11,afterClosing-30,'WHAT STANDS OUT',9.1,true,blue);
  const lines=[''];
  for(const word of report.takeaway.split(' ')){
    const i=lines.length-1, next=[lines[i],word].filter(Boolean).join(' ');
    const textWidth=[...next].reduce((sum,c)=>sum+(reportFonts[0].widths[c.charCodeAt(0)-32]??540),0)*.0091;
    if(lines[i]&&textWidth>width-24)lines.push(word);else lines[i]=next;
  }
  lines.forEach((line,i)=>put(left+11,afterClosing-43-i*10,line,9.1));
  if(report.partial)put(left,afterClosing-72,'* Monthly payment excludes taxes, insurance or HOA dues not entered.',8.3,false,gray);
  put(left,afterClosing-(report.partial?85:72),'Cash to close excludes unlisted prepaids and initial escrow. Sample only; not an offer, approval or rate lock.',8.1,false,gray);
  put(left,afterClosing-(report.partial?97:84),titleNote,8.1,false,gray);
  line(left,54,right,54,navy);
  put(left,37,'Summit Home Loans',10,true);
  put(176,37,'801-855-8535  |  summithomeloans.com',9,false,gray);
  put(468,37,'NMLS #1790749',9,true);
  return addPdf(commands.join('\n'));
}

export function downloadSamplePdf(quote){
  const bytes=buildSamplePdf(quote);
  const blob=new Blob([bytes],{type:'application/pdf'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download='summit-mortgage-comparison-sample.pdf';
  document.body.append(link);
  link.click();link.remove();
  // Allow the browser to start saving before releasing the object URL.
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
