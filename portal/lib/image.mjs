// Image handling for the LO area, node built-ins only.
// - decodePng: strict PNG reader (8-bit RGB/RGBA, not interlaced). Only the pixels survive; every text, EXIF,
//   colour-profile or other ancillary chunk is dropped.
// - encodeJpeg: baseline JPEG encoder (4:4:4, standard tables). Writes only JFIF, quantisation, frame, Huffman
//   and scan segments, so the output carries no metadata at all.
// - stripJpegMetadata: drops APP1–APP15 and comment segments from a JPEG without decoding it (used for
//   thumbnails the importer fetches from Instagram, Facebook or YouTube).
import {inflateSync} from 'node:zlib';

export const HEADSHOT={width:353,height:401}; // matches the existing photos in dist/images/team/
const MAX_SIDE=4096, MAX_PIXELS=16_000_000;

// ---- CRC-32 (PNG chunk check) ----
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
export function crc32(buf){let c=0xffffffff;for(const b of buf)c=CRC_TABLE[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}

const PNG_SIG=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
export const isPng=buf=>Buffer.isBuffer(buf)&&buf.length>8&&buf.subarray(0,8).equals(PNG_SIG);
export const isJpeg=buf=>Buffer.isBuffer(buf)&&buf.length>4&&buf[0]===0xff&&buf[1]===0xd8&&buf[2]===0xff;

export function decodePng(buf){
  if(!isPng(buf)) throw new Error('Not a PNG image.');
  let pos=8,ihdr=null;const idat=[];
  while(pos<buf.length){
    if(pos+12>buf.length) throw new Error('Damaged PNG.');
    const len=buf.readUInt32BE(pos), type=buf.subarray(pos+4,pos+8).toString('latin1');
    if(len>buf.length-pos-12) throw new Error('Damaged PNG.');
    const data=buf.subarray(pos+8,pos+8+len);
    if(crc32(buf.subarray(pos+4,pos+8+len))!==buf.readUInt32BE(pos+8+len)) throw new Error('Damaged PNG (checksum).');
    pos+=12+len;
    if(type==='IHDR'){
      if(len!==13) throw new Error('Damaged PNG.');
      ihdr={width:data.readUInt32BE(0),height:data.readUInt32BE(4),depth:data[8],color:data[9],comp:data[10],filter:data[11],interlace:data[12]};
    }else if(type==='IDAT') idat.push(data);
    else if(type==='IEND') break;
    // everything else (tEXt, iTXt, zTXt, eXIf, iCCP, tIME, pHYs …) is ignored and never copied
  }
  if(!ihdr) throw new Error('Damaged PNG.');
  const {width,height,depth,color,comp,filter,interlace}=ihdr;
  if(!width||!height||width>MAX_SIDE||height>MAX_SIDE||width*height>MAX_PIXELS) throw new Error('Image is too large.');
  if(depth!==8||![2,6].includes(color)||comp||filter||interlace) throw new Error('Use an 8-bit RGB or RGBA PNG.');
  const bpp=color===6?4:3, stride=width*bpp, expected=height*(stride+1);
  let raw;
  try{raw=inflateSync(Buffer.concat(idat),{maxOutputLength:expected});}catch{throw new Error('Damaged PNG data.');}
  if(raw.length!==expected) throw new Error('Damaged PNG data.');
  const rgba=Buffer.alloc(width*height*4);
  let prev=Buffer.alloc(stride);
  for(let y=0;y<height;y++){
    const f=raw[y*(stride+1)], line=Buffer.from(raw.subarray(y*(stride+1)+1,(y+1)*(stride+1)));
    for(let i=0;i<stride;i++){
      const a=i>=bpp?line[i-bpp]:0, b=prev[i], c=i>=bpp?prev[i-bpp]:0;
      let v;
      switch(f){
        case 0:v=0;break; case 1:v=a;break; case 2:v=b;break; case 3:v=(a+b)>>1;break;
        case 4:{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);v=pa<=pb&&pa<=pc?a:pb<=pc?b:c;break;}
        default:throw new Error('Damaged PNG data.');
      }
      line[i]=(line[i]+v)&255;
    }
    for(let x=0;x<width;x++){
      const o=(y*width+x)*4,s=x*bpp;
      rgba[o]=line[s];rgba[o+1]=line[s+1];rgba[o+2]=line[s+2];rgba[o+3]=bpp===4?line[s+3]:255;
    }
    prev=line;
  }
  return {width,height,rgba};
}

