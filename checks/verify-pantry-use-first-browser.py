import json
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = sys.argv[1].rstrip('/')
route = '/utilities/pantry-use-first-list'
guides = ('/utilities/guides/see-which-pantry-items-to-use-first',
          '/utilities/guides/keep-an-out-of-stock-pantry-item-for-next-shopping-trip')

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width, theme in ((320,'dark'), (360,'light'), (1366,'light')):
        c = browser.new_context(viewport={'width':width,'height':900}, is_mobile=width<500,
          has_touch=width<500, color_scheme=theme, accept_downloads=True, service_workers='block')
        attempts = []; errors = []
        def guard(r):
            req = r.request
            if req.method!='GET' or req.post_data_buffer: attempts.append(req.url)
            r.continue_() if req.method=='GET' and req.url.startswith(base+'/') else r.abort()
        c.route('**/*',guard)
        page = c.new_page(); page.on('pageerror',lambda e: errors.append(str(e)))
        for i, g in enumerate(guides):
            assert page.goto(base+g,wait_until='domcontentloaded',timeout=60000).status==200
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{g}"]')).to_have_count(1)
            page.locator(f'main a[href="{route}"]').first.click()
            page.wait_for_url(base+route)
            expect(page.locator(f'main a[href="{g}"]').first).to_be_visible()
            expect(page.locator('main h1')).to_have_text('Pantry Use-First List')
            panel=page.locator('.pantry-use-first')
            expect(panel.get_by_role('button',name='Add item',exact=True)).to_be_enabled()
            assert panel.get_by_role('button',name='Add item',exact=True).bounding_box()['height']>=44
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            if not i:
                panel.get_by_role('button',name='Try sample').click()
                panel.get_by_role('button',name='Use first (2)').click()
                expect(panel.locator('.pantry-item strong')).to_have_text(['Yogurt','Lentils'])
                search=panel.get_by_role('searchbox')
                search.fill('Fridge')
                expect(panel.locator('.pantry-item strong')).to_have_text(['Yogurt'])
                search.clear()
                expect(panel.locator('.pantry-item strong')).to_have_text(['Yogurt','Lentils'])
            else:
                panel.get_by_role('button',name='Out of stock (1)').click()
                expect(panel.locator('.pantry-item strong')).to_have_text(['Rice'])
                expect(panel.locator('.pantry-item')).to_contain_text('Bottom shelf')
                expect(panel.locator('.pantry-item')).to_contain_text('0 bag')
                panel.get_by_role('button',name='Edit Rice').click()
                panel.get_by_label('Quantity',exact=True).fill('3')
                panel.get_by_label('Unit (optional)').fill('bags')
                panel.get_by_role('button',name='Save changes').click()
                expect(panel.get_by_role('button',name='Out of stock (0)')).to_be_visible()
                expect(panel.locator('.pantry-item').filter(has_text='Rice')).to_contain_text('3 bags')
                with page.expect_download() as download:
                    panel.get_by_role('button',name='Download backup').click()
                filename=Path(download.value.path())
                payload=json.loads(filename.read_text())
                assert download.value.suggested_filename=='pdf-studio-pantry-backup.json'
                assert next(x for x in payload['items'] if x['name']=='Rice')['quantity']==3
                panel.get_by_role('button',name='Mark Rice out of stock').click()
                expect(panel.locator('.pantry-item').filter(has_text='Rice')).to_contain_text('0 bags')
                page.reload(wait_until='domcontentloaded')
                # Wait for the browser-local store to hydrate; this is not a product delay.
                expect(panel.get_by_role('button',name='Add item',exact=True)).to_be_enabled(timeout=35000)
                expect(panel.locator('.pantry-item').filter(has_text='Rice')).to_contain_text('0 bags')
                picker=panel.locator('input[type=file]')
                picker.set_input_files({'name':'broken.json','mimeType':'application/json','buffer':b'{"invalid":1}'})
                expect(panel.get_by_role('alert')).to_contain_text('not a supported pantry backup')
                expect(panel.locator('.pantry-item').filter(has_text='Rice')).to_contain_text('0 bags')
                picker.set_input_files({'name':'valid.json','mimeType':'application/json','buffer':filename.read_bytes()})
                expect(panel.get_by_role('region',name='Review pantry backup')).to_contain_text('Backup has 3 items')
                expect(panel.locator('.pantry-item').filter(has_text='Rice')).to_contain_text('0 bags')
                panel.get_by_role('button',name='Replace list').click()
                expect(panel.locator('.pantry-item').filter(has_text='Rice')).to_contain_text('3 bags')
                panel.get_by_role('button',name='Remove Rice').click()
                expect(panel.locator('.pantry-item').filter(has_text='Rice')).to_contain_text('3 bags')
                panel.get_by_role('button',name='Keep item').click()
                expect(panel.locator('.pantry-item strong')).to_have_count(3)
                name=panel.get_by_label('Item name',exact=True)
                name.fill('Beans')
                panel.get_by_label('Quantity',exact=True).fill('-1')
                name.press('Enter')
                expect(panel.get_by_role('alert')).to_contain_text('Quantity must be')
                panel.get_by_label('Quantity',exact=True).fill('0.50')
                panel.get_by_label('Location (optional)').fill('Cupboard')
                panel.get_by_label('Use-first date (optional)').fill('2027-02-06')
                name.press('Enter')
                expect(panel.locator('.pantry-item strong').first).to_have_text('Beans')
                expect(panel.locator('.pantry-item').filter(has_text='Beans')).to_contain_text('0.5')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
                if os.environ.get('PANTRY_PROOF'):
                    panel.screenshot(path=str(Path(os.environ['PANTRY_PROOF'])/f'pantry-{width}.png'))
        assert not attempts,attempts
        assert not errors,errors
        c.close(); print(f'PASS {width}px {theme}: both guides, zero stock and restock, storage, confirmed restore, no outgoing writes.',flush=True)
    browser.close()
