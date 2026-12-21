#!/usr/bin/env python3
"""Compress every preset against a real compressible PDF in a real browser.

Usage: verify-compress-presets-browser.py <site-url>

For each preset the script selects the desktop radio at 1366 px and the mobile
selector at 390 px, compresses, downloads with "Download compressed PDF" (never
"Download original PDF") and checks the result with pypdf: never larger than the
input, the lossless preset strictly smaller, all 23 pages kept, page 1 text
still extractable.

Environment: CHROMIUM_PATH (browser binary), SCREENSHOT_DIR (where screenshots
go, default checks/screenshots).
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright
from pypdf import PdfReader

ROOT = pathlib.Path(__file__).resolve().parent.parent
FIXTURE = ROOT / 'public' / 'test-fixtures' / 'compress-text-heavy.pdf'
PRESETS = [('compact', 'Keep quality'), ('images', 'Balanced'), ('image-small', 'Smaller file')]
OPENING = 'PDF Studio compress fixture alpha.'
EXPECTED_PAGES = 23
VIEWPORTS = [(1366, 'desktop'), (390, 'mobile')]
TIMEOUT = 120_000


def fail(message: str) -> None:
    print('FAIL: ' + message)
    sys.exit(1)


def check_output(path: pathlib.Path, source_size: int, preset: str) -> int:
    size = path.stat().st_size
    if size > source_size:
        fail('%s produced a file larger than the source (%d > %d)' % (preset, size, source_size))
    if preset == 'compact' and size >= source_size:
        fail('the lossless preset did not shrink the file (%d >= %d)' % (size, source_size))
    reader = PdfReader(str(path))
    if len(reader.pages) != EXPECTED_PAGES:
        fail('%s kept %d pages, expected %d' % (preset, len(reader.pages), EXPECTED_PAGES))
    text = reader.pages[0].extract_text() or ''
    if OPENING not in text:
        fail('%s lost the page 1 text; extracted %r' % (preset, text[:60]))
    return size


def run(base: str) -> None:
    if not FIXTURE.exists():
        fail('missing fixture %s; run checks/make-compress-text-heavy-fixture.py' % FIXTURE)
    source_size = FIXTURE.stat().st_size
    screenshots = pathlib.Path(os.environ.get('SCREENSHOT_DIR', ROOT / 'checks' / 'screenshots'))
    screenshots.mkdir(parents=True, exist_ok=True)
    downloads = ROOT / 'checks' / '.compress-presets'
    downloads.mkdir(parents=True, exist_ok=True)
    results = []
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
            for width, label in VIEWPORTS:
                for value, name in PRESETS:
                    page = browser.new_page(viewport={'width': width, 'height': 900 if width > 800 else 844})
                    page.goto(base + '/tools/compress-pdf', wait_until='domcontentloaded', timeout=TIMEOUT)
                    page.wait_for_timeout(2500)
                    page.set_input_files('input[type=file]', str(FIXTURE))
                    page.wait_for_timeout(1500)
                    if width > 800:
                        page.check('input[name="compression-level"][value="%s"]' % value, timeout=TIMEOUT)
                    else:
                        page.select_option('select[aria-label="Compression level"]', value, timeout=TIMEOUT)
                    page.wait_for_timeout(1200)
                    page.get_by_role('button', name='Compress PDF').click(timeout=TIMEOUT)
                    download = page.get_by_role('button', name='Download compressed PDF')
                    download.wait_for(timeout=TIMEOUT)
                    if page.get_by_role('button', name='Download original PDF').count():
                        # The original is offered beside a compressed result only when
                        # compression could not improve the file.
                        pass
                    with page.expect_download(timeout=TIMEOUT) as info:
                        download.click()
                    target = downloads / ('%s-%s.pdf' % (value, label))
                    info.value.save_as(str(target))
                    page.screenshot(path=str(screenshots / ('compress-%s-%s.png' % (value, label))), full_page=False)
                    size = check_output(target, source_size, value)
                    results.append('%s %s: %d -> %d bytes (%.0f%% smaller)' % (
                        label, name, source_size, size, 100 * (1 - size / source_size)))
                    page.close()
        finally:
            browser.close()
    for line in results:
        print(line)
    print('PASS: all six preset runs kept 23 pages and the page 1 text, never grew the file, and the lossless preset shrank it.')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('usage: verify-compress-presets-browser.py <site-url>')
        sys.exit(2)
    run(sys.argv[1].rstrip('/'))
