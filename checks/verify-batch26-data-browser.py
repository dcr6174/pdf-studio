import json
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
guides = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {batch26DataGuides} from './lib/batch26-data-guides.ts'; console.log(JSON.stringify(batch26DataGuides));"
], text=True))
controls = {
    'csv-values-to-cross-tab': ('Build cross-tab', 'CSV', 'csv',
                               ['Row label header', 'Column label header', 'Value header']),
    'csv-merge-resource-intervals': ('Merge resource intervals', 'CSV', 'csv',
                                    ['Resource header', 'Start header', 'End header']),
    'csv-normalize-grouped-decimals': ('Normalize decimal column', 'CSV', 'csv',
                                       ['Decimal header', 'Source decimal style']),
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
                if label == 'Source decimal style':
                    page.get_by_role('combobox', name=label, exact=True).select_option(label=val)
                else:
                    page.get_by_role('textbox', name=label, exact=True).fill(val)
            source = fields[-1]
            picker = page.locator('.everyday-editor input[type=file]').last
            accept = ('.json,.txt,application/json,text/plain'
                      if extension == 'json' else '.csv,.txt,text/csv,text/plain')
            expect(picker).to_have_attribute('accept', accept)
            picker.set_input_files({'name': 'B26-private-source.' + extension, 'mimeType': 'text/plain',
                                    'buffer': source.encode()})
            expect(entry).to_have_value(source.replace('\r\n', '\n'))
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
            entry.fill('"broken B26-NO-UPLOAD')
            expect(output).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            expect(save).to_be_disabled()
            picker.set_input_files({'name': 'B26-private-bad.' + extension, 'mimeType': 'text/plain',
                                    'buffer': b'B26-NO-UPLOAD-\xff'})
            expect(page.get_by_role('alert')).to_contain_text('not UTF-8')
            expect(save).to_be_disabled()
            sample.click()
            expect(output).not_to_have_value('')
            print('PASS', width, g['slug'], flush=True)
        assert not any(any(s in str(record) for s in ('B26-private-', 'B26-NO-UPLOAD',
                                                      '0007', '1.200,50')) for record in seen), seen
        assert not any(method not in ('GET', 'HEAD', 'OPTIONS') and not url.endswith('/api/analytics')
                       for method, url, _ in seen), seen
        ctx.close()
    browser.close()
