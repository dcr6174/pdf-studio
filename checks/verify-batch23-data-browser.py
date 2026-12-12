import json
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
guides = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {batch23DataGuides} from './lib/batch23-data-guides.ts'; console.log(JSON.stringify(batch23DataGuides));"
], text=True))
controls = {
    'fixed-width-record-audit': ('Check record alignment', 'JSON', 'txt', ['Field widths separated by spaces']),
    'json-pointer-type-audit': ('Check path types', 'JSON', 'json', ['Path and type pairs as JSON']),
    'csv-cell-edge-whitespace-audit': ('Find padded cells', 'JSON', 'csv', []),
}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
                                args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={'width': width, 'height': 850},
                                  has_touch=width < 400, is_mobile=width < 400, accept_downloads=True)
        page = ctx.new_page()
        seen = []
        page.on('request', lambda req: seen.append((req.method, req.url, req.post_data or '')))
        for g in guides:
            slug = g['tool']
            action, fmt, extension, labels = controls[slug]
            route = '/utilities/' + slug
            guide = '/utilities/guides/' + g['slug']
            assert page.goto(origin + guide, timeout=50000).status == 200
            page.locator('main a[href="' + route + '"]').first.click()
            page.wait_for_url(origin + route)
            entry = page.locator('#everyday-input')
            output = page.locator('#everyday-output')
            sample = page.get_by_role('button', name='Try sample', exact=True)
            sample.click()
            expect(output).not_to_have_value('')
            fields = g['input'].split('\n', len(labels))
            for label, val in zip(labels, fields[:-1]):
                page.get_by_role('textbox', name=label, exact=True).fill(val)
            source = fields[-1]
            picker = page.locator('.everyday-editor input[type=file]').last
            expect(picker).to_have_attribute('accept', '.json,.txt,application/json,text/plain' if extension == 'json' else '.txt,text/plain' if extension == 'txt' else '.csv,.txt,text/csv,text/plain')
            picker.set_input_files({'name': 'B23-private-source.' + extension, 'mimeType': 'text/plain',
                                    'buffer': source.encode()})
            expect(entry).to_have_value(source)
            button = page.get_by_role('button', name=action, exact=True)
            button.click()
            expect(output).to_have_value(g['expected'].replace('\r\n', '\n'))
            save = page.get_by_role('button', name='Download ' + fmt, exact=True)
            with page.expect_download() as ev:
                save.click()
            assert ev.value.suggested_filename == 'pdf-studio-' + slug + '.' + fmt.lower()
            assert Path(ev.value.path()).read_bytes() == g['expected'].encode()
            expect(page.locator('main a[href="' + guide + '"]').first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (route, width)
            if extension == 'txt':
                page.get_by_role('textbox', name=labels[0], exact=True).fill('301')
            else:
                entry.fill('"broken B23-NO-UPLOAD')
            expect(output).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            expect(save).to_be_disabled()
            picker.set_input_files({'name': 'B23-private-bad.' + extension, 'mimeType': 'text/plain',
                                    'buffer': b'B23-NO-UPLOAD-\xff'})
            expect(page.get_by_role('alert')).to_contain_text('not UTF-8')
            expect(save).to_be_disabled()
            sample.click()
            expect(output).not_to_have_value('')
            print('PASS', width, g['slug'], flush=True)
        assert not any(any(s in str(record) for s in ('B23-private-', 'B23-NO-UPLOAD', '9007199254740993', '00199', 'réunion, salle A'))
                       for record in seen), seen
        assert not any(method not in ('GET', 'HEAD', 'OPTIONS') and not url.endswith('/api/analytics')
                       for method, url, _ in seen), seen
        ctx.close()
    browser.close()
