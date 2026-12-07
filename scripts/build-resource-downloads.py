#!/usr/bin/env python3
"""Build Summit's hand-write, US Letter buyer resources."""
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

REPO=Path(__file__).resolve().parents[1]
DEST=REPO/'dist/downloads'
DEST.mkdir(exist_ok=True)
for name,path in {
 'SummitSans':'/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
 'SummitBold':'/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
 'SummitTitle':'/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',
}.items(): pdfmetrics.registerFont(TTFont(name,path))

INK='#102d46'
BLUE='#275e93'
BODY='#334c60'
STONE='#f6f3ee'
LINE='#c9d3da'
X=48
W=516

def color(hex): return HexColor(hex)
def text(c,x,y,s,size=12,font='SummitSans',fill=INK):
    c.setFont(font,size);c.setFillColor(color(fill));c.drawString(x,y,s)
def lines(c,x,y,s,width=W,size=12,leading=17,font='SummitSans',fill=BODY):
    chunks=[]; row=''
    for word in s.split():
        test=f'{row} {word}'.strip()
        if pdfmetrics.stringWidth(test,font,size)>width and row:
            chunks.append(row);row=word
        else: row=test
    if row: chunks.append(row)
    for row in chunks:
        text(c,x,y,row,size,font,fill);y-=leading
    return y
def rule(c,x,y,width=W,stroke=LINE):
    c.setStrokeColor(color(stroke));c.setLineWidth(.6);c.line(x,y,x+width,y)
def blue_link(c,x,y,label,url):
    size=10.5
    text(c,x,y,label,size,'SummitBold',BLUE)
    width=pdfmetrics.stringWidth(label,'SummitBold',size)
    c.setStrokeColor(color(BLUE));c.setLineWidth(.35);c.line(x,y-2,x+width,y-2)
    c.linkURL(url,(x,y-5,x+width,y+11),relative=0)
def footer(c,resource=None):
    rule(c,X,51)
    blue_link(c,X,33,'Summit Home Loans  |  801-855-8535','tel:+18018558535')
    if resource: blue_link(c,352,33,*resource)
    else: blue_link(c,452,33,'summithomeloans.com','https://summithomeloans.com/')
def base(output,title,subtitle,logo):
    c=canvas.Canvas(str(DEST/output),pagesize=letter,invariant=1)
    c.setTitle(title+' | Summit Home Loans');c.setAuthor('Summit Home Loans')
    c.setSubject('Printable homebuyer worksheet')
    c.drawImage(logo,X,704,width=132,height=62.25,mask='auto')
    c.setStrokeColor(color(BLUE));c.setLineWidth(1.5);c.line(X,690,X+W,690)
    text(c,X,639,title,32,'SummitTitle')
    lines(c,X,610,subtitle,size=13,leading=18)
    return c
def heading(c,y,title,blurb=None):
    text(c,X,y,title,19,'SummitTitle')
    if blurb: lines(c,X,y-20,blurb,size=11,leading=15)
def band(c,y,label,value=None):
    c.setFillColor(color(STONE));c.rect(X,y-42,W,42,fill=1,stroke=0)
    text(c,X+13,y-15,label,10.5,'SummitBold')
    if value: text(c,X+13,y-32,value,11,'SummitSans',BODY)
def field(c,x,y,width,label):
    text(c,x,y,label,10.5,'SummitBold')
    rule(c,x,y-24,width)
def checkbox(c,y,phrase):
    c.setStrokeColor(color(BLUE));c.setLineWidth(.95);c.rect(X+1,y-2,11,11,fill=0,stroke=1)
    lines(c,X+23,y,phrase,width=W-23,size=11.6,leading=15)
def first(logo):
    c=base('first-home-checklist.pdf','Before you buy your first home',
        'Write down what you can spend, then check what you’ll need before you make an offer.',logo)
    heading(c,555,'Set your numbers')
    field(c,X,519,246,'Monthly payment I’m comfortable with')
    field(c,X+270,519,246,'Cash I have set aside')
    field(c,X,473,246,'Cash I want left after closing')
    field(c,X+270,473,246,'When I’d like to move')
    heading(c,407,'Before you make an offer')
    todo=[
      'Add taxes, insurance, any HOA dues and mortgage insurance to the payment.',
      'Estimate cash to close. Keep moving costs and a repair cushion separate.',
      'Ask a lender what they need to verify for preapproval and when to update it.',
      'Ask your agent what earnest money is due and when it’s due.',
      'Check inspection, appraisal and financing dates with your agent before you sign.',
      'Ask how to get a written Loan Estimate once you’ve picked a property.'
    ]
    for i,item in enumerate(todo):checkbox(c,369-i*31,item)
    heading(c,183,'What do I need answered next?')
    for y in (151,126,101):rule(c,X,y)
    footer(c)
    c.showPage();c.save()
