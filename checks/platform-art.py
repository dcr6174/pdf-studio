"""Compare every rendered tool identity with the paths used by the cards and drawer."""
import json, sys, re
from pathlib import Path
root=Path(sys.argv[1])
tools={t['href']:t.get('pdfId') or t['href'].split('/')[-1] for t in json.loads((root/'catalog.json').read_text())}
pairs={'create':['TXT','PDF'],'markdown':['MD','PDF']}
checked=set()
for i,row in enumerate(json.loads((root/'rendered.json').read_text())):
    path=row['path']
    if path not in tools:
        continue
    key=tools[path]
    html=(root/'html'/f'{i}.html').read_text()
    assert row['http']==200,path
    assert (key in re.findall('data-art="([^"]+)"',html) or
            (key in pairs and pairs[key]==re.findall('data-format="([^"]+)"',html)[:2])),path
    checked.add(path)
assert set(tools)==checked
print('PASS',len(checked),'rendered tool identities, including source and destination artwork')
