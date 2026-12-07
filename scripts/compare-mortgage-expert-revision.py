"""Apply the reviewed Mortgage Expert copy and design adaptations to Summit."""
from pathlib import Path
import re

d = Path('dist')
def get(slug):
    return (d/slug/'index.html') if slug else d/'index.html'
def patch(slug, changes):
    f=get(slug); original=f.read_text(); s=original
    for old,new in changes:
        if old not in s:
            assert new in s, (slug, old[:60])
            continue
        assert s.count(old)==1,(slug, old[:60],s.count(old))
        s=s.replace(old,new,1)
    if s!=original: f.write_text(s)

h=get('').read_text()
start=h.index('<section class="fg-scenarios" id="loan-paths"')
end=h.index('</section>',start)+len('</section>')
part=h[start:end]
place=h.index('<section class="summit-plan-feature"') if '<section class="summit-plan-feature"' in h else h.rindex('<section',0,h.index('id="home-plan-title"'))
if start>place:
    h=h[:start]+h[end:]
    h=h[:place]+part+'\n'+h[place:]
    get('').write_text(h)
patch('',[
    ('There’s a lot to think about when you’re buying a home. We’ll help you sort out what you can afford, compare your loan options, and know what to do next. If it’s your first home, you don’t have to know what to ask yet.',
     'There’s a lot to think about when you’re buying a home. We’ll help you compare what you’d pay each month and how much you’d need at closing.'),
    ('Ready to apply for a mortgage?</small>', 'Call us for a secure application link.</small>'),
    ('Got a question? We’re here to help.</small>', 'Call or email our local team.</small>'),
    ('Find a time to meet or talk with a local mortgage advisor.</small>', 'Preview a 20-minute appointment.</small>'),
    ('href="/get-started/#advisor"><span>Meet with an Advisor','href="/booking-preview/"><span>Meet with an Advisor'),
    ('How can we help?</h2><p>Start with what you’re trying to do. We can figure out the loan part together.', 'What are you working on?</h2><p>Start with the question you’re trying to answer.'),
    ('Getting approved is one part of the decision. When you work with the Summit team, we’ll help you compare what each loan costs now and what it could mean for you down the road. Then we’ll tell you what we need, what’s done, and what happens next.',
     'Watch how the loan options work, then use a Summit guide or calculator to run your own numbers. When you work with us, we’ll help you compare the costs and decide what fits.'),
])
patch('first-time-buyers',[
    ('<section class="j-end"><div class="layout j-end-grid"><div><h2>Talk through your first purchase', 
     '<section class="j-quick-answer" aria-labelledby="first-down-payment"><div class="layout"><h2 id="first-down-payment">Do I need 20% down?</h2><p>Not necessarily. With a smaller down payment, compare what you’d bring to closing, what you’d pay each month, and what you’d have left after the move.</p><a href="/affordability/">Check what fits your budget</a></div></section><section class="j-end"><div class="layout j-end-grid"><div><h2>Talk through your first purchase')
])
patch('buy-before-you-sell',[
    ('<section class="j-end"><div class="layout j-end-grid"><div><h2>Bring both homes into the conversation',
     '<section class="j-quick-answer" aria-labelledby="keep-as-rental"><div class="layout"><h2 id="keep-as-rental">What if you keep your current home as a rental?</h2><p>Compare the expected rent with your mortgage, repairs and months without a tenant. Then ask how much of that rent the lender can count toward your new loan.</p><a href="/invest/">Run the rental numbers</a></div></section><section class="j-end"><div class="layout j-end-grid"><div><h2>Bring both homes into the conversation')
])
patch('reverse-mortgage',[
 ('<h2>Common questions</h2>', '<h2>Common questions</h2><details><summary>Can I join the conversation if my parent is considering a reverse mortgage?</summary><p>Yes, if your parent would like you there. We can go through what the loan would change for them, what they’d still need to pay, and what other options they could consider.</p></details>')
])
patch('refinance',[
 ('<h2>Common questions</h2>', '<h2>Common questions</h2><details><summary>How long would it take to earn back the cost of refinancing?</summary><p>For a rough starting point, divide the cost to refinance by what you’d save each month. Then compare the term and the balance you’d still owe at the time you expect to sell or refinance again.</p></details>')
])
for slug in ('','buy','home-plan','buyer-resources','first-time-buyers','buy-before-you-sell','reverse-mortgage','refinance','get-started'):
    f=get(slug); h=f.read_text()
    if '/summit-reviewed-type.css' not in h:
        f.write_text(h.replace('</head>','<link rel="stylesheet" href="/summit-reviewed-type.css"></head>',1))
