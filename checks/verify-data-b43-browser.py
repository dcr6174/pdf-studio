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
GUIDES = json.loads((ROOT / 'lib/data-b43-guides.ts').read_text().split('=', 1)[1].strip().rstrip(';'))


INTERVAL='csv-cross-list-interval-intersection'
WAVES='csv-dependency-waves'
INTEGER='json-unsafe-integer-literal-audit'
SETTINGS={
 'rooms.csv': {'First key column':'site','Second key column':'room','List column':'side','Start column':'start','End column':'end'},
 'sensors.csv': {'First key column':'station','Second key column':'channel','List column':'list','Start column':'from','End column':'to'},
 'zine.csv': {'Task column':'task','Prerequisite column':'requires'},
 'exhibit.csv': {'Task column':'step','Prerequisite column':'needs'},
 'ids.json': {}, 'counters.json': {},
}
CONFIG={
 INTERVAL:('Find shared intervals','Download JSON',INTERVAL+'.json','text/csv','left or right',lambda v: (','.join(v.values())+'\nPrivateB43,b,other,1,2\n').encode()),
 WAVES:('Build waves','Download JSON',WAVES+'.json','text/csv','nonblank labels',lambda v: (','.join(v.values())+'\nPrivateB43, \n,defined\n').encode()),
 INTEGER:('Audit integer literals','Download JSON',INTEGER+'.json','application/json','syntactically valid',lambda v:b'{"PrivateB43":01}'),
}
def pair(l,r,s,e):
    return dict(leftRecord=l,rightRecord=r,start=s,end=e)
def verify(name,data):
    value=json.loads(data)
    if name=='rooms.csv':
        assert value==dict(records=5,intersections=[pair(1,2,8,10),pair(5,3,15,18)])
    elif name=='sensors.csv':
        assert value==dict(records=5,intersections=[pair(2,1,26,35),pair(2,5,21,23)])
    elif name=='zine.csv':
        assert value==dict(waves=[['Edit','Art','Labels'],['Print'],['Pack']],implicitTasks=[],blocked=[])
    elif name=='exhibit.csv':
        assert value==dict(waves=[['Measure','Signage'],['Order']],implicitTasks=['Measure'],blocked=[dict(task='Mount',waitingFor=['Approval']),dict(task='Approval',waitingFor=['Inspect']),dict(task='Inspect',waitingFor=['Approval'])])
    elif name=='ids.json':
        assert value==dict(plainIntegerLiterals=3,findings=[dict(pointer='/rows/1/id',direction='above safe range'),dict(pointer='/rows/3/id',direction='below safe range')])
    elif name=='counters.json':
        assert value==dict(plainIntegerLiterals=3,findings=[dict(pointer='/samples/lab~1east~02/counter',direction='above safe range')])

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
            if 'privateb43' in unquote(req.url + str(req.headers) + (req.post_data or '')).lower():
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
                chooser.value.set_files({'name':'PrivateB43'+suffix, 'mimeType':mime, 'buffer':contents})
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
            print('PASS B43 DATA', width, guide['slug'], flush=True)
        context.close()
    browser.close()
