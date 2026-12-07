#!/usr/bin/env python3
"""Render Summit's silent, caption-led affordability explainer and its cover.
Requires Pillow, Node/sharp, and FFmpeg with libx264. Run from any directory.
"""
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
MEDIA=ROOT/'dist'/'media'
W,H,FPS=1280,720,24
DURATIONS=[5,8,7.5,8,5.5]
NAVY='#102b47'
DEEP='#092038'
BLUE='#255780'
BRIGHT='#d6ea76'
IVORY='#fcfaf7'
STONE='#f4f2ee'
RULE='#dfd8cc'
INK='#132e49'
MUTED='#475a6b'
SOFT='#dbe9ee'
MINT='#e7ebd9'
WHITE='#ffffff'

@lru_cache(None)
def face(size, weight=500, name='inter'):
    font=ImageFont.truetype(str(ROOT/'dist'/'fonts'/f'{name}-latin.woff2'),size)
    try: font.set_variation_by_axes([weight])
    except OSError: pass
    return font

def txt(d,x,y,s,size,color=INK,weight=500,font='inter',anchor='lt'):
    d.text((x,y),s,font=face(size,weight,font),fill=color,anchor=anchor)

def rr(d,box,r,fill,outline=None,width=1):
    d.rounded_rectangle(box,r,fill=fill,outline=outline,width=width)

def line(d,xy,col=RULE,width=2):
    d.line(xy,fill=col,width=width)

