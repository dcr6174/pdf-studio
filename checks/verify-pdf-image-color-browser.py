"""Verify PDF Inspector color reports and older sections with no data uploads."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
proxy = os.environ.get('HTTPS_PROXY') if origin.startswith('https://') else None
with TemporaryDirectory() as temp, sync_playwright() as pw:
    shared, printer = (Path(temp) / name for name in ('color-reference.pdf', 'color-proof.pdf'))
    subprocess.run(['node', 'checks/verify-pdf-image-color-spaces.mjs', str(shared), str(printer)], check=True)
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                 args=['--no-sandbox', '--disable-dev-shm-usage'],
                                 proxy={'server': proxy} if proxy else None)
    for width in (360, 1366):
        ctx = browser.new_context(viewport={'width': width, 'height': 900}, is_mobile=width == 360,
                                  has_touch=width == 360, accept_downloads=True,
                                  color_scheme='dark' if width == 360 else 'light',
                                  service_workers='block', ignore_https_errors=bool(proxy))
        unexpected = []

        def guard(route):
            req = route.request
            if req.method in ('GET', 'HEAD') and not req.post_data_buffer and req.url.startswith(origin + '/'):
                if any(marker in req.url for marker in ('color-reference.pdf', 'color-proof.pdf', '-PRIVATE')):
                    unexpected.append(req.url)
                    route.abort()
                else:
                    route.continue_()
            else:
                if any(marker in (req.post_data or '') or marker in req.url
                       for marker in ('%PDF-', '-PRIVATE', 'color-reference.pdf', 'color-proof.pdf')):
                    unexpected.append(req.url)
                route.abort()

        ctx.route('**/*', guard)
        page = ctx.new_page()
        assert page.goto(origin + '/tools/pdf-inspector', wait_until='networkidle', timeout=60000).ok
        choose = page.get_by_role('button', name=re.compile(r'^Choose your PDF'))
        check = page.get_by_text('Image color spaces', exact=True).filter(visible=True)
        download = page.get_by_role('button', name='Download report', exact=True)
        change = page.get_by_role('button', name='Choose another file', exact=True)

        def open_pdf(file):
            with page.expect_file_chooser() as event:
                choose.click()
            event.value.set_files(str(file))
            expect(download).to_be_enabled(timeout=75000)
            expect(check.first).to_be_visible()

        def export():
            with page.expect_download() as event:
                download.click()
            assert event.value.suggested_filename == 'pdf-studio-pdf-inspector.json'
            data = Path(event.value.path()).read_text()
            assert '-PRIVATE' not in data
            return {entry['key']: entry for entry in json.loads(data)['checks']}

        open_pdf(shared)
        check.first.click()
        expect(page.get_by_text('2 distinct image resources across 2 pages checked.', exact=True)).to_be_visible()
        expect(page.get_by_text('Device RGB · 3 components', exact=True)).to_be_visible()
        expect(page.get_by_text('Device CMYK · 4 components', exact=True)).to_be_visible()
        data = export()
        assert data['imageColorSpaces']['report']['images'][0]['declarations'] == [
            {'space': 'Device RGB', 'components': 3, 'pages': [1]},
            {'space': 'Device CMYK', 'components': 4, 'pages': [2]},
        ]
        assert data['imageDimensions']['report']['images'][0]['width'] == 13
        assert data['annotations']['report']['pages'][0]['types'][0]['type'] == 'Sticky note'
        assert len(data) == 22
        change.click()
        expect(download).to_have_count(0)
        open_pdf(printer)
        check.first.click()
        expect(page.get_by_text('ICC profile · 4 components', exact=True)).to_be_visible()
        expect(page.get_by_text('Indexed palette · base Device RGB · 1 component', exact=True)).to_be_visible()
        expect(page.get_by_text('Not declared', exact=True).last).to_be_visible()
        data = export()
        assert data['imageColorSpaces']['report']['uniqueImageResources'] == 8
        assert len(data['imageDimensions']['report']['images']) == 2
        assert data['annotations']['report']['total'] == 0
        assert not unexpected, unexpected
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        print(f'PASS {width}px: browser-local color cases and older dimensions/annotations, replacement and download.', flush=True)
        ctx.close()
    browser.close()
