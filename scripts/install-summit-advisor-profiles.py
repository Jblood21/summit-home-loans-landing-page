"""Install shared profile actions and approved advisor assets on the Summit preview."""
from pathlib import Path
from html import escape
from urllib.parse import quote
import json
import re

DIST = Path('dist')
PROFILES = Path('content/advisor-profiles.json')
config = json.loads(PROFILES.read_text())
VIDEO_ID = config['alan-blood']['video']
CALLOUT = '<section class="advisor-details" aria-label="Connect with'
for page in sorted((DIST/'team_member').glob('*/index.html')):
    source = page.read_text()
    slug = page.parent.name
    entry = config.get(slug, {})
    name = re.search(r'<h1>([^<]+)</h1>', source).group(1)
    first = name if name.startswith('David ') else name.split()[0]
    existing = re.search(r'<div class="roster-contact">.*?</div>', source)
    assert existing, slug
    original = existing.group(0)
    stored_number = re.search(r'NMLS #(\d+)', source)
    phone = re.search(r'href="(tel:[^"]+)"', original).group(1)
    email = re.search(r'href="mailto:([^"?]+)', original)
    recipient = entry.get('email') or email.group(1)
    is_team = recipient == 'myloanteam@summithomeloans.com'
    advisor = bool(stored_number)
    actions = f'<div class="roster-contact advisor-actions"><a class="atlas-button" href="#ask">Ask a Question</a>'
    if advisor:
        actions += f'<a class="atlas-button" href="#meet">Meet with {first}</a>'
    actions += f'<a href="{phone}">{"Call the Summit office" if phone == "tel:+18018558535" else "Call "+first}</a></div>'
    source = source.replace(original, actions, 1)

    if stored_number:
        number = stored_number.group(1)
        source = source.replace(f'<p>NMLS #{number}</p>', f'<p class="advisor-nmls"><a href="https://www.nmlsconsumeraccess.org/EntityDetails.aspx/INDIVIDUAL/{number}">NMLS #{number}</a></p>', 1)
    if entry.get('social'):
        links = ''.join(f'<li><a href="{escape(url, quote=True)}">{escape(label)}</a></li>' for label, url in entry['social'].items())
        actions_end = source.index(actions)+len(actions)
        source = source[:actions_end] + f'<ul class="advisor-social" aria-label="{name} on social media">{links}</ul>' + source[actions_end:]
    if slug == 'alan-blood':
        source = source.replace("object-src 'none';", "frame-src https://www.youtube-nocookie.com; object-src 'none';", 1)
        source = source.replace('</head>', '<script type="module" src="/advisor-intro.mjs"></script></head>',1)
        intro = f"""
        <section class="advisor-intro" aria-labelledby="about-alan">
          <div class="layout advisor-intro-grid">
            <figure class="advisor-intro-video">
              <div class="advisor-player" data-video-id="{VIDEO_ID}">
                <button type="button" class="advisor-play" hidden><span class="advisor-play-icon" aria-hidden="true">▶</span><span>Play Alan’s introduction</span></button>
                <noscript><a class="advisor-video-noscript" href="https://www.youtube.com/watch?v={VIDEO_ID}">Watch Alan’s introduction on YouTube</a></noscript>
              </div>
              <figcaption><a href="https://www.youtube.com/watch?v={VIDEO_ID}">Watch on YouTube</a></figcaption>
            </figure>
            <div class="advisor-bio">
              <h2 id="about-alan">Meet Alan</h2>
              <p>Farmington has been home since 2003. My wife and I raised our four kids here, and helping other families put down roots in Utah is one of my favorite parts of this work. Outside the office, I like traveling with my family, trying new restaurants, and watching a good action movie. I’m also learning to play the banjo.</p>
              <p>I studied economics at BYU and earned my law degree at the University of Utah. (I lean red during football season.) In 30 years of mortgage lending, I’ve helped thousands of families buy homes, refinance, and invest in real estate. I'll explain what your options actually cost, take care of the details, and help you decide what makes sense for you.</p>
            </div>
          </div>
        </section>
        """
    else:
        intro = ''
    if is_team:
        ask_copy = f'Email the Summit team with your question for {first}.'
    else:
        ask_copy = f'Email {first} with your mortgage question.'
    subject = quote(f'Mortgage question for {name}', safe='')
    meet = f"""<section id="meet" class="advisor-card">
                <h2>Meet with {first}</h2>
                <p>Call {('the Summit office' if phone == 'tel:+18018558535' else first)} to find a time that works. You can talk by phone or meet at our Kaysville office.</p>
                <a class="atlas-button" href="{phone}">Call to schedule</a>
                <a class="advisor-directions" href="/about/#visit-summit">Get office directions</a>
              </section>""" if advisor else ''
    contact = f"""
      <section class="advisor-details" aria-label="Connect with {name}">
        <div class="layout advisor-detail-grid{' advisor-single' if not advisor else ''}">
          <section id="ask" class="advisor-card">
            <h2>Ask a question</h2>
            <p>{ask_copy}</p>
            <a class="atlas-button" href="mailto:{recipient}?subject={subject}">{'Email Summit' if is_team else 'Email '+first}</a>
          </section>
          {meet}
        </div>
      </section>
    """
    if CALLOUT not in source:
        source = source.replace('</main>', intro.rstrip()+contact.rstrip()+'\n</main>',1).replace('</head>','<link rel="stylesheet" href="/summit-advisor.css"></head>',1)
        page.write_text(source)

for page in DIST.rglob('*.html'):
    if any(v in page.parts for v in ('homepage-options','rocket-examples','city-creek-examples')):
        continue
    source = page.read_text()
    result = (source.replace('Summit Home Plan','Summit Plan')
                    .replace('Build my home plan','Build my Summit Plan')
                    .replace('Build a home plan','Build a Summit Plan'))
    if result != source:
        page.write_text(result)
