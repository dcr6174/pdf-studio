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
GUIDES = json.loads((ROOT / 'lib/data-b39-guides.ts').read_text().split('=', 1)[1].strip().rstrip(';'))
CSV_HEADERS = 'csv-flatten-multirow-header'
CSV_KEYS = 'csv-append-composite-key'
JSON_INDEX = 'json-index-records-by-id'
SETTINGS = {
    'water-meter.csv': {'Heading rows': '2', 'Column separator': ' / '},
    'exhibit-labels.csv': {'Heading rows': '3', 'Column separator': ' > '},
    'supplier-parts.csv': {'Key columns': 'vendor,part', 'New header': 'composite_key'},
    'translation-cards.csv': {'Key columns': 'locale,"card, ID"', 'New header': 'card_key'},
    'device-catalog.json': {'Record ID property': 'id'},
    'translation-lookup.json': {'Record ID property': 'label'},
}
CONFIG = {
    CSV_HEADERS: ('Flatten headers', 'Download CSV', 'flattened-headers.csv', 'text/csv', 'distinct nonempty',
                  lambda inputs: b'A,A\nB,B\n' + (b'C,C\n' if inputs['Heading rows'] == '3' else b'') + b'PrivateB39,2\n'),
    CSV_KEYS: ('Add key column', 'Download CSV', 'composite-keys.csv', 'text/csv', 'exact field names',
               lambda _: b'Missing,Unknown\nPrivateB39,2\n'),
    JSON_INDEX: ('Index records', 'Download JSON', 'record-lookup.json', 'application/json', 'repeats an ID',
                 lambda _: b'[{"id":"PrivateB39","label":"PrivateB39"},{"id":"PrivateB39","label":"PrivateB39"}]'),
}

def verify(name, data):
    text = data.decode('utf-8')
    if name.endswith('.json'):
        result = json.loads(text)
        if name == 'device-catalog.json':
            assert result == {'017': {'id': '017', 'label': 'Meter', 'setting': 9007199254740993},
                              '17': {'id': '17', 'label': 'Thermometer', 'setting': 0}}
        else:
            assert result == {'🌱/తోట': {'label': '🌱/తోట', 'words': ['తోట', 'garden']},
                              'a~b/c': {'label': 'a~b/c', 'words': []}}
        return
    heading, *rows = csv.reader(io.StringIO(text, newline=''))
    if name == 'water-meter.csv':
        assert heading == ['Station', 'January / Cold', 'January / Warm', 'February / Cold']
        assert rows == [['001', '8', '12', '9'], ['002', '7', '11', '8']]
    elif name == 'exhibit-labels.csv':
        assert heading == ['Gallery > North > తెలుగు', 'Gallery > North > English', 'Gallery > South > English']
        assert rows == [['నది', 'River', "'=CHECK()"]]
    elif name == 'supplier-parts.csv':
        assert heading == ['vendor', 'part', 'description', 'composite_key']
        assert [json.loads(row[3]) for row in rows] == [['A-B', 'C'], ['A', 'B-C'], ['A-B', 'C']]
    else:
        assert heading == ['locale', 'card, ID', 'value', 'card_key']
        assert [(row[2], json.loads(row[3])) for row in rows] == [
            ('తోట', ['te', '007']), ('Unassigned', ['en', '']), ('Garden', ['te', '7'])]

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
            if 'privateb39' in unquote(req.url + str(req.headers) + (req.post_data or '')).lower():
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
                chooser.value.set_files({'name':'PrivateB39'+suffix, 'mimeType':mime, 'buffer':contents})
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
            print('PASS B39 DATA', width, guide['slug'], flush=True)
        context.close()
    browser.close()
