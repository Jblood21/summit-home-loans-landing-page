from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse
from collections import Counter
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__()
  self.links=[]; self.ids=[]; self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id'): self.ids.append(a['id'])
  for attr in ('href','src'):
   if attr in a: self.links.append(a[attr])
root=Path('dist')
pages={p:Page(p.read_text()) for p in root.rglob('index.html')}
checks=0
for f,p in pages.items():
 assert not [x for x,n in Counter(p.ids).items() if n>1], f
 for l in p.links:
  u=urlparse(l)
  if u.netloc or u.scheme: continue
  t=root/u.path.lstrip('/') if u.path.startswith('/') else f.parent/u.path if u.path else f
  if t.is_dir(): t=t/'index.html'
  assert t.is_file(),(f,l)
  if u.fragment: assert u.fragment in pages[t].ids,(f,l)
  checks+=1
print(f'{len(pages)} pages; {checks} internal routes, anchors and assets checked')
