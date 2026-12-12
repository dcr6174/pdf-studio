"""Verify independent guide/sample/edited-input journeys on actual desktop and touch Chromium."""
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = sys.argv[1].rstrip('/')
ORIGIN = urlsplit(BASE).netloc
GUIDES = json.loads((ROOT / 'lib/data-b41-guides.ts').read_text().split('=', 1)[1].strip().rstrip(';'))
PEAK = 'csv-peak-concurrent-demand'
TRANS = 'csv-status-transition-matrix'
EXPAND = 'json-expand-nested-arrays'
SETTINGS = {
    'rooms.csv': {'Resource column': 'room', 'Start column': 'start', 'End column': 'end'},
    'stations.csv': {'Resource column': 'station', 'Start column': 'from', 'End column': 'to'},
    'orders.csv': {'State column': 'state', 'Stream column': 'id'},
    'press.csv': {'State column': 'state', 'Stream column': ''},
    'inventory.json': {'Parent ID field': 'id', 'Child array field': 'parts'},
    'glossary.json': {'Parent ID field': 'lesson', 'Child array field': 'terms'},
}
CONFIG = {
    PEAK: ('Find peak spans','Download JSON','peak-concurrent-demand.json','text/csv','earlier',
           lambda o: (','.join(o.values())+'\nPrivateB41,12,12\n').encode()),
    TRANS: ('Count transitions','Download JSON','status-transition-matrix.json','text/csv','nonblank',
            lambda o: ((o['State column']+',x\n') if not o['Stream column'] else (o['State column']+','+o['Stream column']+'\n')).encode()+b' ,PrivateB41\n'),
    EXPAND: ('Expand child records','Download JSON','expanded-child-records.json','application/json','text ID',
             lambda o: json.dumps([{o['Parent ID field']:41,o['Child array field']:['PrivateB41']}]).encode()),
}
def verify(name, data):
    text=data.decode('utf-8'); value=json.loads(text)
    if name in ('rooms.csv','stations.csv'):
        wants=[('East',3,[(18,19)]),('West',1,[(5,17)])] if name=='rooms.csv' else [('A',2,[(2,3),(4,6)]),('తెలుగు',2,[(7,8)])]
        assert value['records']==6
        assert [(x['resource'],x['peak'],[(z['start'],z['end']) for z in x['spans']]) for x in value['resources']]==wants
    elif name in ('orders.csv','press.csv'):
        wants=[('Queued','Queued',1),('Queued','Packed',1),('Ready','Sent',1),('Packed','Sent',1)] if name=='orders.csv' else [('Idle','Running',2),('Running','Idle',1),('Running','Running',1)]
        assert value['steps']==4 and value['changed']==3
        assert value['streams']==(2 if name=='orders.csv' else 1)
        assert [(x['from'],x['to'],x['count']) for x in value['transitions']]==wants
    elif name=='inventory.json':
        assert '9007199254740993' in text and '1.20' in text and 'private' not in text
        assert [(v['parent'],v['index']) for v in value]==[('A01',1),('A01',2),('A03',1)]
        assert value[-1]['item'] is None
    else:
        assert value==[dict(parent='తెలుగు',index=1,item='అక్షరం'),dict(parent='తెలుగు',index=2,item=dict(name='పదం',examples=['మాట'])),dict(parent='French',index=1,item='mot'),dict(parent='French',index=2,item=False)]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width in (1366, 360):
        def activate(control):
            if width == 360:
                control.tap()
            else:
                control.click()
        context = browser.new_context(viewport={'width': width, 'height': 840}, has_touch=width == 360,
                                      is_mobile=width == 360, service_workers='block', accept_downloads=True)
        errors = []
        def inspect(request_route):
            req = request_route.request
            if 'privateb41' in unquote(req.url + str(req.headers) + (req.post_data or '')).lower():
                errors.append('fixture contents/name reached a request')
            if urlsplit(req.url).netloc != ORIGIN:
                ad = re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+', req.url)
                if not ad or req.method != 'GET' or req.post_data:
                    errors.append(urlsplit(req.url).netloc)
                return request_route.abort()
            return request_route.continue_()
        context.route('**/*', inspect)
        page = context.new_page()
        page.set_default_timeout(20000)
        for guide in GUIDES:
            asset = guide['sampleAsset']
            name = asset.rsplit('/', 1)[1]
            route = '/utilities/' + guide['tool']
            guide_route = '/utilities/guides/' + guide['slug']
            assert page.goto(BASE + guide_route, timeout=90000).status == 200
            with page.expect_download() as dl:
                activate(page.locator(f'a[download][href="{asset}"]'))
            sample = Path(dl.value.path()).read_bytes()
            assert sample == (ROOT / 'public' / asset.lstrip('/')).read_bytes()
            activate(page.locator(f'main a[href="{route}"]').first)
            page.wait_for_url(BASE + route)
            page.wait_for_load_state('networkidle')
            expect(page.locator(f'main a[href="{guide_route}"]').first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            run_text, download_text, file_name, mime, alert, invalid = CONFIG[guide['tool']]
            suffix = '.' + name.rsplit('.', 1)[1]
            assert suffix in page.locator('main input[type="file"]').first.get_attribute('accept')
            options = SETTINGS[name]
            result = page.get_by_role('textbox', name='Result', exact=True)
            run = page.get_by_role('button', name=run_text, exact=True)
            download = page.get_by_role('button', name=download_text, exact=True)
            def select(contents):
                with page.expect_file_chooser() as chooser:
                    activate(page.get_by_role('button', name=re.compile(r'^(Select file|Choose a different file)')))
                chooser.value.set_files({'name':'PrivateB41'+suffix, 'mimeType':mime, 'buffer':contents})
            def check_output():
                activate(run)
                expect(result).not_to_have_value('')
                with page.expect_download() as dl:
                    activate(download)
                assert dl.value.suggested_filename == 'pdf-studio-' + file_name
                verify(name, Path(dl.value.path()).read_bytes())
            select(sample)
            for label, value in options.items():
                page.get_by_label(label, exact=True).fill(value)
            check_output()
            select(invalid(options))
            expect(result).to_have_value('')
            activate(run)
            expect(page.get_by_role('alert')).to_contain_text(alert)
            expect(download).to_be_disabled()
            select(sample)
            check_output()
            assert not errors, errors
            print('PASS B41 DATA', width, guide['slug'], flush=True)
        context.close()
    browser.close()
