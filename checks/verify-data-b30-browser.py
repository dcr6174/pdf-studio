import csv
import io
import json
import os
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base=sys.argv[1].rstrip('/')
netloc=urlsplit(base).netloc
cases=json.loads((Path(__file__).parent/'data-b30-cases.json').read_text())
names={'dotenv-key-parity':('Reference dotenv','Compare key names','JSON'),
       'csv-group-carry-forward':('Source CSV','Fill within groups','CSV'),
       'csv-to-xml-records':('Source CSV','Convert to XML','XML')}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    for width in (1366,360):
        for case in cases:
            ctx=browser.new_context(viewport={'width':width,'height':850},is_mobile=width==360,has_touch=width==360,accept_downloads=True,service_workers='block')
            failures=[]
            def inspect(route):
                request=route.request
                if any(s in (request.url+str(request.post_data)+str(request.headers)).lower() for s in ('b30_value_sentinel','b30_file_sentinel')):
                    failures.append('private marker appeared in a request')
                if urlsplit(request.url).netloc!=netloc:
                    parsed=urlsplit(request.url)
                    if not (parsed.scheme=='https' and parsed.netloc=='pagead2.googlesyndication.com' and parsed.path=='/pagead/js/adsbygoogle.js' and parsed.query=='client=ca-pub-1116637142188934' and request.method=='GET' and not request.post_data):
                        failures.append('unexpected off-origin request')
                    route.abort()
                else:
                    route.continue_()
            ctx.route('**/*',inspect)
            page=ctx.new_page()
            page.on('pageerror',lambda exc:failures.append(str(exc)))
            label,action,extension=names[case['tool']]
            page.goto(base+'/utilities/guides/'+case['guide'],wait_until='domcontentloaded')
            page.locator('a[href="/utilities/'+case['tool']+'"]').first.click()
            guide=page.locator('a[href="/utilities/guides/'+case['guide']+'"]').first
            expect(guide).to_have_count(1)
            page.get_by_role('button',name='Use sample').click()
            page.get_by_role('button',name=action).click()
            expect(page.get_by_role('region',name='Result')).to_be_visible()
            page.get_by_role('button',name='Clear',exact=True).click()
            page.get_by_role('button',name=action).click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_label('Load '+label.lower()+' file').set_input_files({'name':'B30_FILE_SENTINEL.txt','mimeType':'text/plain','buffer':case['first'].encode()})
            expect(page.get_by_role('textbox',name=label,exact=True)).to_have_value(case['first'])
            if extension=='JSON':
                page.get_by_role('textbox',name='Comparison dotenv',exact=True).fill(case['second'])
            elif extension=='CSV':
                page.get_by_role('textbox',name='Group column',exact=True).fill(case['key'])
                page.get_by_role('textbox',name='Column to fill',exact=True).fill(case['value'])
            page.get_by_role('button',name=action).click()
            expect(page.get_by_role('region',name='Result')).to_be_visible()
            with page.expect_download() as pending:
                page.get_by_role('button',name='Download '+extension).click()
            download=pending.value
            assert download.suggested_filename=='pdf-studio-'+case['tool']+'.'+extension.lower()
            raw=Path(download.path()).read_bytes().decode()
            expected=case['expected']
            assert raw==(expected if isinstance(expected,str) else json.dumps(expected,indent=2,ensure_ascii=False)+'\n'),case['guide']
            if extension=='XML':
                root=ET.fromstring(raw)
                table=list(csv.reader(io.StringIO(case['first'])))
                assert root.tag=='records'
                assert [[(field.attrib['name'],field.text or '') for field in row] for row in root]==[list(zip(table[0],row)) for row in table[1:]]
            assert not failures,failures
            assert page.locator('.data-b28').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1')
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(page.get_by_role('textbox',name=label,exact=True)).to_have_value('')
            expect(page.get_by_role('region',name='Result')).to_have_count(0)
            ctx.close()
            print(width,case['guide'],'OK',flush=True)
    browser.close()
