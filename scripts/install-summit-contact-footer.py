"""Apply Summit's shared office, directions, mobile-call and copyright footer."""
from pathlib import Path
import re
dist=Path('dist')
exclude={'city-creek-examples','rocket-examples','homepage-options'}
MAP="https://www.google.com/maps/search/?api=1&amp;query=Summit+Home+Loans%2C+375+N+Main+St%2C+Kaysville%2C+UT&amp;query_place_id=ChIJv_x7yxgBU4cRoQVE50A9PyE"
DIRECTIONS="https://www.google.com/maps/dir/?api=1&amp;destination=Summit+Home+Loans%2C+375+N+Main+St%2C+Kaysville%2C+UT&amp;destination_place_id=ChIJv_x7yxgBU4cRoQVE50A9PyE"
addr='375 N Main St, Suite 201<br>Kaysville, UT 84037'
for p in dist.rglob('index.html'):
 if p.relative_to(dist).parts[0] in exclude:continue
 s=p.read_text()
 s=s.replace('<address>'+addr,'<address><a class="summit-map-link" href="'+MAP+'">'+addr+'</a>')
 if 'class="summit-footer-copyright"' not in s:
  s=s.replace('</footer>','<div class="layout summit-footer-copyright"><small>© 2026 Summit Home Loans LLC.</small></div></footer>',1)
 if '/summit-contact.css' not in s:s=s.replace('</head>','<link rel="stylesheet" href="/summit-contact.css"></head>',1)
 p.write_text(s)
p=dist/'about/index.html'
s=p.read_text()
if 'id="visit-summit"' not in s:
 s=s.replace('</main>',f'''<section class="route-section summit-visit" id="visit-summit"><div class="layout">
 <h2>Visit our Kaysville office</h2>
 <address><a class="summit-map-link" href="{MAP}">{addr}</a></address>
 <div class="summit-visit-actions"><a class="atlas-button lime" href="{DIRECTIONS}">Get directions</a><a href="tel:+18018558535">Call 801-855-8535</a></div>
 </div></section></main>''',1)
p.write_text(s)
p=dist/'privacy-policy/index.html'
s=p.read_text()
s=s.replace('<h2>Contacting Summit</h2>', '<h2>Quote requests and newsletter preview</h2><p>The rate form prepares a summary in your browser. Calling Summit does not send that summary automatically. The newsletter preview does not collect your email address or register you for mail.</p><h2>Contacting Summit</h2>',1) if 'Quote requests and newsletter preview' not in s else s
p.write_text(s)
p=dist/'terms-and-conditions/index.html'
s=p.read_text()
if '>Get directions</a>' not in s:
 s=s.replace('Kaysville, UT 84037. <a href="tel:',f'Kaysville, UT 84037. <a href="{DIRECTIONS}">Get directions</a>. <a href="tel:',1)
 p.write_text(s)