def logo_width_logo(d,im,logo,dark=False):
    if dark:
        rr(d,(62,29,240,109),7,IVORY)
        im.paste(logo,(62+(178-logo.width)//2,29+(80-logo.height)//2),logo)
    else:
        im.paste(logo,(64,37),logo)

def frame_base(stage,t,logo,dark=False):
    im=Image.new('RGB',(W,H),NAVY if dark else IVORY)
    d=ImageDraw.Draw(im)
    logo_width_logo(d,im,logo,dark)
    num=f'{stage+1:02} / 05'
    txt(d,1215,59,num,22,SOFT if dark else MUTED,700,anchor='rt')
    if dark:
        line(d,(64,124,1216,124),'#3e5a74')
    else:
        line(d,(64,124,1216,124))
    for i in range(5):
        x=64+i*232
        rr(d,(x,690,x+224,695),2,'#56718a' if dark else '#dedbd3')
        frac=1 if i<stage else (min(1,t/DURATIONS[stage]) if i==stage else 0)
        if frac>0:
            rr(d,(x,690,max(x+1,int(x+224*frac)),695),2,BRIGHT if dark else BLUE)
    return im,d

def foot(d,lines,dark=False):
    y=605 if len(lines)==2 else 620
    for row in lines:
        txt(d,64,y,row,38,IVORY if dark else INK,590)
        y+=40

def move(t,delay=0,length=.45,dist=9):
    p=max(0,min(1,(t-delay)/length))
    return round(dist*(1-p)**3)

def h1(d,text,y=156,dark=False,size=62):
    txt(d,63,y,text,size,IVORY if dark else INK,760,'manrope')

def mini_icon(d,x,y,scale=1,fill=SOFT):
    points=[(x,y+44*scale),(x+55*scale,y),(x+110*scale,y+44*scale)]
    line(d,points,fill,max(2,int(4*scale)))
    line(d,((x+14*scale,y+38*scale),(x+14*scale,y+99*scale),(x+96*scale,y+99*scale),(x+96*scale,y+38*scale)),fill,max(2,int(4*scale)))
    rr(d,(x+47*scale,y+60*scale,x+65*scale,y+99*scale),2,None,fill,max(2,int(4*scale)))

def scene(stage,t,logo):
    dark=stage in (0,3,4)
    im,d=frame_base(stage,t,logo,dark)
    if stage==0:
        lift=move(t)
        txt(d,63,188+lift,'Will this home',101,IVORY,800,'manrope')
        txt(d,63,303+lift,'fit your budget?',101,BRIGHT,800,'manrope')
        rr(d,(942,189,1217,490),19,'#153a5c','#496782',2)
        mini_icon(d,997,245,1.47,SOFT)
        for i,h in enumerate([26,44,68]):
            left=1000+33*i
            rr(d,(left,443-h,left+19,443),3,BRIGHT if i==2 else '#779bbc')
        line(d,(996,449,1166,449),'#617d98',2)
        foot(d,['Start with your budget. Then add up what the home will cost.'],True)
    elif stage==1:
        h1(d,'Find your monthly housing limit.',size=62)
        rr(d,(64,244,747,542),14,WHITE,RULE,2)
        items=[('Take-home pay','$8,000'),('Debt payments','−$500'),('Other living expenses','−$3,400'),('Planned savings','−$900')]
        for i,(label,amount) in enumerate(items):
            top=270+i*68
            if i: line(d,(90,top-9,721,top-9),RULE)
            txt(d,91,top,label,34,INK,660)
            txt(d,718,top,amount,34,INK if not i else MUTED,680,anchor='rt')
        y=244+move(t,.18,.52,16)
        rr(d,(772,y,1216,y+298),14,BRIGHT)
        txt(d,807,y+31,'Housing limit',35,INK,740,'manrope')
        txt(d,807,y+118,'$3,200',88,INK,800,'manrope')
        txt(d,808,y+225,'per month',31,INK,620)
        foot(d,['Leave out housing costs the new home will replace.'])
    elif stage==2:
        h1(d,'Add up the cost of the home.',size=62)
        y=252+move(t,0,.55,14)
        for x,w,label,amt,description,color in [
          (64,545,'Mortgage payment','$2,212','Principal and interest',WHITE),
          (633,583,'Other housing costs','$800','Tax, insurance, utilities and repairs',STONE)
        ]:
            rr(d,(x,y,x+w,y+210),13,color,RULE,2)
            txt(d,x+28,y+26,label,33,INK,660)
            txt(d,x+28,y+72,amt,67,INK,800,'manrope')
            txt(d,x+28,y+151,description,28,MUTED,590)
        rr(d,(64,482,1216,553),8,SOFT)
        txt(d,90,500,'Full monthly cost',33,INK,740)
        txt(d,1188,494,'$3,012',51,INK,800,'manrope',anchor='rt')
        foot(d,['Include HOA dues and mortgage insurance if they apply.'])
    elif stage==3:
        h1(d,'Compare the two.',dark=True,size=70)
        rr(d,(64,253,1216,554),16,'#153959','#476680',2)
        txt(d,94,285,'$3,012',82,IVORY,800,'manrope')
        txt(d,1185,285,'$3,200',82,IVORY,800,'manrope',anchor='rt')
        txt(d,96,383,'Monthly cost',34,SOFT,600)
        txt(d,1183,383,'Housing limit',34,SOFT,600,anchor='rt')
        rr(d,(95,447,1185,466),8,BRIGHT)
        fill=0.94125*(1-(1-min(1,t/.85))**3)
        if fill>0:
            rr(d,(95,447,round(95+1090*fill),466),8,'#86b3d2')
        txt(d,1183,486,'$188 of room per month',39,BRIGHT,780,'manrope',anchor='rt')
        foot(d,['That’s $188 of room in this example. Is that enough for you?'],True)
    else:
        lift=move(t)
        h1(d,'Run it with your numbers.',y=199+lift,dark=True,size=82)
        rr(d,(64,383+lift,1216,469+lift),11,BRIGHT)
        txt(d,94,405+lift,'Try the Home Affordability calculator',44,INK,800,'manrope')
        foot(d,['Start with take-home pay, actual spending and what you save.'],True)
    return im

def render():
    MEDIA.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory() as tmp:
        path=Path(tmp)/'logo.png'
        subprocess.run(['node','-e',"require('sharp')(process.argv[1]).resize(157,69,{fit:'inside'}).png().toFile(process.argv[2])",
          str(ROOT/'dist'/'images'/'summit-logo.svg'),str(path)],check=True)
        logo=Image.open(path).convert('RGBA')
        out=MEDIA/'home-budget-overview.mp4'
        enc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-crf','20','-preset','fast','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],stdin=subprocess.PIPE)
        try:
            for stage,duration in enumerate(DURATIONS):
                for f in range(round(duration*FPS)):
                    frame=scene(stage,f/FPS,logo)
                    enc.stdin.write(frame.tobytes())
            enc.stdin.close()
        finally:
            status=enc.wait()
        if status: raise SystemExit(status)
        scene(0,1,logo).save(MEDIA/'home-budget-overview.webp','WEBP',quality=88,method=6)

if __name__=='__main__':
    render()
