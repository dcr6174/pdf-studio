"""Run against a built local Worker with Python Playwright and Chromium."""
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
assert urlsplit(origin).hostname in ('localhost', '127.0.0.1')
paths = {'en': '/read', 'hi': '/hi/read', 'te': '/te/read'}
fixture = Path('public/examples/verified-tools/word-input.pdf').resolve()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                 args=['--disable-dev-shm-usage', '--disable-gpu'])
    for width in (320, 390, 1366):
        ctx = browser.new_context(viewport={'width': width, 'height': 820},
                                  has_touch=width < 600, service_workers='block', reduced_motion='reduce')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith((origin + '/', 'blob:', 'data:'))
                  and r.request.method == 'GET' else r.abort())
        p = ctx.new_page()
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.set_default_timeout(15000)
        for lang, path in paths.items():
            assert p.goto(origin + path, wait_until='domcontentloaded').status == 200
            p.wait_for_selector('html[data-ready]')
            nav = p.locator('.lt-locales')
            expect(nav).to_have_count(1)
            expect(nav).to_be_hidden()
            expect(p.locator('head link[hreflang]')).to_have_count(4)
            trigger = p.locator('button[aria-label="Reading preferences"]' if lang == 'en'
                                else '.lt-reader-settings summary')
            trigger.click()
            expect(nav).to_be_visible()
            assert nav.locator('a').evaluate_all('as=>as.map(a=>a.pathname)') == list(paths.values())
            expect(nav.locator('[aria-current="page"]')).to_have_attribute('href', path)
            for link in nav.locator('a').all():
                expect(link).to_be_in_viewport()
                assert link.evaluate('a=>a.scrollWidth <= a.clientWidth+1')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            if lang == 'en':
                p.keyboard.press('Escape')
            else:
                trigger.click()
            expect(nav).to_be_hidden()
            trigger.click()
            target = {'en': 'te', 'te': 'hi', 'hi': 'en'}[lang]
            nav.locator(f'a[hreflang="{target}"]').click()
            p.wait_for_url(origin + paths[target])
            p.wait_for_selector('html[data-ready]')
            expect(nav).to_be_hidden()
            print('PASS', width, path, 'settings and switching')
        p.goto(origin + '/read', wait_until='domcontentloaded')
        p.wait_for_selector('html[data-ready]')
        p.locator('input[aria-label="Open a local document"]').set_input_files(fixture)
        p.locator('button[aria-label="Appearance"]').first.click()
        expect(p.locator('.rr-languages')).to_be_visible()
        prompts = []
        def dismiss(dialog):
            prompts.append(dialog.message)
            dialog.dismiss()
        p.once('dialog', dismiss)
        p.locator('.rr-languages a[hreflang="hi"]').click()
        assert prompts and p.url == origin + '/read'
        expect(p.locator('.rr-languages')).to_be_visible()
        assert not errors, errors
        print('PASS', width, 'open document and cancel language change')
        ctx.close()
    browser.close()
