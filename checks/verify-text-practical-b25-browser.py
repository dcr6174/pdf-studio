import json
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
guides = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {textPracticalB25Guides} from './lib/text-practical-b25-guides.ts'; console.log(JSON.stringify(textPracticalB25Guides));"
], text=True))
controls = {
    'thread-splitter': ('Split draft', 'text', 'txt', 'Character budget per part', 'B25-TEXT-PRIVATE-abcdefghijklmnop', 'too long'),
    'english-words-to-number': ('Convert number words', 'text', 'txt', None, 'B25-TEXT-PRIVATE', 'Line 1'),
    'markdown-pipe-table-to-csv': ('Convert table to CSV', 'CSV', 'csv', None, '| Name |\n| --- |\n| =B25-TEXT-PRIVATE |', 'formula'),
}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
                                args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={'width': width, 'height': 850}, has_touch=width < 400,
                                  is_mobile=width < 400, accept_downloads=True)
        page = ctx.new_page()
        seen = []
        page.on('request', lambda req: seen.append((req.method, req.url, req.post_data or '')))
        for g in guides:
            slug = g['tool']
            action, fmt, ext, setting, invalid, error = controls[slug]
            route, guide = '/utilities/' + slug, '/utilities/guides/' + g['slug']
            assert page.goto(origin + guide, timeout=45000).status == 200
            page.locator('main a[href="' + route + '"]').first.click()
            page.wait_for_url(origin + route)
            entry, output = page.locator('#everyday-input'), page.locator('#everyday-output')
            sample = page.get_by_role('button', name='Try sample', exact=True)
            sample.click()
            expect(output).not_to_have_value('')
            source = g['input']
            if setting:
                budget, source = source.split('\n', 1)
                page.get_by_role('textbox', name=setting, exact=True).fill(budget)
            picker = page.locator('.everyday-editor input[type=file]').last
            picker.set_input_files({'name': 'B25-TEXT-FILENAME.txt', 'mimeType': 'text/plain',
                                    'buffer': source.encode()})
            expect(entry).to_have_value(source)
            button = page.get_by_role('button', name=action, exact=True)
            button.click()
            expect(output).to_have_value(g['expected'].replace('\r\n', '\n'))
            save = page.get_by_role('button', name='Download ' + fmt, exact=True)
            with page.expect_download() as ev:
                save.click()
            assert ev.value.suggested_filename == 'pdf-studio-' + slug + '.' + ext
            assert Path(ev.value.path()).read_bytes() == g['expected'].encode()
            expect(page.locator('main a[href="' + guide + '"]').first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (route, width)
            entry.fill(invalid)
            expect(output).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_contain_text(error)
            expect(save).to_be_disabled()
            picker.set_input_files({'name': 'B25-TEXT-BAD.txt', 'mimeType': 'text/plain',
                                    'buffer': b'B25-TEXT-PRIVATE-\xff'})
            expect(page.get_by_role('alert')).to_contain_text('not UTF-8')
            expect(save).to_be_disabled()
            sample.click()
            expect(output).not_to_have_value('')
            print('PASS', width, g['slug'], flush=True)
        assert not any(any(s in str(record) for s in ('B25-TEXT-PRIVATE', 'B25-TEXT-FILENAME', 'B25-TEXT-BAD'))
                       for record in seen), seen
        assert not any(method not in ('GET', 'HEAD', 'OPTIONS') and not url.endswith('/api/analytics')
                       for method, url, _ in seen), seen
        ctx.close()
    browser.close()
