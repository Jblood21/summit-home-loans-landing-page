from pathlib import Path
from html import escape as e
import re
dist=Path('dist'); root=dist/'rocket-examples'; root.mkdir(exist_ok=True)
home=(dist/'index.html').read_text()
source=(dist/'homepage-options'/'index.html').read_text()
reviews=re.search(r'href="([^"]*google.com/maps/place/[^"]*)"',home).group(1)
items=[
 dict(slug='equity', label='Use My Equity', desc='Closest to Rocket’s home-equity-led first screen.', h='Put your home equity to work.', copy='Compare keeping your current mortgage with replacing it. See what each option could change about your payment and cash available.', cta='Explore my equity options', target='#equity-guide', theme='equity', tiles=[('photo','summit-foothills.webp',''),('photo','quote-table.webp',''),('photo','team-dillan.webp','Dillan Lewis, Summit principal broker')], lead='Compare before you refinance', extra='A lower payment does not automatically mean a lower total cost.', lower=[('Keep or replace your mortgage?','See the costs and timing that matter before changing your loan.','/refinance/','Compare refinance options'),('Bring a quote you already have','Line up the payment, fees and cash needed before you choose.','/compare-loan-estimates/','Compare my quotes')]),
 dict(slug='buy',label='Buying a Home',desc='Same storefront structure, led by price and payment.',h='Know what you can spend before you shop.',copy='See the monthly payment and what you’d need at closing before you make an offer.',cta='Estimate my payment',target='#estimate',theme='buy',tiles=[('photo','team-ridge.webp','Ridge Lewis, Summit mortgage advisor'),('photo','summit-foothills.webp',''),('photo','quote-table.webp','')],lead='Start where you are',extra='Buying your first home and buying your next one start with different questions.',lower=[('Buying your first home','Work out the down payment, closing costs and how much you want left in savings.','/first-time-buyers/','Estimate upfront costs'),('Using your VA benefit','Find out what to check about eligibility and cash before you make an offer.','/va-home-loans/','Explore VA home loans')]),
 dict(slug='move',label='Buying Before You Sell',desc='Keeps the Rocket layout but replaces one photo tile with a useful number.',h='Found your next home before you sold yours?',copy='Compare selling first, making a contingent offer, or buying first. See what each choice does to cash and timing.',cta='Compare my options',target='/buy-before-you-sell/',theme='move',tiles=[('photo','summit-foothills.webp',''),('number','$5,400','Three months of current-home payments at $1,800 a month.'),('photo','team-dillan.webp','Dillan Lewis, Summit principal broker')],lead='Put both homes on the same page',extra='The order of the two closings can matter as much as the new payment.',lower=[('What if the sale takes longer?','Use your current payment, estimated new payment, and the months of overlap to see the total.','/buy-before-you-sell/#overlap','Estimate two payments'),('Talk to Summit before you make an offer','Have your current payment, estimated sale proceeds, and the address of the next home handy.','tel:+18018558535','Talk to a mortgage advisor')]),
]
icons={
'equity':'<path d="M3 10.5 12 3l9 7.5V21H3Z M9 16h6m-3-3v6"/>',
'buy':'<path d="M2.5 11.5 12 3l9.5 8.5M5 10v11h14V10m-10 11v-7h6v7"/>',
'refi':'<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>'}
def icon(k):return f'<span class="rk-icon rk-icon-{k}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">{icons[k]}</svg></span>'
def tiles(entries):
 out=[]
 for i,(kind,a,b) in enumerate(entries):
  if kind=='photo':
   c='rk-person' if a.startswith('team-') else ''
   out.append(f'<div class="rk-shot rk-shot-{i+1} {c}"><img src="/images/{e(a,quote=True)}" alt="{e(b,quote=True)}" {"fetchpriority=\"high\"" if i==1 else ""}></div>')
  else:
   out.append(f'<div class="rk-shot rk-shot-{i+1} rk-number"><strong>{e(a)}</strong><span>{e(b)}</span></div>')
 return ''.join(out)
