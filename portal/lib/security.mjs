// Security primitives for the Summit portal prototype. node:crypto only, no dependencies.
import {scrypt as scryptCb,randomBytes,timingSafeEqual,createHash,createHmac,createCipheriv,createDecipheriv} from 'node:crypto';

// ---- Passwords: scrypt with a unique random salt per password ----
const SCRYPT={N:1<<15,r:8,p:1,keylen:64};
const scrypt=(pw,salt,keylen,opts)=>new Promise((ok,fail)=>scryptCb(pw,salt,keylen,opts,(e,k)=>e?fail(e):ok(k)));
const maxmem=N=>256*N*8+(1<<20);

export async function hashPassword(password,{N=SCRYPT.N}={}){
  if(typeof password!=='string'||!password) throw new Error('Password required.');
  const salt=randomBytes(16);
  const key=await scrypt(password.normalize('NFKC'),salt,SCRYPT.keylen,{N,r:SCRYPT.r,p:SCRYPT.p,maxmem:maxmem(N)});
  return ['scrypt',N,SCRYPT.r,SCRYPT.p,salt.toString('base64'),key.toString('base64')].join('$');
}

// Always does the full scrypt work, so a wrong user and a wrong password take the same time.
const DUMMY='scrypt$32768$8$1$'+Buffer.alloc(16).toString('base64')+'$'+Buffer.alloc(64).toString('base64');
export async function verifyPassword(password,stored){
  const parts=String(stored||DUMMY).split('$');
  if(parts.length!==6||parts[0]!=='scrypt') return false;
  const [,N,r,p,salt,key]=parts;
  const expected=Buffer.from(key,'base64');
  const got=await scrypt(String(password??'').normalize('NFKC'),Buffer.from(salt,'base64'),expected.length,
    {N:Number(N),r:Number(r),p:Number(p),maxmem:maxmem(Number(N))});
  return stored!=null&&got.length===expected.length&&timingSafeEqual(got,expected);
}

export function passwordProblem(password,email=''){
  if(typeof password!=='string'||password.length<12) return 'Use at least 12 characters.';
  if(password.length>200) return 'Use 200 characters or fewer.';
  const local=String(email).split('@')[0].toLowerCase();
  if(local.length>=4&&password.toLowerCase().includes(local)) return 'Don’t include your email name in the password.';
  return '';
}

export const tempPassword=()=>randomBytes(12).toString('base64url'); // 16 characters, shown once, must be changed
export const token=(n=32)=>randomBytes(n).toString('base64url');
export const sha256=v=>createHash('sha256').update(v).digest();
export const safeEqual=(a,b)=>{const x=sha256(String(a??'')),y=sha256(String(b??''));return timingSafeEqual(x,y);};

// ---- TOTP (RFC 6238, SHA-1, 6 digits, 30 s) ----
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(buf){
  let bits=0,value=0,out='';
  for(const byte of buf){value=(value<<8)|byte;bits+=8;while(bits>=5){out+=B32[(value>>>(bits-5))&31];bits-=5;}}
  if(bits>0) out+=B32[(value<<(5-bits))&31];
  return out;
}
export function base32Decode(str){
  const clean=String(str).toUpperCase().replace(/[\s=-]/g,'');
  let bits=0,value=0;const out=[];
  for(const c of clean){const i=B32.indexOf(c);if(i<0)throw new Error('Bad base32.');value=(value<<5)|i;bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}}
  return Buffer.from(out);
}
export const totpStep=(ms,step=30)=>Math.floor(ms/1000/step);
export function totpAt(secret,counter,digits=6){
  const msg=Buffer.alloc(8);msg.writeBigUInt64BE(BigInt(counter));
  const h=createHmac('sha1',secret).update(msg).digest();
  const o=h[h.length-1]&15;
  const n=((h[o]&127)<<24)|(h[o+1]<<16)|(h[o+2]<<8)|h[o+3];
  return String(n%10**digits).padStart(digits,'0');
}
export const totp=(secret,ms)=>totpAt(secret,totpStep(ms));
// Returns the matched step (allowing one step of clock drift) or -1. Callers reject steps already used.
export function verifyTotp(secret,code,ms,lastStep=-1){
  if(!/^\d{6}$/.test(String(code??''))) return -1;
  const now=totpStep(ms);
  for(const s of [now-1,now,now+1]){
    if(s<=lastStep) continue;
    if(safeEqual(totpAt(secret,s),code)) return s;
  }
  return -1;
}

