from pathlib import Path
from html import escape as e
import re
d=Path('dist'); out=d/'city-creek-examples'; out.mkdir(exist_ok=True)
home=(d/'index.html').read_text()
reviews=re.search(r'href="([^"]*google.com/maps/place/[^"]*)"',home).group(1)
start=home.index('<section class="fg-hero"')
work=home.index('<section class="fg-work"',start)
paths=home.index('<section class="fg-scenarios"',work)
calc=home.index('<section class="estimate-band"',paths)
close=home.index('  <section class="whole-section whole-close"',calc)
pages=[
 dict(slug='payment', label='See My Payment', desc='The closest take on City Creek: the calculator is the first thing below the hero.', title='See what this home could cost you.', body='Get an estimate of your monthly payment and cash at closing before you make an offer.', points=['Change the price and down payment','See cash and payment together','No contact info to run it'], cta='Estimate my payment', url='#estimate', photo='city-tour.webp'),
 dict(slug='second-opinion', label='Compare My Quote', desc='A second opinion built around cash, payment, and lender fees.', title='Already have a mortgage quote?', body='See what you’re paying for the rate, what you’ll need at closing, and what you might ask the lender to clarify.', points=['Compare lender fees','Check the full monthly payment','Use your own numbers'], cta='Compare my quote', url='/compare-loan-estimates/', photo='quote-table.webp'),
 dict(slug='move-up', label='Buy Before I Sell', desc='City Creek’s structure, focused on the decision to carry two homes.', title='Can you buy before you sell?', body='Compare selling first, making an offer that depends on the sale, or carrying both homes for a while.', points=['See the cost of two payments','Compare three ways to move','Run your numbers before you call'], cta='Compare my options', url='#moving-next', photo='city-tour.webp')
]
alt=''
def buildhero(k):
 primary=f'<a class="cc-main" href="{e(k["url"],quote=True)}">{e(k["cta"])}</a>'
 return f'''<section class="cc-hero" aria-labelledby="cc-title"><img class="cc-photo" fetchpriority="high" src="/images/{e(k['photo'],quote=True)}" alt="{alt}" width="1536" height="1024"><div class="cc-shade"></div><div class="layout cc-stage"><h1 id="cc-title">{e(k['title'])}</h1><p>{e(k['body'])}</p><div class="cc-choices">{primary}<ul>{''.join('<li>'+e(x)+'</li>' for x in k['points'])}</ul></div></div></section>
 <div class="cc-proof-rail"><div class="cc-proof"><a href="{e(reviews,quote=True)}">618 Google reviews</a><span>Kaysville, Utah</span><a href="tel:+18018558535">Talk to Summit</a></div></div>
'''
def buildquote():
 return '''<section class="cc-feature" id="quote-guide"><div class="layout"><h2>Compare the same loan terms.</h2><p>Make sure the loan amount, term and lock status match. Then check these three lines before deciding which quote works for you.</p><div class="cc-comparison">
 <article><h3>Lender fees</h3><p>Look at points, origination charges, and lender credits. A lower rate can cost more upfront.</p></article>
 <article><h3>Monthly payment</h3><p>Check whether both estimates include taxes, insurance, mortgage insurance, and any other monthly costs.</p></article>
 <article><h3>Cash to close</h3><p>See what you’d have to bring after the down payment, closing costs, credits, and deposits.</p></article>
 </div><a class="cc-main" href="/compare-loan-estimates/">Put my quotes side by side</a></div></section>'''
def buildmove():
 return '''<section class="cc-feature" id="moving-next"><div class="layout"><h2>Three ways to make the move</h2><p>The question is when you’ll need the proceeds from the home you own now.</p><div class="cc-comparison">
 <article><h3>Sell first</h3><p>Know what you have for the next down payment. Work out where you’ll live if the closings don’t line up.</p></article>
 <article><h3>Make a contingent offer</h3><p>Tie the purchase to the sale of your current home if the seller agrees.</p></article>
 <article><h3>Buy first</h3><p>See what it takes to qualify and what another month carrying both homes would cost.</p></article>
 </div><a class="cc-main" href="/buy-before-you-sell/#overlap">Estimate the overlap</a></div></section>'''
for k in pages:
 dest=out/k['slug'];dest.mkdir(exist_ok=True)
 w=home[work:paths];p=home[paths:calc];c=home[calc:close]
 middle=c+p+w if k['slug']=='payment' else (buildquote()+p+w+c if k['slug']=='second-opinion' else buildmove()+w+p+c)
 page=home[:start]+buildhero(k)+middle+home[close:]
 page=re.sub(r'<title>.*?</title>',f'<title>{k["label"]} | Summit Home Loans</title>',page)
 page=page.replace('</head>','<link rel="stylesheet" href="/city-creek-examples/city.css"></head>',1).replace('class="atlas summit-whole"',f'class="atlas summit-whole cc-page cc-{k["slug"]}"',1)
 (dest/'index.html').write_text(page)
gallery=(d/'rocket-examples'/'index.html').read_text()
picks=''.join(f'<a class="chooser-option" href="/city-creek-examples/{k["slug"]}/" data-option="{k["slug"]}"><span class="number">{i:02}</span><strong>{k["label"]}</strong><span>{k["desc"]}</span></a>' for i,k in enumerate(pages,1))
gallery=re.sub(r'<nav class="chooser".*?</nav>',lambda _:f'<nav class="chooser" aria-label="Choose a homepage example">{picks}</nav>',gallery,flags=re.S)
gallery=gallery.replace('Three Rocket-Inspired Summit Homepages','Three City Creek-Inspired Summit Homepages').replace('Three Rocket-inspired homepages','Three City Creek-inspired homepages').replace('Three Summit takes on Rocket’s storefront layout. Choose a design, then switch between Desktop and Phone.','Three Summit takes on City Creek’s photo-led layout. Choose a design, then switch between Desktop and Phone.').replace('/rocket-examples/rocket.css','/city-creek-examples/city.css').replace('class="rk-gallery"','class="cc-gallery"').replace('/rocket-examples/equity/','/city-creek-examples/payment/').replace('Use My Equity','See My Payment')
(out/'index.html').write_text(gallery)
