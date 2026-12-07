from pathlib import Path
from html import escape as e
from subprocess import check_output
import re
root=Path('dist')
old=check_output(['git','show','1c0206f0c3a6f9efafdd1259520b0fb62a112625:dist/index.html'],text=True)
head=old.split('<body')[0].replace("style-src 'self';","style-src 'self'; font-src 'self';").replace('<script type="module" src="/reviews.mjs"></script>','').replace('Get a monthly payment and cash-to-close estimate, then talk through the numbers with Summit Home Loans in Kaysville, Utah.','Compare a mortgage quote or estimate your monthly payment and cash to close with Summit Home Loans.').replace('</head>','<link rel="stylesheet" href="/architecture.css"></head>')
google='https://www.google.com/maps/place/Summit%2BHome%2BLoans/@41.0407314,-111.9444552,15z/data=!4m2!3m1!1s0x0%3A0x213f3d40e74405a1?place_id=ChIJv_x7yxgBU4cRoQVE50A9PyE'
phone='tel:+18018558535'
live='https://summithomeloans.com'
navs=[('/buy/','Buy a home'),('/refinance/','Refinance'),('/loan-options/','Loan options'),('/mortgage-rates/','Rates'),('/tools/','Tools'),('/about/','About Summit')]
def link(href, label):
    return f'<a href="{e(href,quote=True)}">{e(label)}</a>'
def nav():
    links=''.join(link(*x) for x in navs)
    return f'<a class="skip" href="#main">Skip to content</a><header class="masthead"><div class="layout"><a class="brand" href="/" aria-label="Summit Home Loans home"><img src="/images/summit-logo.svg" width="165" height="57" alt="Summit Home Loans"></a><nav aria-label="Main navigation" class="desktop-links">{links}</nav><a class="mast-call" href="{phone}">Call Summit</a><details class="mobile-links"><summary>Menu</summary><nav aria-label="Mobile navigation">{links}</nav></details></div></header>'
def footer():
    groups=[('Explore',navs),('Popular', [('/first-time-buyers/','First-time buyers'),('/buy-before-you-sell/','Buy before you sell'),('/compare-loan-estimates/','Compare a Loan Estimate'),('/reviews/','Google reviews'),('/realtors/','Realtor resources'),('/sitemap/','Site map')]),('Company',[('/about/','About and contact'),('/privacy-policy/','Privacy policy'),('/terms-and-conditions/','Terms'),('https://www.nmlsconsumeraccess.org/','NMLS Consumer Access')])]
    cols=''.join('<div><strong>'+e(k)+'</strong>'+''.join(link(*x) for x in vals)+'</div>' for k,vals in groups)
    return f'<footer class="atlas-footer"><div class="layout footer-cols"><div><strong>Summit Home Loans LLC</strong><address>375 N Main St, Suite 201<br>Kaysville, UT 84037</address>{link(phone,"801-855-8535")}<small>Company NMLS #1790749</small></div>{cols}</div></footer>'
def card(h,title,desc):
    return f'<a class="route-card" href="{e(h,quote=True)}"><h3>{e(title)}</h3><p>{e(desc)}</p></a>'
