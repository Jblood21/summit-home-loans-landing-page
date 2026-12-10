// Draws a branded post on a canvas: the library post's image, the LO's headshot, name, title and NMLS, the
// Summit logo, company NMLS and an Equal Housing Opportunity mark. Three layouts, each in square (1080 × 1080)
// and vertical (1080 × 1920). Everything is drawn from same-origin images, so the canvas can be exported.
import {COMPANY} from './lo-rules.mjs';

export const SIZES={square:[1080,1080],vertical:[1080,1920]};
export const TEMPLATES=[
  {id:'band',label:'Photo with a navy band'},
  {id:'panel',label:'Photo on ivory, lime accent'},
  {id:'frame',label:'Full photo with a card'},
];
const C={night:'#0d263e',deep:'#13304b',azure:'#286cb5',button:'#195480',lime:'#c2d939',ivory:'#faf7f2',ink:'#183146',muted:'#4a5867',white:'#ffffff'};
const HEAD='"Summit Oswald", "Arial Narrow", sans-serif', BODY='"Summit Source Sans", system-ui, sans-serif';

export async function loadFonts(){
  try{await Promise.all([document.fonts.load(`500 48px ${HEAD}`),document.fonts.load(`600 32px ${BODY}`),document.fonts.load(`700 24px ${BODY}`)]);}catch{}
}
export function loadImage(src){
  return new Promise(ok=>{if(!src)return ok(null);const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});
}

function cover(ctx,img,x,y,w,h){
  const r=Math.max(w/img.width,h/img.height), sw=w/r, sh=h/r;
  ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
// Largest font size (down to min) that fits the text in maxW, returns the size used.
function fitText(ctx,text,maxW,size,min,weight,family){
  let s=size;
  do{ctx.font=`${weight} ${s}px ${family}`;if(ctx.measureText(text).width<=maxW)break;s-=2;}while(s>min);
  return s;
}
function wrap(ctx,text,maxW,maxLines){
  const words=String(text).split(/\s+/).filter(Boolean), lines=[];let line='';
  for(const w of words){
    const t=line?line+' '+w:w;
    if(ctx.measureText(t).width<=maxW||!line){line=t;}else{lines.push(line);line=w;}
    if(lines.length===maxLines) break;
  }
  if(line&&lines.length<maxLines) lines.push(line);
  if(lines.length===maxLines&&words.join(' ').length>lines.join(' ').length) lines[maxLines-1]=lines[maxLines-1].replace(/\s*\S*$/,'')+'…';
  return lines;
}
function headshot(ctx,img,initials,cx,cy,r,ring){
  ctx.save();
  ctx.beginPath();ctx.arc(cx,cy,r+6,0,Math.PI*2);ctx.fillStyle=ring;ctx.fill();
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
  if(img){
    // headshots are portrait: keep the face (upper part) in the circle
    const s=Math.max(2*r/img.width,2*r/img.height);
    const sw=2*r/s, sh=2*r/s;
    ctx.drawImage(img,(img.width-sw)/2,Math.max(0,(img.height-sh)*0.25),sw,sh,cx-r,cy-r,2*r,2*r);
  }else{
    ctx.fillStyle=C.azure;ctx.fillRect(cx-r,cy-r,2*r,2*r);
    ctx.fillStyle=C.white;ctx.font=`500 ${Math.round(r*0.8)}px ${HEAD}`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(initials||'',cx,cy+2);ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }
  ctx.restore();
}
// Equal Housing Opportunity mark: house with an equals sign, and the words beside it.
export function ehoMark(ctx,x,y,h,color){
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=Math.max(2,h*0.07);
  const w=h*0.9;
  ctx.beginPath();ctx.moveTo(x,y+h*0.42);ctx.lineTo(x+w/2,y);ctx.lineTo(x+w,y+h*0.42);ctx.lineTo(x+w*0.86,y+h*0.42);
  ctx.lineTo(x+w*0.86,y+h);ctx.lineTo(x+w*0.14,y+h);ctx.lineTo(x+w*0.14,y+h*0.42);ctx.closePath();ctx.stroke();
  ctx.fillRect(x+w*0.3,y+h*0.52,w*0.4,h*0.09);ctx.fillRect(x+w*0.3,y+h*0.7,w*0.4,h*0.09);
  ctx.font=`700 ${Math.round(h*0.3)}px ${BODY}`;ctx.textBaseline='middle';
  ctx.fillText('EQUAL HOUSING',x+w+h*0.25,y+h*0.32);ctx.fillText('OPPORTUNITY',x+w+h*0.25,y+h*0.72);
  const width=w+h*0.25+Math.max(ctx.measureText('EQUAL HOUSING').width,ctx.measureText('OPPORTUNITY').width);
  ctx.restore();return width;
}
function logoChip(ctx,logo,x,y,h){
  const pad=h*0.16, lh=h-pad*2, lw=logo?lh*(logo.width/logo.height||2.12):lh*2.12;
  roundRect(ctx,x,y,lw+pad*2,h,h*0.18);ctx.fillStyle=C.white;ctx.fill();
  if(logo) ctx.drawImage(logo,x+pad,y+pad,lw,lh);
  return lw+pad*2;
}
function placeholder(ctx,post,x,y,w,h){
  const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,C.deep);g.addColorStop(1,C.button);
  ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
  ctx.fillStyle=C.white;ctx.font=`500 64px ${HEAD}`;
  const lines=wrap(ctx,post?.title||'',w-160,4);
  lines.forEach((l,i)=>ctx.fillText(l,x+80,y+h/2-(lines.length-1)*40+i*80));
}

