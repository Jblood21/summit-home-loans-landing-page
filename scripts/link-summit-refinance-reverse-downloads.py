"""Add two verified Summit PDFs in Buyer Resources and on the relevant loan guides."""
from pathlib import Path
d=Path('dist')
items=[
 ('refinance','Refinance checklist','Put your current loan, the new quote, and the cost to refinance side by side.','refinance-checklist.pdf'),
 ('reverse-mortgage','Reverse mortgage checklist','Write down what you want to ask about payments, ongoing costs, and housing counseling.','reverse-mortgage-checklist.pdf')
]
for slug, title, desc, asset in items:
    assert (d/'downloads'/asset).read_bytes().startswith(b'%PDF-'),asset
    f=d/slug/'index.html'; s=f.read_text()
    if asset not in s:
        marker='</aside></div>'
        assert s.count(marker)==1
        link=f'<p><a href="/downloads/{asset}" download>Download the {title.lower()} (PDF)</a></p>'
        f.write_text(s.replace(marker,link+marker,1))
f=d/'buyer-resources'/'index.html'; s=f.read_text()
where=s.index('</ul>',s.index('id="download"'))
cards=''.join(f'<li><h3>{title}</h3><p>{desc}</p><a href="/downloads/{asset}" download>Download {title.lower()} (PDF)</a></li>' for _,title,desc,asset in items if asset not in s)
if cards:
    f.write_text(s[:where]+cards+s[where:])