paths=[
('/first-time-buyers/','Buying your first home','Work out the cash you’ll need before you start shopping.'),
('/buy-before-you-sell/','Buying before you sell','See whether it makes sense to sell first or carry two payments for a while.'),
('/compare-loan-estimates/','Already have a quote?','See which numbers to compare before you choose a lender.'),
('/refinance/','Keeping the home you own','Decide whether a different loan or payment is worth the cost.')]
proof=f'<section class="proof-strip" aria-label="Google reviews"><div class="layout proof-inner"><div><span class="google-mark" aria-hidden="true">G</span><strong>618 Google reviews</strong></div><a href="{e(google,quote=True)}">Read full reviews on Google</a></div></section>'
estimate=re.search(r'<section class="estimate-band".*?</section>',old,re.S)[0].replace('What would it cost you to buy?','What would this house cost you each month?').replace('Talk through my estimate','Ask Summit about this payment').replace('Run the numbers for the home you’re looking at. Change any assumption and see what happens to the payment and cash needed.','Enter the price of a home you’re considering. See the monthly cost and how much you’d need at closing, without giving us your email.')
home=f'''<section class="v6-hero"><div class="layout hero-stage"><div class="hero-message"><p class="kicker">Independent mortgage broker</p><h1>Hometown service.<br><em>Wholesale pricing.</em></h1><p class="premise">Already have a mortgage quote? We’ll compare it with options from wholesale lenders, including what you’ll pay each month and what you’ll bring to closing.</p><div class="hero-buttons"><a class="atlas-button lime" href="/compare-loan-estimates/">Compare my quote</a><a class="atlas-button quiet" href="#estimate">Estimate my payment</a></div></div><div class="hero-art"><img src="/images/quote-table.webp" width="1500" height="1000" fetchpriority="high" alt="Two buyers comparing paperwork at their kitchen table"><div class="proof-card"><strong>Same rate. Different deal.</strong><span>Compare the payment, lender fees and cash to close.</span></div></div></div></section>
{proof}
<section class="route-section"><div class="layout"><h2>What are you working out?</h2><div class="route-grid">{''.join(card(*x) for x in paths)}</div></div></section>
{estimate}
<section class="end-panel"><div class="layout"><div><h2>Were you referred to someone at Summit?</h2><p>Find your loan officer or call the Summit office and ask for them by name.</p></div><a class="atlas-button lime" href="/about/">Find your loan officer</a></div></section>'''
def write(path,body, title=None, intro=None, detail=''):
    tag=head
    if title:
        tag=re.sub(r'<title>[^<]+</title>',lambda m:f'<title>{e(title)} | Summit Home Loans</title>',tag)
        tag=re.sub(r'<meta name="description" content="[^"]*">',lambda m:f'<meta name="description" content="{e(intro,quote=True)}">',tag)
        tag=tag.replace('<script type="module" src="/payment.mjs"></script>','')
        body=f'<section class="atlas-intro"><div class="layout"><a class="crumb" href="/">Summit Home Loans</a><h1>{e(title)}</h1><p>{e(intro)}</p>{detail}</div></section>'+body
    if path=='compare-loan-estimates':
        tag=tag.replace('</head>','<script type="module" src="/quote.mjs"></script></head>')
    f=root/path/'index.html';f.parent.mkdir(exist_ok=True,parents=True)
    f.write_text(f'{tag}<body class="atlas">{nav()}<main id="main">{body}</main>{footer()}</body></html>\n')
def section(title, entries):
    return f'<section class="route-section"><div class="layout"><h2>{e(title)}</h2><div class="route-grid">{''.join(card(*x) for x in entries)}</div></div></section>'
def prose(s):
    return '<section class="route-section"><div class="layout prose">'+s+'</div></section>'
call=f'<a class="atlas-button lime" href="{phone}">Call Summit</a>'
write('',home)
write('buy',section('Start with your situation',paths[:2]+[('/loan-options/#va','Using a VA loan','Start with your benefit and the kind of home you’re buying.'),('/loan-options/','Compare loan programs','See what to ask about conventional, FHA, VA and other options.')]),'Buying a home','Find out how much you can put toward a home, what you’ll need at closing, and when you’ll want financing in place.')
write('refinance',prose('<h2>What would make a refinance worth it?</h2><ol><li>Decide what you want to change: the payment, the term, or the cash available to you.</li><li>Compare the new loan’s payment and closing costs against your current loan. A lower payment may come with a longer term.</li><li>Think about how long you’ll keep the loan. For example, $3,000 in costs and $150 a month in savings is a simple 20-month break-even, before other differences.</li></ol>'+call)+section('Compare other paths',[('/compare-loan-estimates/','Compare a Loan Estimate','Check fees and cash as well as the rate.'),('/loan-options/#reverse','Explore reverse mortgages','Start with the questions to ask about keeping your home.')]),'Refinancing your home','Before you replace your mortgage, find out what the new loan changes and what it costs.')
programs=[
('conventional','Conventional','Ask how your down payment affects your payment, cash to close, and mortgage insurance.'),
('fha','FHA','Ask how upfront and ongoing mortgage insurance compare with other options for your purchase.'),
('va','VA','Bring any VA eligibility details you already have and ask about the funding fee, cash needed and your offer timeline.'),
('usda','USDA','Start with the property address and household details so you can check whether the location and program fit.'),
('jumbo','Jumbo','Ask about required reserves and which loan amount and down payment combinations make sense.'),
('construction','Construction','Bring the land details, rough budget and builder timeline. Ask how draws and permanent financing would work.'),
('reverse','Reverse','Ask about remaining equity, ongoing property costs, and what happens if you move or sell.') ]
write('loan-options',prose('<dl class="program-list">'+''.join(f'<div id="{i}"><dt>{e(t)}</dt><dd>{e(d)}</dd></div>' for i,t,d in programs)+'</dl>'+call),'Loan options','You don’t need to know the program name before you call. Start with the home, your budget and how you plan to use the property.')
write('tools',section('Use a tool before you call',[('/#estimate','Monthly payment and cash to close','Set the home price, down payment and estimated expenses.'),('/first-time-buyers/#cash','First-home cash estimate','Separate the down payment from closing costs and credits.'),('/buy-before-you-sell/','Two-mortgage overlap','See what it could cost to own both homes at the same time.'),('/compare-loan-estimates/','Loan Estimate comparison','Check that two quotes are based on the same terms.')]),'Mortgage tools','See the numbers for yourself before you decide what to do. No form to fill out to use a calculator.')
def quote_widget():
    rows=[]
    for key,label in [('payment','Monthly payment'),('fees','Lender fees'),('cash','Cash to close')]:
        row=f'<div class="quote-row"><strong>{label}</strong>'
        for letter in ('a','b'):
            row+=(f'<label>Quote {letter.upper()} ($)<input name="{key}-{letter}" type="number" min="0" max="100000000" step="0.01" inputmode="decimal" placeholder="Enter amount" aria-label="{label}, quote {letter.upper()}, dollars"></label>')
        row+=f'<output data-diff="{key}" aria-live="polite"></output></div>'
        rows.append(row)
    return '<section class="quote-section"><div class="layout"><h2>Put your two quotes side by side</h2><p>Use comparable quotes. A lower amount on one line doesn’t necessarily mean the loan costs less overall.</p><form id="quote-compare" autocomplete="off">'+''.join(rows)+'</form><p class="quote-privacy">The figures stay in this browser tab. Nothing gets sent to Summit.</p></div></section>'
