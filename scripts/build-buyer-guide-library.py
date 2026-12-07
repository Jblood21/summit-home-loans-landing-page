"""Build private-preview loan guides and Utah city resource pages from reviewed data."""
from collections import defaultdict
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
import json,re

D=Path('dist')
CITY_ORDER=['Davis','Weber','Cache','Box Elder','Morgan']
PRODUCT_PATH={
 'conventional':'/mortgage-loans/conventional-loans/','fha':'/mortgage-loans/fha-loans/',
 'high-balance':'/mortgage-loans/high-balance-loans/','jumbo':'/mortgage-loans/jumbo-loans/',
 'usda':'/mortgage-loans/usda-loans/','commercial':'/mortgage-loans/commercial-loans/',
 'construction':'/mortgage-loans/construction-loans/','doctor':'/mortgage-loans/doctor-loans/',
 'other':'/mortgage-loans/more/','va-home-loans':'/va-home-loans/',
 'reverse-mortgage':'/reverse-mortgage/','refinance':'/refinance/'
}
LABEL={
 'Davis':'From North Salt Lake to the Wasatch foothills',
 'Weber':'From Ogden and the valley to the Great Salt Lake side of the county',
 'Cache':'Logan and nearby Cache Valley communities',
 'Box Elder':'Brigham City and other northern Wasatch Front communities',
 'Morgan':'Morgan and the community along the Weber River'
}
def e(s): return escape(str(s),quote=True)
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def url(s):
 if not isinstance(s,str):return None
 if s.startswith('/') and not s.startswith('//'):return s
 p=urlsplit(s)
 if p.scheme in ('http','https') and p.netloc and not p.username and not p.password:return s
 return None
def checked(v):
 dt=date.fromisoformat(v)
 return dt.strftime('%B ')+str(dt.day)+dt.strftime(', %Y')
def read(folder):
 rows=[]
 for p in sorted(Path(folder).glob('*.json')):
  data=json.loads(p.read_text())
  assert isinstance(data,list),p
  rows.extend(data)
 return rows
def anchor(target,label):
 target=url(target)
 return f'<a href="{e(target)}">{e(label)}</a>' if target else e(label)
def headings(title,intro,crumb=''):
 return f'<section class="resource-hero"><div class="layout">{crumb}<h1>{e(title)}</h1><p>{e(intro)}</p></div></section>'
def source_list(list_,v):
 parts=[f'<li>{anchor(x.get("url"),x.get("label","Source"))}</li>' for x in list_ if url(x.get("url"))]
 return f'<section class="resource-sources"><h2>Sources</h2><p>Last checked <time datetime="{e(v)}">{e(checked(v))}</time>.</p><ul>{"".join(parts)}</ul></section>'