def move(logo):
    c=base('move-up-planning-worksheet.pdf','Buy your next home',
        'Put the sale and purchase side by side. See what changes if the dates don’t line up.',logo)
    heading(c,555,'Write down both sides')
    for i,(left,right) in enumerate([
      ('Expected sale price','Target purchase price'),
      ('Mortgage payoff and estimated selling costs','Cash to close on the next home'),
      ('Expected cash left from the sale','Cash available before the sale closes'),
      ('Current full monthly housing payment','Next full monthly housing payment')
    ]):
        field(c,X,522-i*43,246,left);field(c,X+270,522-i*43,246,right)
    heading(c,320,'Compare three ways to move')
    todo=[
      'Sell first. What will I do if I need temporary housing?',
      'Make the offer contingent on selling. What dates do both contracts need?',
      'Buy first. Could I carry both homes if the sale takes longer than expected?'
    ]
    for i,item in enumerate(todo): checkbox(c,287-i*30,item)
    band(c,192,'Extra current-home payments if I buy first','30 days:  $____________    60 days:  $____________    90 days:  $____________')
    field(c,X,119,W,'What would make me change plans?')
    footer(c)
    c.showPage();c.save()
def compare(logo):
    c=base('compare-loan-estimates-worksheet.pdf','Compare two Loan Estimates',
        'Start with the same loan amount, term and rate type. Check the quote date and whether each rate is locked.',logo)
    header_y=558; label_w=268
    c.setFillColor(color(INK));c.rect(X,header_y-24,W,24,fill=1,stroke=0)
    text(c,X+10,header_y-16,'What to compare',11,'SummitBold','#ffffff')
    text(c,X+label_w+11,header_y-16,'Estimate A',11,'SummitBold','#ffffff')
    text(c,X+label_w+135,header_y-16,'Estimate B',11,'SummitBold','#ffffff')
    labels=[
      'Lender and date issued',
      'Loan amount, term and fixed or adjustable rate (p. 1)',
      'Interest rate and rate lock status (p. 1)',
      'Estimated total monthly payment (p. 1)',
      'Taxes, insurance or HOA paid separately (p. 1)',
      'Points and other origination charges (p. 2)',
      'Lender credits (p. 2)',
      'Estimated cash to close (p. 2)',
      'APR (p. 3)',
      'Total paid in 5 years (p. 3)',
      'Principal paid in 5 years (p. 3)'
    ]
    for i,label in enumerate(labels):
        y=header_y-24-i*28
        if i%2==0:
            c.setFillColor(color(STONE));c.rect(X,y-28,W,28,fill=1,stroke=0)
        rule(c,X,y-28)
        text(c,X+10,y-17,label,10.2,'SummitSans')
    c.setStrokeColor(color(LINE));c.setLineWidth(.6)
    for split in (label_w,label_w+124):c.line(X+split,header_y-24,X+split,header_y-24-28*len(labels))
    lines(c,X,201,'If you expect to keep the loan for about five years, subtract the principal paid from the total paid in five years to compare borrowing costs over that time.',size=11.5,leading=16)
    text(c,X,168,"For an adjustable-rate mortgage, the form assumes the rate won’t change.",10,"SummitSans",BODY)
    field(c,X,150,246,'Estimated five-year cost: A');field(c,X+270,150,246,'Estimated five-year cost: B')
    field(c,X,106,W,'What accounts for the biggest difference?')
    footer(c,('CFPB: Loan Estimate explainer','https://www.consumerfinance.gov/owning-a-home/loan-estimate/'))
    c.showPage();c.save()

if __name__=='__main__':
    with TemporaryDirectory(prefix='summit-pdf-') as tmp:
        logo_path=Path(tmp)/'summit-logo.png'
        subprocess.run(['inkscape',str(REPO/'dist/images/summit-logo.svg'),'--export-width=650','--export-filename='+str(logo_path)],check=True,capture_output=True)
        logo=ImageReader(str(logo_path))
        for build in (first,move,compare): build(logo)
