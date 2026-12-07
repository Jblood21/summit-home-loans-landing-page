#!/usr/bin/env python3
"""Build the Summit refinance and HECM one-page print worksheets."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'dist' / 'downloads'
FONT = Path('/usr/share/fonts/truetype')
for label, path in {
    'Title': 'dejavu/DejaVuSerif.ttf',
    'Regular': 'liberation/LiberationSans-Regular.ttf',
    'Bold': 'liberation/LiberationSans-Bold.ttf',
}.items():
    pdfmetrics.registerFont(TTFont(label, str(FONT / path)))

NAVY, BLUE, BODY, LINE, STONE = ('#102d46', '#275e93', '#334c60', '#bccbd5', '#f5f3ef')
WHITE = '#ffffff'
X, W = 48, 516

def put(c, x, y, s, size=11.4, font='Regular', color=BODY):
    c.setFont(font, size)
    c.setFillColor(HexColor(color))
    c.drawString(x, y, s)

def para(c, x, y, s, width=W, size=11.4, leading=15, font='Regular', color=BODY):
    words = s.split()
    row = ''
    for word in words:
        enclosed = f'{row} {word}'.strip()
        if row and pdfmetrics.stringWidth(enclosed, font, size) > width:
            put(c,x,y,row,size,font,color)
            y -= leading
            row = word
        else:
            row = enclosed
    if row:
        put(c,x,y,row,size,font,color)
        y -= leading
    return y

def rule(c, y, x=X, w=W, color=LINE, line=.65):
    c.setLineWidth(line)
    c.setStrokeColor(HexColor(color))
    c.line(x,y,x+w,y)

def band(c, y, title, body):
    c.setFillColor(HexColor(STONE))
    c.rect(X,y-60,W,60,fill=1,stroke=0)
    c.setFillColor(HexColor(BLUE))
    c.rect(X,y-60,3,60,fill=1,stroke=0)
    put(c,X+13,y-17,title,11.1,'Bold',NAVY)
    assert para(c,X+13,y-34,body,W-28,size=10.5,leading=13) >= y-62

def field(c,x,y,w,title):
    put(c,x,y,title,11,'Bold',NAVY)
    rule(c,y-23,x,w)

def check(c,x,y,phrase,w=W,size=11):
    c.setStrokeColor(HexColor(BLUE))
    c.setLineWidth(.85)
    c.rect(x,y-1,9,9,fill=0,stroke=1)
    return para(c,x+17,y,phrase,w-17,size=size,leading=14)

def heading(c,y,title):
    put(c,X,y,title,18,'Title',NAVY)

def link(c,x,y,label,url,size=9.3):
    put(c,x,y,label,size,'Bold',BLUE)
    c.linkURL(url,(x,y-3,x+pdfmetrics.stringWidth(label,'Bold',size),y+10),relative=0)

def page(filename, title, description, logo):
    c = Canvas(str(OUT / filename), pagesize=letter, invariant=1)
    c.setTitle(f'{title} | Summit Home Loans')
    c.setAuthor('Summit Home Loans LLC')
    c.setSubject('Printable Summit Home Loans worksheet')
    c.setFillColor(HexColor(WHITE))
    c.rect(0,0,612,792,fill=1,stroke=0)
    iw,ih=logo.getSize()
    c.drawImage(logo, X,704, width=121,height=121*ih/iw,mask='auto')
    rule(c,691,color=BLUE,line=1.4)
    size=min(32,32*W/pdfmetrics.stringWidth(title,'Title',32))
    put(c,X,642,title,size,'Title',NAVY)
    para(c,X,615,description,size=13,leading=17)
    return c

def finish(c, learn, url):
    rule(c,67)
    put(c,X,51,'Summit Home Loans LLC  |  NMLS #1790749',10,'Bold',NAVY)
    label='801-855-8535'
    link(c,455,51,label,'tel:+18018558535')
    put(c,X,38,'375 N Main St, Suite 201, Kaysville, UT 84037',9.3)
    link(c,355,38,'myloanteam@summithomeloans.com','mailto:myloanteam@summithomeloans.com')
    link(c,X,24,learn,url,8.8)
    c.showPage()
    c.save()

def refinance(logo):
    c=page('refinance-checklist.pdf','Is it worth refinancing?',
        'Use this worksheet to compare what you have now with what you’d get next.',logo)
    heading(c,574,'What do you want to change?')
    for x,t,w in [(X,'Lower my payment',150),(211,'Pay off the loan sooner',170),(391,'Take cash out',154)]:
        check(c,x,550,t,w)
    for x,t,w in [(X,'Switch to a fixed rate',190),(265,'Other:',120)]:
        check(c,x,529,t,w)
    rule(c,527,318,246)
    heading(c,489,'Write down your current loan')
    for i,(left,right) in enumerate([
        ('Remaining balance','Current interest rate'),
        ('Principal and interest each month','Years left on the loan'),
        ('Total payment, including any escrow','How long I expect to keep the home'),
    ]):
        y=466-i*37
        field(c,X,y,245,left)
        field(c,319,y,245,right)
    heading(c,350,'Compare the new loan')
    field(c,X,326,160,'New loan balance')
    field(c,226,326,159,'New interest rate and term')
    field(c,405,326,159,'New monthly payment')
    field(c,X,290,245,'Closing costs, even if financed')
    field(c,319,290,245,'Cash due at closing')
    band(c,256,'How long to earn back the cost?',
        'For a lower-payment refinance, divide net refinancing costs by monthly savings. Exclude escrow deposits and include costs rolled into the loan. A longer term can still cost more overall.')
    heading(c,177,'Before you call')
    check(c,X,155,'Find your current mortgage statement, tax bill and insurance amount.')
    check(c,X,136,'Ask which income and asset records your advisor needs and how to send them securely.')
    end=check(c,X,117,'Ask for a Loan Estimate. Compare the new term, fees and when you’d break even.')
    assert end >= 100
    field(c,X,97,W,'My biggest question')
    finish(c,'CFPB: How to read a Loan Estimate','https://www.consumerfinance.gov/owning-a-home/loan-estimate/')

def reverse(logo):
    c=page('reverse-mortgage-checklist.pdf','Is a reverse mortgage right for you?',
       'Use this checklist to prepare for a conversation about an FHA-insured Home Equity Conversion Mortgage (HECM).',logo)
    heading(c,563,'Start with the people who live there')
    check(c,X,538,'Talk with the people you want involved. What happens if you move, need long-term care or die?')
    check(c,X,507,'Ask what the loan would mean for a spouse, anyone else in the home, and your heirs.')
    check(c,X,483,'Schedule the required session with a HUD-approved reverse mortgage counselor.')
    assert para(c,X+17,461,'HECM borrowers must be at least 62. Ask the counselor about a younger spouse.',W-17,size=11) >= 445
    heading(c,438,'Compare how you’d get the money')
    assert para(c,X,417,'A fixed-rate HECM pays one lump sum. An adjustable-rate HECM can offer a line of credit, monthly advances, or both. Ask how much you could access upfront and later.',size=11.4) >= 385
    band(c,382,'Compare the cost, not just the proceeds',
        'Ask for estimated upfront costs and what you could owe over time. Compare staying put without borrowing, downsizing, and other ways to use your home equity.')
    heading(c,297,'Budget for the home you want to keep')
    assert para(c,X,274,'You still need to live in the home as your primary residence, keep it in good repair, and stay current on property taxes, homeowners insurance and any other required property charges.',size=11.4) >= 237
    heading(c,223,'Find these for your conversation')
    check(c,X,199,'Current mortgage or home equity statement, if you have one.')
    check(c,X,179,'Property tax bill, insurance amount and any HOA dues.')
    check(c,X,159,'Names on the property title and any trust documents, if they apply.')
    field(c,X,124,W,'What do I want to ask my counselor?')
    rule(c,78)
    finish(c,'HUD: HECM information and counselor directory','https://www.hud.gov/hud-partners/single-family-hecmhome')

if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory(prefix='summit-checklists-') as tmp:
        png=Path(tmp) / 'logo.png'
        subprocess.run(['inkscape',str(ROOT/'dist/images/summit-logo.svg'),'--export-width=650','--export-filename='+str(png)],check=True,capture_output=True)
        logo=ImageReader(str(png))
        refinance(logo)
        reverse(logo)
