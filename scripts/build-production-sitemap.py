"""Build a cutover candidate from reviewed routes, not every preview artifact."""
from pathlib import Path
import xml.etree.ElementTree as ET
SITE = 'https://summithomeloans.com'
ROUTES = ('/', '/buy/', '/first-time-buyers/', '/buy-before-you-sell/', '/refinance/',
 '/va-home-loans/', '/reverse-mortgage/', '/invest/', '/loan-options/', '/mortgage-rates/',
 '/quote-review/', '/compare-loan-estimates/', '/home-plan/', '/affordability/',
 '/buyer-prep/', '/buyer-resources/', '/home-buying-guide/', '/tools/', '/about/', '/about-us/team/',
 '/realtors/', '/reviews/', '/client-help/', '/privacy-policy/', '/terms-and-conditions/',
 '/licensing/', '/disclosures/', '/document-retention/', '/accessibility/', '/sitemap/')
dist=Path('dist')
urlset=ET.Element('urlset', {'xmlns':'http://www.sitemaps.org/schemas/sitemap/0.9'})
new_routes=sorted('/'+str(p.parent.relative_to(dist)).replace('\\','/')+'/'
  for key in ('utah','mortgage-loans') for p in (dist/key).rglob('index.html'))
for path in dict.fromkeys((*ROUTES,*new_routes)):
    assert (dist/path.strip('/')/'index.html').is_file(), path
    ET.SubElement(ET.SubElement(urlset,'url'),'loc').text=SITE+path
ET.indent(urlset)
ET.ElementTree(urlset).write(dist/'sitemap.xml',encoding='utf-8',xml_declaration=True)
print(f'Staged {len(set(ROUTES+tuple(new_routes)))} production sitemap entries; private site stays noindex')
