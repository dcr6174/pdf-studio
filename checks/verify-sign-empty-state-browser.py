#!/usr/bin/env python3
"""The first move on Sign PDF is "Add a signature" with nothing set yet.

That click must open the signature picker with the name field focused, and it
must not throw: a page error on the obvious first click is a dead end for the
reader. This drives exactly that and asserts the dialog, the focus and a clean
console.

Usage: verify-sign-empty-state-browser.py <site-url>
Environment: CHROMIUM_PATH, SCREENSHOT_DIR
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FIXTURE = ROOT / 'public' / 'test-fixtures' / 'resize.pdf'
TIMEOUT = 90_000


def fail(message: str) -> None:
    print('FAIL: ' + message)
    sys.exit(1)


def run(base: str) -> None:
    if not FIXTURE.exists():
        fail('missing fixture %s' % FIXTURE)
    screenshots = pathlib.Path(os.environ.get('SCREENSHOT_DIR', ROOT / 'checks' / 'screenshots'))
    screenshots.mkdir(parents=True, exist_ok=True)
    launch = {'args': ['--no-sandbox', '--disable-dev-shm-usage']}
    binary = os.environ.get('CHROMIUM_PATH')
    if binary:
        launch['executable_path'] = binary
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(**launch)
        except Exception as error:
            print('SKIP: browser unavailable (%s)' % str(error).splitlines()[0][:160])
            sys.exit(3)
        try:
            for width, height in ((1360, 1000), (390, 844)):
                page = browser.new_page(viewport={'width': width, 'height': height})
                page_errors = []
                page.on('pageerror', lambda error, page_errors=page_errors: page_errors.append(str(error)))
                page.goto(base + '/tools/sign-pdf', wait_until='domcontentloaded', timeout=TIMEOUT)
                page.wait_for_timeout(2500)
                with page.expect_file_chooser(timeout=TIMEOUT) as chooser:
                    page.get_by_role('button', name='Choose files').click()
                chooser.value.set_files(str(FIXTURE))
                page.wait_for_timeout(4000)

                button = page.get_by_role('button', name='Add a signature').first
                if button.count() == 0:
                    fail('%dpx: the Add a signature button never appeared after loading a PDF' % width)
                button.click(timeout=TIMEOUT)
                page.wait_for_timeout(2000)

                if page_errors:
                    page.screenshot(path=str(screenshots / ('sign-empty-%d.png' % width)))
                    fail('%dpx: clicking Add a signature with nothing set threw %r' % (width, page_errors[0][:160]))
                if page.locator('[role=dialog]').count() == 0:
                    fail('%dpx: clicking Add a signature did not open the signature picker' % width)
                focused = page.evaluate("""() => {
                    const el = document.activeElement;
                    if (!el) return '';
                    return (el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.tagName || '').trim();
                }""")
                if focused != 'Enter your name':
                    page.screenshot(path=str(screenshots / ('sign-empty-%d.png' % width)))
                    fail('%dpx: the name field was not focused, focus was on %r' % (width, focused))
                page.screenshot(path=str(screenshots / ('sign-empty-%d.png' % width)))
                page.close()
        finally:
            browser.close()
    print('PASS: Add a signature with nothing set opens the picker, focuses the name field, and throws nothing at 1360 and 390.')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('usage: verify-sign-empty-state-browser.py <site-url>')
        sys.exit(2)
    run(sys.argv[1].rstrip('/'))
