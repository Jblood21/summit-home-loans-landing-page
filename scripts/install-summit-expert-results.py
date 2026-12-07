"""Add Summit editorial copies and the original borrower education videos."""
from pathlib import Path
from html import escape

videos = [
    ('first-home', 'oE6EZjXnpC0', 'Buying your first home', 'How much do you need up front, and what happens after your offer is accepted? We’ll help you compare financing options, work out what fits each month, and know what to expect before you start making offers.', '/first-time-buyers/', 'First-time buyer guide'),
    ('next-home', 'LazpwcMRf-g', 'Buying your next home', 'Sell first, buy first, or keep your current place as a rental? We’ll look at what each option would take at closing, what two payments could cost, and how to time the move.', '/buy-before-you-sell/', 'Compare ways to buy and sell'),
    ('reverse', 'cqJ0Oyzvpck', 'Reverse mortgages', 'Want to stay in your home but need more room in your budget? We’ll walk through how a reverse mortgage works, what you’d still be responsible for, and alternatives worth considering.', '/reverse-mortgage/', 'Explore reverse mortgages'),
    ('investing', 'Yb49CEBHqXQ', 'Financing an investment property', 'Buying a long-term rental and financing a renovation are different problems. We’ll look at how you plan to use the property, how the numbers work, and which financing options fit.', '/invest/', 'Explore investor financing'),
    ('refinancing', 'b23QkxpDbLc', 'Refinancing', 'A lower rate doesn’t always make a refinance worthwhile. We’ll compare closing costs, the new payment, and how long it could take to break even so you can decide whether to move ahead or leave your loan alone.', '/refinance/', 'See when refinancing may make sense'),
    ('credit', 'KB-8IGfKDCk', 'How credit affects your mortgage', 'If you’re not ready to buy yet, find out what lenders look at and what you can work on now. We’ll explain what your credit means for your loan options.', '/home-plan/', 'Start a Summit Plan'),
]
def card(row):
    slug, video, title, copy, href, link = row
    watch = f'https://www.youtube.com/watch?v={video}'
    return f'''<article class="expert-result" id="expert-{slug}">
      <h3>{escape(title)}</h3>
      <p>{escape(copy)}</p>
      <details class="expert-video" data-video-id="{video}" data-video-title="{escape(title, quote=True)}">
        <summary>Watch video<span class="expert-sr">: {escape(title)}</span></summary>
        <div class="expert-video-body"><div class="expert-video-frame"></div><a href="{watch}">Watch on YouTube<span class="expert-sr">: {escape(title)}</span></a></div>
      </details>
      <a class="expert-guide-link" href="{href}">{escape(link)}</a>
    </article>'''

homepage = Path('dist/index.html')
h = homepage.read_text()
if 'id="expert-results"' not in h:
    topic = h.index('<section', h.index('id="loan-paths"'))
    section = '''<section class="summit-expert-results" id="expert-results" aria-labelledby="expert-results-title">
  <div class="layout">
    <div class="expert-results-intro">
      <h2 id="expert-results-title">Expert Results</h2>
      <p>Getting approved is one part of the decision. When you work with the Summit team, we’ll help you compare what each loan costs now and what it could mean for you down the road. Then we’ll tell you what we need, what’s done, and what happens next.</p>
    </div>
    <div class="expert-results-grid">
''' + '\n'.join(map(card,videos)) + '''
    </div>
  </div>
</section>
'''
    h = h[:topic] + section + h[topic:]
    h = h.replace("connect-src 'none'; object-src", "connect-src 'none'; frame-src https://www.youtube-nocookie.com; object-src",1)
    h = h.replace('</head>','<link rel="stylesheet" href="/summit-expert-results.css"><script type="module" src="/advisor-intro.mjs"></script></head>',1)
    homepage.write_text(h)
resources = Path('dist/buyer-resources/index.html')
h=resources.read_text()
if '/#expert-results' not in h:
    h=h.replace('<a class="atlas-button lime" href="/#estimate">Try the affordability calculator</a></div>', '<a class="atlas-button lime" href="/#estimate">Try the affordability calculator</a><p><a href="/#expert-results">Watch more mortgage videos</a></p></div>',1)
    resources.write_text(h)
