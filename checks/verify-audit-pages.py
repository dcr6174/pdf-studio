"""Check the actual rendered route capture from checks/platform-worker.mjs."""
import collections
import html
import json
from pathlib import Path
import re
import sys

root = Path(sys.argv[1])
rows = json.loads((root/'rendered.json').read_text())
index = next(r for r in rows if r['path'] == '/utilities')
tools = {row['path'] for row in rows if 'sitemap' in row['sources'] and re.fullmatch('/utilities/[^/]+', row['path'])}
assert len(tools) > 1000 and not tools.difference(index['links']), tools.difference(index['links'])
print('Direct utility links', len(tools))
titles, descriptions = collections.defaultdict(list), collections.defaultdict(list)
guides = {'/lab/'+name for name in ['whiteboard', 'poster-collage', 'notebook-maker', 'pdf-to-gif', 'daily-mood-canvas']}
for i, row in enumerate(rows):
    if row['http'] != 200:
        continue
    path = row['path']
    page = (root/'html'/f'{i}.html').read_text()
    if path in guides:
        assert 'How it works' in page and 'When to use it' in page, path
        guides.remove(path)
    title = html.unescape(re.search(r'<title>(.*?)</title>', page, re.S)[1])
    description = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', page)[1])
    assert 0 < len(title) <= 60, (path, title)
    assert 60 <= len(description) <= 160, (path, description)
    titles[title].append(path)
    descriptions[description].append(path)
assert not guides, guides
for fields in (titles, descriptions):
    duplicates = [paths for paths in fields.values() if len(paths) > 1]
    assert not duplicates, duplicates
print('PASS', len(titles), 'pages with distinct search titles and descriptions, plus five Lab guides.')
