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
GUIDES = json.loads((ROOT / 'lib/data-b42-guides.ts').read_text().split('=', 1)[1].strip().rstrip(';'))

DWELL='csv-status-dwell-report'
PARETO='csv-pareto-frontier'
SHAPE='json-shape-drift-audit'
SETTINGS={
 'machines.csv': {'Stream column':'id','State column':'state','Time column':'time','End time':'30'},
 'queues.csv': {'Stream column':'queue','State column':'stage','Time column':'tick','End time':'16'},
 'plans.csv': {'ID column':'id','Cost column':'cost','Benefit column':'benefit'},
 'layouts.csv': {'ID column':'option','Cost column':'effort','Benefit column':'capacity'},
 'feeds.json': {}, 'glossary.json': {},
}
CONFIG={
 DWELL:('Total dwell time','Download JSON',DWELL+'.json','text/csv','increase strictly',lambda v: (','.join(list(v.values())[:3])+'\nPrivateB42,State,99\n').encode()),
 PARETO:('Find frontier','Download JSON',PARETO+'.json','text/csv','plain decimal',lambda v: (','.join(v.values())+'\nPrivateB42,1e2,3\n').encode()),
 SHAPE:('Check shape drift','Download JSON',SHAPE+'.json','application/json','exactly before and after',lambda v:b'{"before":{},"PrivateB42":{}}'),
}
def verify(name,data):
    value=json.loads(data)
    if name=='machines.csv':
        assert [(x['stream'], x['states']) for x in value]==[('A',[dict(state='Idle',duration=15),dict(state='Run',duration=15)]),('B',[dict(state='Run',duration=15),dict(state='Idle',duration=10)])]
    elif name=='queues.csv':
        assert value==[dict(stream='East',states=[dict(state='Open',duration=8),dict(state='Closed',duration=4)]),dict(stream='West',states=[dict(state='Open',duration=14)])]
    elif name=='plans.csv':
        assert [x['id'] for x in value]==['Small','Balanced','Premium','Clone']
    elif name=='layouts.csv':
        assert [(x['id'],x['cost']) for x in value]==[('L1','9007199254740992.10'),('L3','9007199254740992.12')]
    elif name=='feeds.json':
        assert value['changes']==[dict(path=['items',None,'qty'],before=['number'],after=['number','string']),dict(path=['items',None,'name'],before=['string'],after=[]),dict(path=['items',None,'unit'],before=[],after=['string'])]
    else:
        assert value['changes']==[dict(path=['తెలుగు',None,'notes'],before=['null'],after=['array']),dict(path=['తెలుగు',None,'notes',None],before=[],after=['string'])]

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
            if 'privateb42' in unquote(req.url + str(req.headers) + (req.post_data or '')).lower():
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
                chooser.value.set_files({'name':'PrivateB42'+suffix, 'mimeType':mime, 'buffer':contents})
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
            print('PASS B42 DATA', width, guide['slug'], flush=True)
        context.close()
    browser.close()
