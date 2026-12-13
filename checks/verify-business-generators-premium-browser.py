"""Check the shared premium layout and reopen every sample download."""
import os,sys
from pathlib import Path
import fitz
from playwright.sync_api import expect,sync_playwright

base=sys.argv[1].rstrip('/')
jobs=(
 ('receipt',('PAYMENT RECEIVED','375.00','Bank transfer')),
 ('quote',('QUOTE','Valid until: 2026-05-01')),
 ('purchase-order',('PURCHASE ORDER','ITEMS')),
 ('packing-slip',('PACKING SLIP','CONTENTS','Quantity: 2')),
)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width,theme in ((320,'dark'),(360,'light'),(1366,'light')):
        context=browser.new_context(viewport={'width':width,'height':870},is_mobile=width<600,has_touch=width<600,
                                    color_scheme=theme,accept_downloads=True,service_workers='block')
        forbidden=[];errors=[]
        def guard(r):
            req=r.request
            if req.method!='GET' or req.post_data_buffer: forbidden.append(req.url)
            r.continue_() if req.method=='GET' and req.url.startswith(base+'/') else r.abort()
        context.route('**/*',guard)
        page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        for slug,markers in jobs:
            url=base+'/business/'+slug
            assert page.goto(url,wait_until='domcontentloaded',timeout=60000).status==200
            main=page.locator('main.biz-shell')
            expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://pdf-studio.in/business/'+slug)
            page.wait_for_function("() => [...document.querySelectorAll('main button')].some(x=>x.textContent.includes('Try sample')&&Object.keys(x).some(k=>k.startsWith('__reactProps$')))",timeout=30000)
            load=main.get_by_role('button',name='Try sample',exact=True)
            expect(load).to_be_enabled(timeout=30000)
            load.click()
            preview=main.get_by_role('region',name='PDF content preview',exact=True)
            expect(preview).to_be_visible(timeout=30000)
            for marker in markers: expect(preview).to_contain_text(marker)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),(slug,width)
            if width<600:
                jump=main.get_by_role('button',name='Review & download',exact=True)
                jump.click()
                expect(main.locator('#biz-preview').locator('..').locator('..')).to_be_focused()
            download=main.get_by_role('button',name='Download PDF',exact=True)
            assert download.bounding_box()['height']>=44
            with page.expect_download(timeout=30000) as captured: download.click()
            assert captured.value.suggested_filename=='pdf-studio-'+slug+'.pdf'
            with fitz.open(captured.value.path()) as pdf: text='\n'.join(x.get_text() for x in pdf)
            assert all(marker in text for marker in markers),(slug,text)
            if slug=='packing-slip': assert not ('INR' in text or 'Total:' in text),text
            main.get_by_role('button',name='Clear',exact=True).click()
            expect(preview).to_have_count(0)
            main.get_by_role('button',name='Undo',exact=True).click()
            expect(preview).to_be_visible()
            if os.environ.get('BUSINESS_PREMIUM_PROOF') and slug=='quote':
                preview.screenshot(path=str(Path(os.environ['BUSINESS_PREMIUM_PROOF'])/f'business-quote-{width}.png'))
        assert not errors,errors
        assert not forbidden,forbidden
        context.close()
        print(f'{width}px {theme}: all four shared forms, preview, undo, and reopened PDF exports passed',flush=True)
    browser.close()