write('compare-loan-estimates',quote_widget()+prose('''<h2>Check these lines before you pick a lender</h2><ol><li><strong>Loan terms:</strong> compare the same loan amount, type, term and rate-lock status.</li><li><strong>Points and lender credits:</strong> check what you’re paying up front for the rate shown.</li><li><strong>Monthly payment:</strong> check which taxes, insurance and other costs are included.</li><li><strong>Cash to close:</strong> check the amount you would actually bring after deposits and credits.</li></ol><h2>Want us to take a look?</h2><p>Have your estimate handy when you call. We’ll let you know how to share it securely if we need to see the document.</p>'''+call),'Compare your mortgage quote','Two quotes at the same rate can cost different amounts. Compare the payment, lender fees and cash to close before you choose.')
write('about',section('Find the right person',[('/about-us/team/','See the Summit team','Look up the loan officer your agent or a friend referred you to.'),('/reviews/','Read client reviews','See what borrowers say about working with Summit.'),(phone,'Call the Summit office','801-855-8535. In-person Summit appointments are at our Kaysville office.')]),'Meet Summit Home Loans','Summit is an independent mortgage brokerage. Our office is at 375 N Main St, Suite 201, Kaysville, UT 84037.')
write('reviews',proof,'Summit’s Google reviews','Read what clients wrote in full, including what they were buying or refinancing and how their loan went.',f'<a class="atlas-button lime" href="{e(google,quote=True)}">Read reviews on Google</a>')
write('realtors',section('Send an answer, not just a homepage',[paths[0],paths[1],('/#estimate','Run the payment on a listing','Use the asking price and estimated expenses to start a budget conversation.')]),'For real estate agents','Send buyers straight to the answer they need. If an offer deadline is coming up, call Summit with the property and timing.',call)
write('sitemap',section('Browse all pages',[(p,t,'') for p,t in navs]+[(*p[:2],'') for p in paths[:3]]+[('/reviews/','Google reviews',''),('/realtors/','Realtor resources','')]),'Summit site map','Find the page, calculator or contact you’re looking for.')
for slug in ('first-time-buyers','buy-before-you-sell'):
    f=root/slug/'index.html'
    s=check_output(['git','show',f'1c0206f0c3a6f9efafdd1259520b0fb62a112625:dist/{slug}/index.html'],text=True).replace("style-src 'self';","style-src 'self'; font-src 'self';")
    s=s.replace('</head>','<link rel="stylesheet" href="/architecture.css"></head>')
    s=re.sub(r'<header[^>]*>.*?</header>',lambda m:nav(),s,1,flags=re.S)
    s=re.sub(r'<footer[^>]*>.*?</footer>',lambda m:footer(),s,1,flags=re.S)
    s=re.sub(r'(<body[^>]*)(>)',lambda m:m[1]+(' class="atlas"' if 'class=' not in m[1] else '')+m[2],s,count=1)
    if s.count('Skip to content')>1: s=re.sub(r'<a class="skip"[^>]*>Skip to content</a>','',s,count=1)
    f.write_text(s)
