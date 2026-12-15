"""Check real old and selected-range page order downloads with an internal link and outline."""
import os
import re
import sys

import fitz
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
proxy = os.environ.get('HTTPS_PROXY') if origin.startswith('https://') else None
labels = ['A1', 'A2', 'A3', 'A4', 'A5']
with fitz.open() as source:
    for label in labels:
        source.new_page().insert_text((72, 100), 'Inventory page ' + label, fontsize=18)
    source[0].insert_link({'kind': fitz.LINK_GOTO, 'from': fitz.Rect(69, 79, 230, 106), 'page': 4})
    source.set_toc([[1, 'Last source page', 5]])
    payload = source.tobytes()

cases = [
    ('reverse-pages', 'Reverse pages', 'Pages to reverse', labels[::-1], ['A5', 'A2', 'A3', 'A4', 'A1']),
    ('duplicate-pages', 'Duplicate pages', 'Pages to duplicate', [n for n in labels for _ in range(2)], ['A1', 'A1', 'A2', 'A3', 'A4', 'A5', 'A5']),
]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox', '--disable-dev-shm-usage'], proxy={'server': proxy} if proxy else None)
    for width in (360, 1366):
        ctx = browser.new_context(viewport={'width': width, 'height': 900}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True, service_workers='block', ignore_https_errors=bool(proxy))

        def guard(route):
            req = route.request
            if req.method in ('GET', 'HEAD') and not req.post_data_buffer and req.url.startswith(origin + '/'):
                route.continue_()
            else:
                route.abort()

        ctx.route('**/*', guard)
        for slug, button, label, all_expected, selection_expected in cases:
            for selected, expected in [(False, all_expected), (True, selection_expected)]:
                page = ctx.new_page()
                assert page.goto(origin + '/tools/' + slug).ok
                page.wait_for_selector('html[data-ready]')
                page.locator('input[type="file"]:not([webkitdirectory])').first.set_input_files({'name': 'inventory-order.pdf', 'mimeType': 'application/pdf', 'buffer': payload})
                action = page.get_by_role('button', name=re.compile('^' + button + '$', re.I)).filter(visible=True).first
                expect(action).to_be_visible(timeout=30000)
                def set_selection(value):
                    field = page.get_by_role('textbox', name=re.compile('^' + label, re.I)).filter(visible=True)
                    if not field.count():
                        trigger = page.get_by_role('button', name='Settings', exact=True).filter(visible=True)
                        expect(trigger.first).to_be_visible()
                        trigger.first.click()
                    expect(field.first).to_be_visible()
                    field.first.fill(value)
                    dialog = page.get_by_role('dialog', name='Tool settings')
                    if dialog.is_visible():
                        done = dialog.get_by_role('button', name='Done', exact=True)
                        if done.count():
                            done.click()
                if selected:
                    set_selection('99')
                    action.click()
                    expect(page.get_by_text('Page ranges must be between 1 and 5.', exact=True).first).to_be_visible()
                    expect(page.get_by_role('button', name='Download PDF', exact=True).filter(visible=True)).to_have_count(0)
                    set_selection('5, 1, 5')
                action.click()
                download = page.get_by_role('button', name='Download PDF', exact=True).filter(visible=True).first
                expect(download).to_be_visible(timeout=30000)
                with page.expect_download() as result:
                    download.click()
                with fitz.open(result.value.path()) as pdf:
                    assert [sheet.get_text().strip().rsplit(' ', 1)[-1] for sheet in pdf] == expected
                    target = expected.index('A5')
                    assert pdf.get_toc() == [[1, 'Last source page', target + 1]]
                    assert pdf[expected.index('A1')].get_links()[0]['page'] == target
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
                page.close()
        ctx.close()
        print(f'PASS {width}px: defaults preserved, selective export, invalid range retry, outline and link follow source pages', flush=True)