// ---- Baseline JPEG encoder ----
const ZZ=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63];
const Q_LUMA=[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99];
const Q_CHROMA=[17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99,...Array(32).fill(99)];
const DC_L={bits:[0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0],vals:[0,1,2,3,4,5,6,7,8,9,10,11]};
const DC_C={bits:[0,3,1,1,1,1,1,1,1,1,1,0,0,0,0,0],vals:[0,1,2,3,4,5,6,7,8,9,10,11]};
const AC_L={bits:[0,2,1,3,3,2,4,3,5,5,4,4,0,0,1,0x7d],vals:[0x01,0x02,0x03,0x00,0x04,0x11,0x05,0x12,0x21,0x31,0x41,0x06,0x13,0x51,0x61,0x07,0x22,0x71,0x14,0x32,0x81,0x91,0xa1,0x08,0x23,0x42,0xb1,0xc1,0x15,0x52,0xd1,0xf0,0x24,0x33,0x62,0x72,0x82,0x09,0x0a,0x16,0x17,0x18,0x19,0x1a,0x25,0x26,0x27,0x28,0x29,0x2a,0x34,0x35,0x36,0x37,0x38,0x39,0x3a,0x43,0x44,0x45,0x46,0x47,0x48,0x49,0x4a,0x53,0x54,0x55,0x56,0x57,0x58,0x59,0x5a,0x63,0x64,0x65,0x66,0x67,0x68,0x69,0x6a,0x73,0x74,0x75,0x76,0x77,0x78,0x79,0x7a,0x83,0x84,0x85,0x86,0x87,0x88,0x89,0x8a,0x92,0x93,0x94,0x95,0x96,0x97,0x98,0x99,0x9a,0xa2,0xa3,0xa4,0xa5,0xa6,0xa7,0xa8,0xa9,0xaa,0xb2,0xb3,0xb4,0xb5,0xb6,0xb7,0xb8,0xb9,0xba,0xc2,0xc3,0xc4,0xc5,0xc6,0xc7,0xc8,0xc9,0xca,0xd2,0xd3,0xd4,0xd5,0xd6,0xd7,0xd8,0xd9,0xda,0xe1,0xe2,0xe3,0xe4,0xe5,0xe6,0xe7,0xe8,0xe9,0xea,0xf1,0xf2,0xf3,0xf4,0xf5,0xf6,0xf7,0xf8,0xf9,0xfa]};
const AC_C={bits:[0,2,1,2,4,4,3,4,7,5,4,4,0,1,2,0x77],vals:[0x00,0x01,0x02,0x03,0x11,0x04,0x05,0x21,0x31,0x06,0x12,0x41,0x51,0x07,0x61,0x71,0x13,0x22,0x32,0x81,0x08,0x14,0x42,0x91,0xa1,0xb1,0xc1,0x09,0x23,0x33,0x52,0xf0,0x15,0x62,0x72,0xd1,0x0a,0x16,0x24,0x34,0xe1,0x25,0xf1,0x17,0x18,0x19,0x1a,0x26,0x27,0x28,0x29,0x2a,0x35,0x36,0x37,0x38,0x39,0x3a,0x43,0x44,0x45,0x46,0x47,0x48,0x49,0x4a,0x53,0x54,0x55,0x56,0x57,0x58,0x59,0x5a,0x63,0x64,0x65,0x66,0x67,0x68,0x69,0x6a,0x73,0x74,0x75,0x76,0x77,0x78,0x79,0x7a,0x82,0x83,0x84,0x85,0x86,0x87,0x88,0x89,0x8a,0x92,0x93,0x94,0x95,0x96,0x97,0x98,0x99,0x9a,0xa2,0xa3,0xa4,0xa5,0xa6,0xa7,0xa8,0xa9,0xaa,0xb2,0xb3,0xb4,0xb5,0xb6,0xb7,0xb8,0xb9,0xba,0xc2,0xc3,0xc4,0xc5,0xc6,0xc7,0xc8,0xc9,0xca,0xd2,0xd3,0xd4,0xd5,0xd6,0xd7,0xd8,0xd9,0xda,0xe2,0xe3,0xe4,0xe5,0xe6,0xe7,0xe8,0xe9,0xea,0xf2,0xf3,0xf4,0xf5,0xf6,0xf7,0xf8,0xf9,0xfa]};
for(const t of [DC_L,DC_C,AC_L,AC_C]) if(t.bits.reduce((a,b)=>a+b)!==t.vals.length) throw new Error('JPEG table mismatch.');

