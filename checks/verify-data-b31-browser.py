import csv
import io
import json
import os
import sys
import zipfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip('/')
origin = urlsplit(base).netloc
cases = json.loads((Path(__file__).parent / 'data-b31-cases.json').read_text())
names = {
    'csv-systematic-sample': ('Source CSV', 'Select records', 'CSV', ['First data record', 'Interval (records)', 'Maximum rows (optional)']),
    'jsonl-byte-batches': ('Source JSON Lines', 'Create batches', 'ZIP', ['Bytes per file']),
    'markdown-footnote-renumber': ('Source Markdown', 'Renumber footnotes', 'MD', []),
}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), headless=True, args=['--no-sandbox'])
    for width in (1366, 360):
        for case in cases:
            ctx = browser.new_context(viewport={'width': width, 'height': 850}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True, service_workers='block')
            failures = []
            def inspect(route):
                req = route.request
                url = urlsplit(req.url)
                if any(s in (req.url + str(req.post_data) + str(req.headers)).lower() for s in ('b31_value_sentinel', 'b31_file_sentinel')):
                    failures.append('private marker appeared in a request')
                if url.netloc == origin:
                    route.continue_()
                else:
                    if not (url.scheme == 'https' and url.netloc == 'pagead2.googlesyndication.com' and url.path == '/pagead/js/adsbygoogle.js' and url.query == 'client=ca-pub-1116637142188934' and req.method == 'GET' and not req.post_data):
                        failures.append('unexpected off-origin request')
                    route.abort()
            ctx.route('**/*', inspect)
            page = ctx.new_page()
            page.on('pageerror', lambda exc: failures.append(str(exc)))
            label, action, extension, options = names[case['tool']]
            guide = '/utilities/guides/' + case['guide']
            tool = '/utilities/' + case['tool']
            page.goto(base + guide, wait_until='domcontentloaded')
            page.locator(f'a[href="{tool}"]').first.click()
            expect(page.locator(f'a[href="{guide}"]').first).to_have_count(1)
            field = page.get_by_role('textbox', name=label, exact=True)
            run = page.get_by_role('button', name=action, exact=True)
            result = page.get_by_role('region', name='Result')
            clear = page.get_by_role('button', name='Clear', exact=True)
            page.get_by_role('button', name='Use sample', exact=True).click()
            run.click()
            expect(result).to_be_visible()
            clear.click()
            field.fill('B31_VALUE_SENTINEL')
            run.click()
            expect(page.get_by_role('alert')).to_be_visible()
            expect(result).to_have_count(0)
            page.get_by_label('Load local file').set_input_files({'name': 'B31_FILE_SENTINEL.txt', 'mimeType': 'text/plain', 'buffer': case['source'].encode()})
            expect(field).to_have_value(case['source'])
            for option, value in zip(options, case['options']):
                page.get_by_role('textbox', name=option, exact=True).fill(value)
            run.click()
            expect(result).to_be_visible()
            with page.expect_download() as d:
                page.get_by_role('button', name='Download ' + extension).click()
            download = d.value
            assert download.suggested_filename == f'pdf-studio-{case["tool"]}.{extension.lower()}'
            raw = Path(download.path()).read_bytes()
            if extension == 'ZIP':
                with zipfile.ZipFile(io.BytesIO(raw)) as archive:
                    assert archive.testzip() is None and len(raw) < 1100000
                    manifest = json.loads(archive.read('batches.json'))
                    assert manifest['byteLimit'] == int(case['options'][0])
                    assert manifest['records'] == len(case['source'].splitlines())
                    assert len(manifest['files']) == len(case['expected'])
                    assert archive.namelist() == [f'batch-{i:03d}.jsonl' for i in range(1, len(case['expected']) + 1)] + ['batches.json']
                    index = 1
                    for value, rec in zip(case['expected'], manifest['files']):
                        actual = archive.read(rec['file'])
                        assert actual == value.encode()
                        assert len(actual) == rec['bytes'] <= manifest['byteLimit']
                        assert rec['startRecord'] == index and rec['records'] == len(value.splitlines())
                        index += rec['records']
                        for line in value.splitlines():
                            json.loads(line)
            else:
                assert raw.decode() == case['expected'], case['guide']
                if extension == 'CSV':
                    rows = list(csv.reader(io.StringIO(case['source'])))
                    start, interval, limit = case['options']
                    found = rows[int(start)::int(interval)]
                    assert list(csv.reader(io.StringIO(raw.decode()))) == rows[:1] + (found[:int(limit)] if limit else found)
            assert not failures, failures
            assert page.locator('.data-b28').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1')
            clear.click()
            expect(field).to_have_value('')
            expect(result).to_have_count(0)
            ctx.close()
            print(width, case['guide'], 'OK', flush=True)
    browser.close()
