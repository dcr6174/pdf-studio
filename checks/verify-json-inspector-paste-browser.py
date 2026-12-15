"""Check that the standalone JSON inspector preserves local paste and file workflows."""
import json
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                 args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in (360, 1366):
        ctx = browser.new_context(viewport={'width': width, 'height': 900}, is_mobile=width == 360,
                                  has_touch=width == 360, accept_downloads=True, service_workers='block')
        data_requests = []

        def guard(route):
            req = route.request
            if 'PRIVATE-JSON' in req.url or 'PRIVATE-JSON' in (req.post_data or ''):
                data_requests.append(req.url)
                route.abort()
            elif req.method in ('GET', 'HEAD') and not req.post_data_buffer and req.url.startswith(origin + '/'):
                route.continue_()
            else:
                route.abort()

        ctx.route('**/*', guard)
        page = ctx.new_page()
        assert page.goto(origin + '/utilities/json-file-check', wait_until='networkidle', timeout=60000).ok
        page.get_by_text('Or paste JSON or JSON Lines', exact=True).click()
        box = page.get_by_label('JSON or JSON Lines source', exact=True)
        run = page.get_by_role('button', name='Check pasted data', exact=True)
        export = page.get_by_role('button', name='Download report', exact=True)

        def result():
            with page.expect_download() as event:
                export.click()
            assert event.value.suggested_filename == 'pdf-studio-json-file-check.json'
            raw = Path(event.value.path()).read_text()
            assert 'PRIVATE-JSON' not in raw
            return {section['key']: section for section in json.loads(raw)['checks']}

        expect(run).to_be_disabled()
        box.fill('[{" id":"PRIVATE-JSON","mark":null},{"id":2}]')
        run.click()
        expect(export).to_be_enabled()
        exact = result()['key-whitespace-positions']['report']
        assert exact['issues'] == [{'object': 1, 'key': 1, 'side': 'start'}]
        box.fill('{"value":"' + 'é' * 135000 + '"}')
        expect(export).to_have_count(0)
        run.click()
        expect(page.get_by_role('alert')).to_contain_text('smaller')
        with page.expect_file_chooser() as event:
            page.get_by_role('button', name=re.compile(r'^Choose your JSON file')).click()
        event.value.set_files({'name': 'local.ndjson', 'mimeType': 'application/x-ndjson', 'buffer': b'{"id":4}\nbroken\nnull\n'})
        expect(box).to_have_count(0)
        page.locator('.check-workspace .np-run').click()
        expect(export).to_be_enabled()
        lines = result()['lines']['report']
        assert lines['invalidLines'] == 1 and lines['problems'] == [{'line': 2, 'issue': 'Not a complete JSON value'}]
        page.get_by_role('button', name='Choose another file', exact=True).click()
        page.get_by_text('Or paste JSON or JSON Lines', exact=True).click()
        expect(box).to_have_value('')
        expect(export).to_have_count(0)
        page.get_by_text(re.compile(r'^Worked guides \([0-9]+\)$')).click()
        guides = page.get_by_role('list', name='Worked guides for this checker')
        expect(guides.get_by_role('link', name='Find the bad row in a local JSON Lines event export')).to_be_visible()
        assert not data_requests, data_requests
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        print(f'PASS {width}px: optional JSON paste, byte cap, download, file picker, no stale data or uploads.', flush=True)
        ctx.close()
    browser.close()