function huffCodes({bits,vals}){
  const out=new Map();let code=0,k=0;
  for(let len=1;len<=16;len++){for(let i=0;i<bits[len-1];i++)out.set(vals[k++],[code++,len]);code<<=1;}
  return out;
}
const scaleQ=(table,quality)=>{
  const q=Math.min(100,Math.max(1,Math.round(quality))), s=q<50?5000/q:200-2*q;
  return table.map(v=>Math.min(255,Math.max(1,Math.floor((v*s+50)/100))));
};
const COS=(()=>{const c=[];for(let u=0;u<8;u++){c[u]=[];for(let x=0;x<8;x++)c[u][x]=(u?1:Math.SQRT1_2)/2*Math.cos((2*x+1)*u*Math.PI/16);}return c;})();
const category=v=>{let a=Math.abs(v),n=0;while(a){n++;a>>=1;}return n;};

export function encodeJpeg({width,height,rgba},{quality=86}={}){
  if(!width||!height||width>65535||height>65535) throw new Error('Bad image size.');
  const qL=scaleQ(Q_LUMA,quality), qC=scaleQ(Q_CHROMA,quality);
  const dcL=huffCodes(DC_L),dcC=huffCodes(DC_C),acL=huffCodes(AC_L),acC=huffCodes(AC_C);
  const out=[];let acc=0,nbits=0;
  const put=(code,len)=>{
    acc=(acc<<len)|code;nbits+=len;
    while(nbits>=8){const b=(acc>>(nbits-8))&255;out.push(b);if(b===255)out.push(0);nbits-=8;acc&=(1<<nbits)-1;}
  };
  const block=new Float64Array(64), tmp=new Float64Array(64), coef=new Int32Array(64);
  const comp=[{q:qL,dc:dcL,ac:acL,pred:0},{q:qC,dc:dcC,ac:acC,pred:0},{q:qC,dc:dcC,ac:acC,pred:0}];
  const px=(x,y)=>{
    const o=(Math.min(y,height-1)*width+Math.min(x,width-1))*4, a=rgba[o+3]/255;
    // transparent pixels are flattened onto white
    return [rgba[o]*a+255*(1-a),rgba[o+1]*a+255*(1-a),rgba[o+2]*a+255*(1-a)];
  };
  for(let by=0;by<height;by+=8) for(let bx=0;bx<width;bx+=8){
    const ycc=[new Float64Array(64),new Float64Array(64),new Float64Array(64)];
    for(let y=0;y<8;y++) for(let x=0;x<8;x++){
      const [r,g,b]=px(bx+x,by+y), i=y*8+x;
      ycc[0][i]=0.299*r+0.587*g+0.114*b-128;
      ycc[1][i]=-0.168736*r-0.331264*g+0.5*b;
      ycc[2][i]=0.5*r-0.418688*g-0.081312*b;
    }
    for(let c=0;c<3;c++){
      const C=comp[c], f=ycc[c];
      // separable DCT: rows then columns
      for(let y=0;y<8;y++) for(let u=0;u<8;u++){let s=0;for(let x=0;x<8;x++)s+=COS[u][x]*f[y*8+x];tmp[y*8+u]=s;}
      for(let u=0;u<8;u++) for(let v=0;v<8;v++){let s=0;for(let y=0;y<8;y++)s+=COS[v][y]*tmp[y*8+u];block[v*8+u]=s;}
      for(let k=0;k<64;k++){const n=ZZ[k];coef[k]=Math.round(block[n]/C.q[n]);}
      const diff=coef[0]-C.pred;C.pred=coef[0];
      const cat=category(diff);
      put(...C.dc.get(cat));
      if(cat) put(diff<0?diff+(1<<cat)-1:diff,cat);
      let run=0;
      for(let k=1;k<64;k++){
        const v=coef[k];
        if(!v){run++;continue;}
        while(run>15){put(...C.ac.get(0xf0));run-=16;}
        const s=category(v);
        put(...C.ac.get((run<<4)|s));
        put(v<0?v+(1<<s)-1:v,s);
        run=0;
      }
      if(run) put(...C.ac.get(0x00));
    }
  }
  if(nbits) put((1<<(8-nbits))-1,8-nbits); // pad with 1-bits
  const seg=(marker,body)=>{const b=Buffer.from(body);const h=Buffer.alloc(4);h[0]=0xff;h[1]=marker;h.writeUInt16BE(b.length+2,2);return Buffer.concat([h,b]);};
  const dht=(cls,id,t)=>[(cls<<4)|id,...t.bits,...t.vals];
  return Buffer.concat([
    Buffer.from([0xff,0xd8]),
    seg(0xe0,[0x4a,0x46,0x49,0x46,0,1,1,0,0,1,0,1,0,0]),
    seg(0xdb,[0,...ZZ.map(n=>qL[n]),1,...ZZ.map(n=>qC[n])]),
    seg(0xc0,[8,height>>8,height&255,width>>8,width&255,3,1,0x11,0,2,0x11,1,3,0x11,1]),
    seg(0xc4,[...dht(0,0,DC_L),...dht(1,0,AC_L),...dht(0,1,DC_C),...dht(1,1,AC_C)]),
    seg(0xda,[3,1,0x00,2,0x11,3,0x11,0,63,0]),
    Buffer.from(out),
    Buffer.from([0xff,0xd9]),
  ]);
}

