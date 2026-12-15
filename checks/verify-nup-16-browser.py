"""Run Pages per sheet with the old default and new 16-up mode."""
import os
import re
import sys

import fitz
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
proxy = os.environ.get('HTTPS_PROXY') if origin.startswith('https://') else None
labels = [f'Inventory-{n:02}' for n in range(1, 18)]
with fitz.open() as source:
    for label in labels:
        source.new_page(width=612, height=792).insert_text((180, 380), label, fontsize=24)
    payload = source.tobytes()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                                args=['--no-sandbox', '--disable-dev-shm-usage'],
                                proxy={'server': proxy} if proxy else None)
    for width in (360, 1366):
        ctx = browser.new_context(viewport={'width': width, 'height': 900}, is_mobile=width == 360,
                                  has_touch=width == 360, accept_downloads=True,
                                  service_workers='block', ignore_https_errors=bool(proxy))

        def guard(route):
            req = route.request
            if req.method in ('GET', 'HEAD') and not req.post_data_buffer and req.url.startswith(origin + '/'):
                route.continue_()
            else:
                route.abort()

        ctx.route('**/*', guard)
        for count in (2, 16):
            page = ctx.new_page()
            reply = page.goto(origin + '/tools/pages-per-sheet', wait_until='domcontentloaded', timeout=45000)
            assert reply.ok
            page.wait_for_selector('html[data-ready]')
            page.locator('input[type=file]:not([webkitdirectory])').first.set_input_files(
                {'name': 'inventory-print.pdf', 'mimeType': 'application/pdf', 'buffer': payload}
            )
            action = page.get_by_role('button', name='Create multi-page sheets', exact=True).filter(visible=True).first
            expect(action).to_be_enabled(timeout=45000)
            settings = page.get_by_role('group', name='Pages per sheet', exact=True).filter(visible=True)
            if width == 360 and not settings.count():
                page.get_by_role('button', name='Settings', exact=True).filter(visible=True).first.click()
            expect(settings.first).to_be_visible(timeout=20000)
            expect(settings.first.get_by_role('button', name='2', exact=True)).to_have_attribute('aria-pressed', 'true')
            if count == 16:
                choice = settings.first.get_by_role('button', name='16', exact=True)
                choice.click()
                expect(choice).to_have_attribute('aria-pressed', 'true')
                page.locator('label.field').filter(has_text=re.compile(r'^Orientation')).locator('select').filter(visible=True).select_option('portrait')
                if width == 360:
                    expect(page.get_by_text('2 output sheets from 17 pages · 15 blank slots on the last sheet.', exact=False).filter(
                        visible=True
                    ).first).to_be_visible()
                else:
                    expect(page.get_by_text('Sheet 1 of 2', exact=True)).to_be_visible()
                    page.get_by_role('button', name='Next preview page', exact=True).click()
                    expect(page.get_by_text('Sheet 2 of 2', exact=True)).to_be_visible()
            dialog = page.get_by_role('dialog', name='Tool settings')
            if dialog.is_visible():
                done = dialog.get_by_role('button', name='Done', exact=True)
                if done.count():
                    done.click()
            action.click()
            download = page.get_by_role('button', name='Download PDF', exact=True).filter(visible=True).first
            expect(download).to_be_visible(timeout=45000)
            with page.expect_download() as result:
                download.click()
            with fitz.open(result.value.path()) as pdf:
                expected = [labels[i:i + count] for i in range(0, len(labels), count)]
                assert [re.findall(r'Inventory-\d{2}', sheet.get_text()) for sheet in pdf] == expected
                assert pdf[0].rect.width > pdf[0].rect.height if count == 2 else pdf[0].rect.height > pdf[0].rect.width
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            page.close()
        ctx.close()
        print(f'PASS {width}px: default landscape and 16-up portrait, correct sheet order, working local downloads', flush=True)
    browser.close()
