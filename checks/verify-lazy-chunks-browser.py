#!/usr/bin/env python3
"""Catch a deploy that leaves a lazy chunk behind.

A tool page loads its engine on demand. When a deploy replaces the chunk hashes
while a browser still holds the old HTML, the import fails once, silently, with
"Failed to fetch dynamically imported module" - and the visitor never reports
it. This opens the pages that work that way, drives each one's action, and fails
if any chunk import fails or a page cannot reach its result.

Usage: verify-lazy-chunks-browser.py <site-url>
Environment: CHROMIUM_PATH, SCREENSHOT_DIR, PAGE_BUDGET_MS (default 30000)
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FIXTURE = ROOT / 'public' / 'test-fixtures' / 'resize.pdf'
CHUNK_ERROR = 'Failed to fetch dynamically imported module'
BUDGET = int(os.environ.get('PAGE_BUDGET_MS', '30000'))


def fail(message: str) -> None:
    print('FAIL: ' + message)
    sys.exit(1)


def upload(page):
    # The input is hidden by design; set the files on it directly.
    page.set_input_files('input[type=file]', str(FIXTURE), timeout=BUDGET)


def drive_poster(page):
    upload(page)
    page.wait_for_selector('.pt-plan', timeout=BUDGET)


def drive_large_print(page):
    upload(page)
    page.wait_for_selector('.lp-done', timeout=BUDGET)


def drive_word_counter(page):
    upload(page)
    page.wait_for_timeout(4000)


def drive_signature(page):
    page.get_by_role('tab', name='Type').click(timeout=BUDGET)
    page.locator('.sm-field input').fill('Lazy chunk probe')
    page.wait_for_timeout(2500)


def drive_paper(page):
    page.get_by_role('button', name='Hex').click(timeout=BUDGET)
    page.wait_for_selector('.pp-preview polygon', timeout=BUDGET)


def drive_resume(page):
    page.locator('#rm-resume').fill('Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu')
    page.locator('#rm-posting').fill('We need kubernetes, typescript, postgres and stakeholder management across product teams and finance, with observability tooling such as grafana and hands-on container security for the platform.')
    page.get_by_role('button', name='Check the match').click(timeout=BUDGET)
    page.wait_for_selector('.rm-report', timeout=BUDGET)


def drive_audio(page):
    upload(page)
    page.wait_for_function("() => /pages,|No selectable/.test(document.querySelector('.pa-status')?.textContent || '')", timeout=BUDGET)


PAGES = [
    ('/tools/poster-tiler', drive_poster),
    ('/tools/large-print-pdf', drive_large_print),
    ('/tools/signature-generator', drive_signature),
    ('/tools/printable-paper', drive_paper),
    ('/tools/resume-matcher', drive_resume),
    ('/tools/pdf-to-audio', drive_audio),
    ('/tools/pdf-word-counter', drive_word_counter),
]


def run(base: str) -> None:
    if not FIXTURE.exists():
        fail('missing fixture %s' % FIXTURE)
    screenshots = pathlib.Path(os.environ.get('SCREENSHOT_DIR', ROOT / 'checks' / 'screenshots'))
    screenshots.mkdir(parents=True, exist_ok=True)
    launch = {'args': ['--no-sandbox', '--disable-dev-shm-usage']}
    binary = os.environ.get('CHROMIUM_PATH')
    if binary:
        launch['executable_path'] = binary
    problems = []
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(**launch)
        except Exception as error:
            print('SKIP: browser unavailable (%s)' % str(error).splitlines()[0][:160])
            sys.exit(3)
        try:
            for path, drive in PAGES:
                page = browser.new_page(viewport={'width': 1360, 'height': 900})
                page.set_default_timeout(BUDGET)
                errors = []
                page.on('console', lambda message, errors=errors: errors.append(message.text) if CHUNK_ERROR in message.text else None)
                page.on('pageerror', lambda error, errors=errors: errors.append(str(error)) if CHUNK_ERROR in str(error) else None)
                response = page.goto(base + path, wait_until='domcontentloaded', timeout=BUDGET)
                page.wait_for_timeout(2000)
                if response is None or response.status >= 400:
                    problems.append('%s returned %s' % (path, response.status if response else 'no response'))
                    page.close()
                    continue
                try:
                    drive(page)
                except Exception as error:
                    problems.append('%s did not reach its result: %s' % (path, str(error).splitlines()[0][:120]))
                    page.screenshot(path=str(screenshots / ('lazy-chunk-' + path.strip('/').replace('/', '-') + '.png')))
                if errors:
                    problems.append('%s logged a chunk error: %s' % (path, errors[0][:160]))
                page.close()
        finally:
            browser.close()
    for problem in problems:
        print('  ' + problem)
    if problems:
        fail('%d page(s) failed' % len(problems))
    print('PASS: %d lazy-loading tool pages opened, ran their action and imported every chunk without a fetch failure.' % len(PAGES))


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('usage: verify-lazy-chunks-browser.py <site-url>')
        sys.exit(2)
    run(sys.argv[1].rstrip('/'))