// Lists the marker segments before the scan, e.g. ['APP0','DQT','SOF0','DHT','SOS'] (used by tests and the importer).
export function jpegSegments(buf){
  if(!isJpeg(buf)) throw new Error('Not a JPEG image.');
  const names={0xc0:'SOF0',0xc1:'SOF1',0xc2:'SOF2',0xc4:'DHT',0xdb:'DQT',0xdd:'DRI',0xda:'SOS',0xfe:'COM'};
  const list=[];let pos=2;
  while(pos<buf.length){
    if(buf[pos]!==0xff) throw new Error('Damaged JPEG.');
    const m=buf[pos+1];
    if(m===0xff){pos++;continue;}
    const len=buf.readUInt16BE(pos+2);
    if(len<2||pos+2+len>buf.length) throw new Error('Damaged JPEG.');
    list.push({marker:m,name:names[m]||(m>=0xe0&&m<=0xef?'APP'+(m-0xe0):'0x'+m.toString(16)),start:pos,end:pos+2+len});
    if(m===0xda) break;
    pos+=2+len;
  }
  if(!list.length||list.at(-1).marker!==0xda) throw new Error('Damaged JPEG.');
  return list;
}
export function jpegSize(buf){
  const sof=jpegSegments(buf).find(s=>s.marker>=0xc0&&s.marker<=0xc3);
  if(!sof) throw new Error('Damaged JPEG.');
  return {height:buf.readUInt16BE(sof.start+5),width:buf.readUInt16BE(sof.start+7)};
}
export function stripJpegMetadata(buf){
  const segs=jpegSegments(buf);
  const keep=[Buffer.from([0xff,0xd8])];
  for(const s of segs){
    const drop=(s.marker>=0xe1&&s.marker<=0xef)||s.marker===0xfe;
    if(!drop) keep.push(buf.subarray(s.start,s.marker===0xda?buf.length:s.end));
  }
  return Buffer.concat(keep);
}

// Small PNG writer (RGBA, no filtering). Used by tests and fixtures; output has no metadata chunks.
import {deflateSync} from 'node:zlib';
export function encodePng({width,height,rgba}){
  const chunk=(type,data)=>{const t=Buffer.from(type,'latin1'),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(data.length);c.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([l,t,data,c]);};
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width,0);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;
  const raw=Buffer.alloc(height*(width*4+1));
  for(let y=0;y<height;y++) rgba.copy(raw,y*(width*4+1)+1,y*width*4,(y+1)*width*4);
  return Buffer.concat([PNG_SIG,chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