// Who and how to reach them, as shown on the image.
const idLine=p=>p.licensed&&p.nmls?`NMLS #${p.nmls}`:'Contact through the Summit office';
const companyLine=()=>`${COMPANY.name} · NMLS #${COMPANY.nmls}`;

function infoBlock(ctx,{x,y,w,h,p,head,logo,dark}){
  const fg=dark?C.white:C.ink, sub=dark?'#d4e0ea':C.muted;
  const r=Math.min(h*0.3,92), cx=x+r+8, cy=y+r+14;
  headshot(ctx,head,p.initials,cx,cy,r,dark?C.lime:C.azure);
  const tx=cx+r+36, tw=w-(tx-x);
  ctx.fillStyle=fg;
  const ns=fitText(ctx,p.name,tw,58,34,500,HEAD);ctx.fillText(p.name,tx,cy-r*0.25);
  ctx.fillStyle=sub;fitText(ctx,p.title,tw,32,22,600,BODY);ctx.fillText(p.title,tx,cy-r*0.25+ns*0.85);
  ctx.font=`600 28px ${BODY}`;ctx.fillText(idLine(p),tx,cy-r*0.25+ns*0.85+42);
  // footer row: logo, company NMLS, EHO
  const fy=y+h-78;
  const lw=logoChip(ctx,logo,x,fy,70);
  ctx.fillStyle=fg;ctx.font=`600 24px ${BODY}`;ctx.textBaseline='middle';
  const cl=companyLine(), clw=ctx.measureText(cl).width;
  ctx.fillText(cl,x+lw+24,fy+35);ctx.textBaseline='alphabetic';
  const ehoX=Math.min(x+w-260,x+lw+48+clw);
  ehoMark(ctx,ehoX,fy+8,54,fg);
}

export function drawPost(canvas,{template='band',size='square',post,postImg,head,logo,profile}){
  const [W,H]=SIZES[size];canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  ctx.textBaseline='alphabetic';ctx.textAlign='left';
  const info=size==='square'?330:420, m=56;
  if(template==='band'){
    const ih=H-info;
    postImg?cover(ctx,postImg,0,0,W,ih):placeholder(ctx,post,0,0,W,ih);
    ctx.fillStyle=C.night;ctx.fillRect(0,ih,W,info);
    ctx.fillStyle=C.lime;ctx.fillRect(0,ih,W,10);
    infoBlock(ctx,{x:m,y:ih+34,w:W-2*m,h:info-64,p:profile,head,logo,dark:true});
  }else if(template==='panel'){
    ctx.fillStyle=C.ivory;ctx.fillRect(0,0,W,H);
    const ih=H-info-2*m+10;
    ctx.save();roundRect(ctx,m,m,W-2*m,ih,28);ctx.clip();
    postImg?cover(ctx,postImg,m,m,W-2*m,ih):placeholder(ctx,post,m,m,W-2*m,ih);
    ctx.restore();
    ctx.fillStyle=C.lime;ctx.fillRect(m,m+ih+22,140,10);
    infoBlock(ctx,{x:m,y:m+ih+44,w:W-2*m,h:info-50,p:profile,head,logo,dark:false});
  }else{
    postImg?cover(ctx,postImg,0,0,W,H):placeholder(ctx,post,0,0,W,H);
    ctx.lineWidth=28;ctx.strokeStyle=C.azure;ctx.strokeRect(14,14,W-28,H-28);
    const ch=info+10, cy=H-ch-m;
    ctx.save();ctx.shadowColor='rgba(13,38,62,.35)';ctx.shadowBlur=30;
    roundRect(ctx,m,cy,W-2*m,ch,26);ctx.fillStyle=C.white;ctx.fill();ctx.restore();
    infoBlock(ctx,{x:m+30,y:cy+26,w:W-2*m-60,h:ch-50,p:profile,head,logo,dark:false});
  }
  return canvas;
}
export const toPngBlob=canvas=>new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error('Couldn’t make the image.')),'image/png'));
