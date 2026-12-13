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
GUIDES = json.loads((ROOT / 'lib/data-b44-guides.ts').read_text().split('=', 1)[1].strip().rstrip(';'))


WEEK='csv-weekly-availability-intersection'
PAIR='csv-grouped-pair-checklist'
REVERSE='json-reverse-lookup-audit'
SETTINGS={
 'rehearsal.csv':{}, 'lab-night.csv':{}, 'cupboards.json':{}, 'captions.json':{},
 'stock-count.csv': {'Group column':'depot','Item column':'part','Required groups, separated by |':'East|West','Required items, separated by |':'Kit|Tape'},
 'translations.csv': {'Group column':'section','Item column':'locale','Required groups, separated by |':'Intro|Help','Required items, separated by |':'te|en'},
}
CONFIG={
 WEEK:('Find shared weekly windows','Download JSON',WEEK+'.json','text/csv','exact headers',lambda v:b'person,Mon\nPrivateB44,08:00-09:00\n'),
 PAIR:('Check required pairs','Download JSON',PAIR+'.json','text/csv','distinct exact',lambda v:b'bad,header\nPrivateB44,wrong\n'),
 REVERSE:('Audit reverse lookups','Download JSON',REVERSE+'.json','application/json','Every value must be a string',lambda v:b'{"PrivateB44":2}'),
}
def span(start,end,minutes):
    return dict(start=start,end=end,minutes=minutes)

def week(options):
    return dict(people=2,days=[dict(day=day,windows=options.get(day,[])) for day in ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']])

def verify(name,data):
    outputs={
        'rehearsal.csv':week(dict(Mon=[span('18:30','19:00',30),span('20:00','20:30',30)],Wed=[span('18:45','19:30',45)])),
        'lab-night.csv':week(dict(Fri=[span('23:30','24:00',30)],Sat=[span('00:15','00:45',30)])),
        'stock-count.csv':dict(required=4,covered=3,missing=[dict(group='West',item='Tape')],duplicates=[dict(group='East',item='Kit',records=[1,2])],unexpected=[dict(group='West',item='Glue',records=[5])]),
        'translations.csv':dict(required=4,covered=1,missing=[dict(group='Intro',item='en'),dict(group='Help',item='te'),dict(group='Help',item='en')],duplicates=[],unexpected=[dict(group='Intro',item='hi',records=[2])]),
        'cupboards.json':dict(entries=3,distinctValues=2,collisions=[dict(value='North',keys=['cupboard-a','cupboard-b'])]),
        'captions.json':dict(entries=4,distinctValues=3,collisions=[dict(value='దారి',keys=['navigation','directions'])]),
    }
    assert json.loads(data)==outputs[name]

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
            if 'privateb44' in unquote(req.url + str(req.headers) + (req.post_data or '')).lower():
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
            result = page.locator('#file-utility-output')
            run = page.get_by_role('button', name=run_text, exact=True)
            download = page.get_by_role('button', name=download_text, exact=True)
            def select(contents):
                with page.expect_file_chooser() as chooser:
                    activate(page.get_by_role('button', name=re.compile(r'^(Select file|Choose a different file)')))
                chooser.value.set_files({'name':'PrivateB44'+suffix, 'mimeType':mime, 'buffer':contents})
            def check_output():
                activate(run)
                expect(result).not_to_have_value('',timeout=20000)
                with page.expect_download() as dl:
                    activate(download)
                assert dl.value.suggested_filename == 'pdf-studio-' + file_name
                verify(name, Path(dl.value.path()).read_bytes())
            select(sample)
            for label, value in options.items():
                page.get_by_label(label, exact=True).fill(value)
            check_output()
            select(invalid(options))
            expect(result).to_be_hidden()
            expect(result).to_have_value('')
            activate(run)
            expect(page.get_by_role('alert')).to_contain_text(alert)
            expect(download).to_be_disabled()
            select(sample)
            check_output()
            assert not errors, errors
            print('PASS B44 DATA', width, guide['slug'], flush=True)
        context.close()
    browser.close()