// ---- Encryption at rest: AES-256-GCM, key from the environment ----
// Blob layout: "SPE1" | key id (8 bytes) | IV (12) | tag (16) | ciphertext. The AAD binds a blob to its record.
const MAGIC=Buffer.from('SPE1');
export function keyFromBase64(b64,name='PORTAL_ENC_KEY'){
  const key=Buffer.from(String(b64||''),'base64');
  if(key.length!==32) throw new Error(name+' must be 32 random bytes, base64 encoded.');
  return key;
}
export function keyring(current,previous=[]){
  const make=k=>({id:sha256(Buffer.concat([Buffer.from('summit-portal-key-id'),k])).subarray(0,8),key:k});
  const cur=make(current);
  const all=new Map([[cur.id.toString('hex'),cur]]);
  for(const k of previous){const e=make(k);all.set(e.id.toString('hex'),e);}
  return {current:cur,all};
}
export function seal(ring,plaintext,aad){
  const iv=randomBytes(12);
  const c=createCipheriv('aes-256-gcm',ring.current.key,iv);
  c.setAAD(Buffer.from(aad));
  const ct=Buffer.concat([c.update(plaintext),c.final()]);
  return Buffer.concat([MAGIC,ring.current.id,iv,c.getAuthTag(),ct]);
}
export function open(ring,blob,aad){
  if(!Buffer.isBuffer(blob)||blob.length<40||!blob.subarray(0,4).equals(MAGIC)) throw new Error('Not an encrypted portal file.');
  const entry=ring.all.get(blob.subarray(4,12).toString('hex'));
  if(!entry) throw new Error('This file was encrypted with a key that isn’t loaded.');
  const d=createDecipheriv('aes-256-gcm',entry.key,blob.subarray(12,24));
  d.setAAD(Buffer.from(aad));
  d.setAuthTag(blob.subarray(24,40));
  return Buffer.concat([d.update(blob.subarray(40)),d.final()]); // throws if anything was altered
}
export const sealJson=(ring,value,aad)=>seal(ring,Buffer.from(JSON.stringify(value),'utf8'),aad).toString('base64');
export const openJson=(ring,b64,aad)=>JSON.parse(open(ring,Buffer.from(b64,'base64'),aad).toString('utf8'));

// ---- Upload type check by content (magic bytes), not by name ----
const HEIC_BRANDS=new Set(['heic','heix','hevc','hevx','heim','heis','mif1','msf1']);
export const UPLOAD_TYPES={
  pdf:{mime:'application/pdf',ext:['.pdf']},
  jpg:{mime:'image/jpeg',ext:['.jpg','.jpeg']},
  png:{mime:'image/png',ext:['.png']},
  heic:{mime:'image/heic',ext:['.heic','.heif']},
};
export function detectType(buf){
  if(!Buffer.isBuffer(buf)||buf.length<12) return null;
  if(buf.subarray(0,5).toString('latin1')==='%PDF-') return 'pdf';
  if(buf[0]===0xff&&buf[1]===0xd8&&buf[2]===0xff) return 'jpg';
  if(buf.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))) return 'png';
  if(buf.subarray(4,8).toString('latin1')==='ftyp'&&HEIC_BRANDS.has(buf.subarray(8,12).toString('latin1'))) return 'heic';
  return null;
}
export function typeForName(name){
  const ext=(String(name).toLowerCase().match(/\.[a-z0-9]{1,5}$/)||[''])[0];
  return Object.entries(UPLOAD_TYPES).find(([,t])=>t.ext.includes(ext))?.[0]??null;
}
