"""Upgrade only generated city guide Places sections.

Run after scripts/build-buyer-guide-library.py. Leaves county hubs, loan guides,
header/footer, other links, and reviewed city sections untouched. The only
non-place change to city guides is the inclusion of the feature assets.
"""
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

root = Path('dist/utah')
additions = json.loads(Path('content/city-place-expansions.json').read_text())
assets = '<link rel="stylesheet" href="/utah/city-place-details.css"><script type="module" src="/utah/city-place-details.mjs"></script>'
start = '<section><h2>Places to get to know</h2>'
enhanced = '<section class="city-places" aria-labelledby="city-places-title">'
def safe(s):
    return escape(s, quote=True)

def rows(xs):
    out = []
    for label, description, href, kind in xs:
        if href:
            u = urlsplit(href)
            assert u.scheme in {'https', 'http'} and u.netloc and not u.username and not u.password, href
        name = safe(label)
        link = f'<a class="city-place-source" href="{safe(href)}" target="_blank" rel="noopener noreferrer">Official information <span>(opens in a new tab)</span></a>' if href else ''
        badge = f'<p class="city-place-kind">{safe(kind)}</p>' if kind else ''
        out.append(f'<details class="city-place"><summary><span>{name}</span><span class="city-place-open" aria-hidden="true">Details</span></summary><div class="city-place-description">{badge}<p class="city-place-detail">{safe(description)}</p>{link}</div></details>')
    return ''.join(out)

def render(xs):
    return f'{enhanced}<h2 id="city-places-title">Places to get to know</h2><div class="city-place-list">{rows(xs)}</div><dialog class="city-place-dialog" aria-labelledby="city-place-dialog-title" aria-describedby="city-place-dialog-note"><article><div class="city-place-dialog-head"><h3 id="city-place-dialog-title"></h3><button type="button" class="city-place-close" autofocus>Close</button></div><p class="city-place-kind" data-place-kind hidden></p><p id="city-place-dialog-note"></p><a class="city-place-source" data-place-source target="_blank" rel="noopener noreferrer" hidden>Official information <span>(opens in a new tab)</span></a></article></dialog></section>'

count=0
base_count=0
data = [r for f in sorted(Path('content/city-guides').glob('*.json')) for r in json.loads(f.read_text())]
assert set(additions) <= {r['slug'] for r in data}
for city in data:
    slug=city['slug']
    file=root/slug/'index.html'
    text=file.read_text()
    if enhanced in text:
        section_start=text.index(enhanced)
    else:
        section_start=text.index(start)
    section_end=text.index('</section>',section_start)+len('</section>')
    existing=[(r['label'],r.get('detail',''),r.get('url'),None) for r in city['places']]
    extra=additions.get(slug,[])
    names=[r[0].casefold() for r in existing+extra]
    assert len(set(names))==len(names), slug
    result=text[:section_start]+render(existing+extra)+text[section_end:]
    if assets not in result:
        result=result.replace('</head>',assets+'</head>',1)
    if result!=text:
        file.write_text(result)
    count+=len(extra)
    base_count+=len(existing)
print(f'Enhanced {len(data)} city guides: {base_count} existing places + {count} new places on {len(additions)} guides.')
