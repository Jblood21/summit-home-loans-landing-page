from pathlib import Path
import re
root = Path('dist')
options = root/'homepage-options'
data = [
 ('editorial', 'Warm Editorial', 'Real Summit advisors, an airy composition and warm materials.'),
 ('bento', 'Bento Decisions', 'An at-a-glance monthly cost and clear paths into the tools.'),
 ('swiss', 'Swiss Decision Sheet', 'A type-led layout with a comparison you can read at a glance.'),
 ('architectural', 'Architectural Utah', 'Utah photography and one bold, clear first action.'),
 ('advisor', 'Advisor Front Desk', 'A direct way to reach the person your Realtor recommended.'),
]
def make_options():
 home=(root/'index.html').read_text()
 for slug, name, desc in data:
  h=Path(f'variants/{slug}.html')
  c=Path(f'variants/{slug}.css')
  if not h.exists() or not c.exists():
   print('Awaiting',slug)
   continue
  path=options/slug
  path.mkdir(parents=True,exist_ok=True)
  doc=home
  doc=re.sub(r'<title>.*?</title>',f'<title>{name} | Summit Home Loans</title>',doc)
  doc=doc.replace('</head>',f'<link rel="stylesheet" href="/homepage-options/{slug}/style.css"></head>',1)
  doc=doc.replace('class="atlas summit-whole"',f'class="atlas summit-whole variant--{slug}"',1)
  start=doc.index('<section class="fg-hero"')
  end=doc.index('<section class="fg-work"',start)
  assert 'id="home-headline"' in doc[start:end]
  doc=doc[:start]+h.read_text()+doc[end:]
  (path/'index.html').write_text(doc)
  (path/'style.css').write_text(c.read_text())
me=[f'<a class="chooser-option" href="/homepage-options/{slug}/" data-option="{slug}"><span class="number">{i:02}</span><strong>{name}</strong><span>{desc}</span></a>' for i,(slug,name,desc) in enumerate(data,1)]
(options/'index.html').write_text('''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"><title>Five Summit Homepage Designs</title><link rel="stylesheet" href="/homepage-options/compare.css"><script defer src="/homepage-options/compare.js"></script></head><body><main><header class="intro"><a href="/" class="brand"><img src="/images/summit-logo.svg" width="150" height="52" alt="Summit Home Loans"></a><h1>Five Summit homepage designs</h1><p>Same offer and next step. Five different ways to put them in front of a borrower.</p></header><nav class="chooser" aria-label="Choose a homepage design">'''+''.join(me)+'''</nav><section class="viewer" aria-label="Selected homepage preview"><div class="viewer-tools"><h2 id="design-name">Warm Editorial</h2><div class="viewer-actions"><div class="view-toggle" aria-label="Preview width"><button type="button" data-width="desktop" aria-pressed="true">Desktop</button><button type="button" data-width="phone" aria-pressed="false">Phone</button></div><a id="open-design" href="/homepage-options/editorial/">Open full page</a></div></div><div class="viewer-space"><iframe id="design-frame" title="Warm Editorial homepage preview" src="/homepage-options/editorial/"></iframe></div></section></main></body></html>''')
make_options()