def hero(d):
 paths=[('equity','Use my equity','/refinance/#equity'),('buy','Buy a home','/buy/'),('refi','Refinance','/refinance/')]
 paths[0]=('equity','Use my equity','#equity-guide' if d['slug']=='equity' else '/rocket-examples/equity/#equity-guide')
 # The goal links deliberately take visitors outside the example and into working Summit paths.
 link_row=''.join(f'<a href="{u}">{icon(k)}<strong>{lab}</strong></a>' for k,lab,u in paths)
 blocks=''.join(f'<article class="rk-practical"><h3>{e(title)}</h3><p>{e(desc)}</p><a href="{e(url,quote=True)}">{e(label)}</a></article>' for title,desc,url,label in d['lower'])
 return f'''<section class="rk-hero" aria-labelledby="rk-title"><div class="layout rk-grid">
 <div class="rk-copy"><h1 id="rk-title">{e(d['h'])}</h1><div class="rk-offer"><p>{e(d['copy'])}</p><a class="rk-primary" href="{e(d['target'],quote=True)}">{e(d['cta'])}</a></div><a class="rk-proof" href="{e(reviews,quote=True)}">618 Google reviews</a></div>
 <div class="rk-collage" aria-label="Summit Home Loans">{tiles(d['tiles'])}</div>
</div></section>
<section class="rk-goals"><div class="layout"><nav class="rk-goal-links" aria-label="Mortgage goals">{link_row}</nav></div></section>
<section class="rk-value" id="{'equity-guide' if d['slug']=='equity' else 'goal-guide'}"><div class="layout"><h2>{e(d['lead'])}</h2><p>{e(d['extra'])}</p><div class="rk-practical-grid">{blocks}</div></div></section>
'''
for d in items:
 p=root/d['slug'];p.mkdir(exist_ok=True)
 a=home.index('<section class="fg-hero"')
 b=home.index('<section class="fg-work"',a)
 page=home[:a]+hero(d)+home[b:]
 page=re.sub(r'<title>.*?</title>',f'<title>{d["label"]} | Summit Home Loans</title>',page)
 page=page.replace('</head>','<link rel="stylesheet" href="/rocket-examples/rocket.css"></head>',1)
 page=page.replace('class="atlas summit-whole"','class="atlas summit-whole rk-page rk-'+d['theme']+'"',1)
 page=re.sub(r'<header class="masthead">.*?</header>',lambda m:m.group(0).replace('<a href="/tools/">Tools</a><a href="/realtors/">For Realtors</a><a href="/about/">About</a>','<a href="/rocket-examples/equity/#equity-guide">Home equity</a><a href="/tools/">Tools</a><a href="/loan-options/">Loan options</a>'),page,count=1,flags=re.S)
 (p/'index.html').write_text(page)
tiles_nav=''.join(f'<a class="chooser-option" href="/rocket-examples/{d["slug"]}/" data-option="{d["slug"]}"><span class="number">{i:02}</span><strong>{d["label"]}</strong><span>{d["desc"]}</span></a>' for i,d in enumerate(items,1))
source=re.sub(r'<nav class="chooser".*?</nav>',lambda _:f'<nav class="chooser" aria-label="Choose a homepage example">{tiles_nav}</nav>',source,flags=re.S)
source=source.replace('Five Summit Homepage Designs','Three Rocket-Inspired Summit Homepages').replace('Five Summit homepage designs','Three Rocket-inspired homepages').replace('Same offer and next step. Five different ways to put them in front of a borrower.','Three Summit takes on Rocket’s storefront layout. Choose a design, then switch between Desktop and Phone.').replace('Warm Editorial','Use My Equity').replace('/homepage-options/editorial/','/rocket-examples/equity/').replace('</head>','<link rel="stylesheet" href="/rocket-examples/rocket.css"></head>',1).replace('<body>','<body class="rk-gallery">',1)
(root/'index.html').write_text(source)