def write(route,title,desc,body,trail):
 assert route.startswith('/') and route.endswith('/')
 p=D/route.strip('/')
 p.mkdir(parents=True,exist_ok=True)
 ld={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i,"name":n,"item":"https://summithomeloans.com"+r} for i,(n,r) in enumerate(trail,1)]}
 jsonld=json.dumps(ld,ensure_ascii=False).replace('<','\\u003c')
 (p/'index.html').write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="{e(desc)}"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"><title>{e(title)} | Summit Home Loans</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/architecture.css"><link rel="stylesheet" href="/whole.css"><link rel="stylesheet" href="/resource-library.css"><link rel="stylesheet" href="/summit-modern-system.css"><script type="application/ld+json">{jsonld}</script></head>{header}<main id="main">{body}</main>{footer}''')

base=(D/'licensing/index.html').read_text()
header=base[base.index('<body'):base.index('<main')]
header=header.replace('<body class="atlas">','<body class="atlas summit-resource-library">')
footer=base[base.index('<footer'):]
root=('Summit Home Loans','/')
def card(route,title,detail):
 return f'<li><a href="{e(route)}"><h3>{e(title)}</h3><p>{e(detail)}</p></a></li>'
def listing(title,cards):
 return f'<section class="resource-list"><h2>{e(title)}</h2><ul class="resource-grid">{cards}</ul></section>'

products=read('content/loan-guides')
pmap={}
for x in products:
 k=x['slug']
 assert k in PRODUCT_PATH and k not in pmap,(k,'duplicate or unknown')
 assert x['verified'] and x['intro'] and x['fit'] and x['next'] and x['summit'] and x['points'] and x['faq'] and x['sources'],k
 pmap[k]=x
 route=PRODUCT_PATH[k]
 title=x['title']
 def dl(rows):return ''.join(f'<div><dt>{e(a["label"])}</dt><dd>{e(a["detail"])}</dd></div>' for a in rows)
 faq=''.join(f'<details><summary>{e(a["question"])}</summary><p>{e(a["answer"])}</p></details>' for a in x['faq'])
 existing_links = {
   'va-home-loans':'<a href="https://www.va.gov/housing-assistance/home-loans/how-to-request-coe/">Request a VA Certificate of Eligibility</a>',
   'reverse-mortgage':'<a href="https://www.hud.gov/housing-counseling">Find a HUD-approved housing counselor</a>',
   'other':'<a href="/invest/">Run the numbers on a rental</a>',
   'refinance':'<a href="/quote-review/">Ask us to review your quote</a>',
 }
 ctas='<div class="resource-actions"><a class="atlas-button lime" href="tel:+18018558535">Talk to a Summit advisor</a><a href="/#rate-quote">Prepare a rate quote</a></div>'
 more=existing_links.get(k,'')
 body=headings(title,x['intro'],'<a class="crumb" href="/loan-options/">Loan options</a>')+f'''<div class="layout resource-columns"><div class="resource-primary"><section><h2>Who this loan may fit</h2><p>{e(x['fit'])}</p></section><section><h2>What to compare</h2><dl class="resource-dl">{dl(x['points'])}</dl></section><section class="resource-faq"><h2>Common questions</h2>{faq}</section>{source_list(x['sources'],x['verified'])}</div><aside class="resource-next"><h2>How Summit can help</h2><p>{e(x['summit'])}</p><h3>What to have ready</h3><p>{e(x['next'])}</p>{ctas}{f'<p>{more}</p>' if more else ''}</aside></div>'''
 write(route,title,x['intro'],body,[root,('Loan options','/loan-options/'),(title,route)])
if pmap:
 categories=[
  ('Buying a home',['conventional','fha','va-home-loans','usda','high-balance','jumbo']),
  ('Building or financing a different kind of property',['construction','doctor','commercial','other']),
  ('Already own a home',['refinance','reverse-mortgage'])
 ]
 groups=''.join(listing(label,''.join(card(PRODUCT_PATH[k],pmap[k]['title'],pmap[k]['intro']) for k in keys if k in pmap)) for label,keys in categories if any(k in pmap for k in keys))
 intro='Compare the loan options Summit can help you explore. See who each may fit, what to bring, and which costs to compare before you decide.'
 body=headings('Mortgage loan options',intro,'<a class="crumb" href="/buy/">Buy a home</a>')+f'<div class="layout resource-hub">{groups}<section class="resource-next"><h2>Not sure which loan fits?</h2><p>Start with what you want to do and what fits your monthly budget. We can help you narrow the options.</p><div class="resource-actions"><a class="atlas-button lime" href="tel:+18018558535">Talk to a Summit advisor</a><a href="/home-plan/">Build a Home Plan</a></div></section></div>'
 write('/loan-options/','Mortgage loan options',intro,body,[root,('Loan options','/loan-options/')])

cities=read('content/city-guides')
counties=defaultdict(list)
seen=set()
def locality_rows(rows):
 parts=[]
 for x in rows:
  phone=x.get('phone')
  digits=re.sub(r'\D','',str(phone or ''))
  call=f' <a class="resource-phone" href="tel:+{("1" if len(digits)==10 else "")+digits}">{e(phone)}</a>' if len(digits)==10 or (len(digits)==11 and digits.startswith('1')) else ''
  details=x.get('detail','')
  parts.append(f'<div><dt>{anchor(x.get("url"),x["label"])}{call}</dt><dd>{e(details)}</dd></div>')
 return ''.join(parts)
address_help = '''<details class="resource-provider-help"><summary>Check electric and gas service by address</summary><p>For electricity, start with your current bill or the <a href="https://commerce.utah.gov/ocs/learn-about-your-service-provider/electric-utilities/">Utah electric utility directory</a>. A municipal system or cooperative may serve the address instead of Rocky Mountain Power.</p><p>If the address is served by <a href="https://www.rockymountainpower.net/about/contact-us/more-contacts.html">Rocky Mountain Power</a>, residential service is <a href="tel:+18882217070">888-221-7070</a>. For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.</p></details>'''
for x in cities:
 city=x['name']
 county=x['county']
 key=x['slug']
 assert county in CITY_ORDER and re.fullmatch(r'[a-z0-9-]+',key) and key not in seen,(county,key)
 seen.add(key)
 assert x['verified'] and x['intro'] and x['buyerNote'] and x['utilities'] and x['schools'] and x['places'] and x['sources'],key
 county_route=f'/utah/{slug(county)}-county/'
 route=f'/utah/{key}/'
 title=f'Buying a home in {city}, Utah'
 intro=x['intro']
 body=headings(title,intro,f'<a class="crumb" href="{county_route}">{e(county)} County</a>')+f'''<div class="layout resource-columns"><div class="resource-primary"><section><h2>Setting up utilities in {e(city)}</h2><dl class="resource-dl">{locality_rows(x['utilities'])}</dl>{address_help}</section><section><h2>Schools and attendance boundaries</h2><p>Use the school district’s address tool to confirm the assigned school for a specific home.</p><dl class="resource-dl">{locality_rows(x['schools'])}</dl></section><section><h2>Places to get to know</h2><dl class="resource-dl">{locality_rows(x['places'])}</dl></section>{source_list(x['sources'],x['verified'])}</div><aside class="resource-next"><h2>Before you buy in {e(city)}</h2><p>{e(x['buyerNote'])}</p><div class="resource-actions"><a class="atlas-button lime" href="/home-plan/">Build my Home Plan</a><a href="tel:+18018558535">Ask Summit about a home</a></div></aside></div>'''
 write(route,title,'Homebuyer guide to '+city+', Utah: local utilities, schools, public places and what to check before buying.',body,[root,('Northern Utah city guides','/utah/'),(county+' County',county_route),(city,route)])
 counties[county].append((route,city,x['intro']))
for county in CITY_ORDER:
 if not counties[county]:continue
 route=f'/utah/{slug(county)}-county/'
 title=f'{county} County homebuyer guides'
 intro=LABEL[county]+'. Find the city you’re considering for local utility contacts, schools, and places to visit.'
 cards=''.join(card(path,city,desc) for path,city,desc in sorted(counties[county],key=lambda x:x[1]))
 write(route,title,intro,headings(title,intro,'<a class="crumb" href="/utah/">Northern Utah city guides</a>')+f'<div class="layout resource-hub">{listing("Explore the cities",cards)}</div>',[root,('Northern Utah city guides','/utah/'),(county+' County',route)])
if counties:
 intro='Get to know the city you’re considering. Find local utility contacts, links to schools, and what to verify at a specific address before you buy.'
 cards=''.join(card(f'/utah/{slug(k)}-county/',f'{k} County',LABEL[k]) for k in CITY_ORDER if counties[k])
 write('/utah/','Northern Utah city guides',intro,headings('Northern Utah city guides',intro,'<a class="crumb" href="/buy/">Buy a home</a>')+f'<div class="layout resource-hub">{listing("Explore by county",cards)}</div>',[root,('Northern Utah city guides','/utah/')])
print(f'Rendered {len(pmap)} loan guides and {len(seen)} city guides across {sum(bool(v) for v in counties.values())} counties')
