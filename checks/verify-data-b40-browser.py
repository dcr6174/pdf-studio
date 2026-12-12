"""Verify independent guide/sample/edited-input journeys on actual desktop and touch Chromium."""
import csv
import io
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
GUIDES = json.loads((ROOT / 'lib/data-b40-guides.ts').read_text().split('=', 1)[1].strip().rstrip(';'))
GAPS = 'csv-resource-coverage-gaps'
FILL = 'csv-fill-numeric-gaps'
FREQ = 'json-field-value-frequencies'
SETTINGS = {
    'stations.csv': {'Resource column':'station','Start column':'start','End column':'end','Window start':'0','Window end':'60'},
    'shelf-bays.csv': {'Resource column':'aisle','Start column':'from','End column':'to','Window start':'10','Window end':'20'},
    'sensor.csv': {'Numeric column':'reading'},
    'survey.csv': {'Numeric column':'height'},
    'shipping.json': {'Field name':'status'},
    'reading-codes.json': {'Field name':'code'},
}
CONFIG = {
    GAPS: ('Find uncovered spans','Download JSON','coverage-gaps.json','text/csv','increasing endpoints',
           lambda o: (f"{o['Resource column']},{o['Start column']},{o['End column']}\nPrivateB40,12,12\n").encode()),
    FILL: ('Fill internal blanks','Download CSV','filled-numeric-gaps.csv','text/csv','plain decimal',
           lambda o: (f"id,{o['Numeric column']}\nPrivateB40,=9\n").encode()),
    FREQ: ('Count field values','Download JSON','field-frequencies.json','application/json','scalar',
           lambda o: json.dumps([{o['Field name']: ['PrivateB40']}]).encode()),
}

def verify(name, data):
    text = data.decode('utf-8')
    if name in ('sensor.csv', 'survey.csv'):
        heading,*rows=csv.reader(io.StringIO(text,newline=''))
        if name=='sensor.csv':
            assert heading==['minute','reading']
            assert rows==[['00',''],['01','-1'],['02','1'],['03','3'],['04','5'],['05','']]
        else:
            assert heading==['point','height','note']
            assert rows==[['001','0','base'],['002','0.000001',"'=CHECK()"],['003','0.000001','తోట']]
    elif name in ('stations.csv','shelf-bays.csv'):
        val=json.loads(text)
        assert val['totalGaps']==2
        def spans(resource,a,b):
            return {'resource':resource,'gaps':[{'start':a,'end':b,'length':b-a}],'uncovered':b-a}
        if name=='stations.csv':
            assert val['window']=={'start':0,'end':60} and val['coverage']==[spans('North',30,45),spans('South',0,35)]
        else:
            assert val['window']=={'start':10,'end':20} and val['coverage']==[spans('తెలుగు',16,20),spans('East',10,20)]
    else:
        val=json.loads(text)
        if name=='shipping.json':
            expected=[('string','ready',2),('null',None,1),('boolean',False,1),('string','false',1)]
            assert val['missing']==1 and val['field']=='status'
        else:
            expected=[('number','9007199254740993',2),('number','9007199254740992',1),('string','9007199254740993',1),('number','1e0',1),('number','1',1)]
            assert val['missing']==0 and val['field']=='code'
        assert val['records']==6
        assert [(x['type'],x['value'],x['count']) for x in val['values']]==expected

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
            if 'privateb40' in unquote(req.url + str(req.headers) + (req.post_data or '')).lower():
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
                chooser.value.set_files({'name':'PrivateB40'+suffix, 'mimeType':mime, 'buffer':contents})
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
            print('PASS B40 DATA', width, guide['slug'], flush=True)
        context.close()
    browser.close()
