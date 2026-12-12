"""Browser validation of the calculator disclosure, editor chrome and PDF completion states."""
from pathlib import Path
import os, sys, fitz
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
capture=os.environ.get('SCREENSHOT_DIR')
def shot(name):
    if capture:
        page.screenshot(path=Path(capture)/f'{name}-{width}.png')
def go(route):
    assert page.goto(origin+route, wait_until='networkidle',timeout=60000).status==200
def visible_width():
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),page.url
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width in [390,1280,320]:
        page=browser.new_page(viewport={'width':width,'height':860},is_mobile=width<800,has_touch=True,
                              color_scheme='dark' if width==390 else 'light',
                              reduced_motion='reduce' if width==320 else 'no-preference',accept_downloads=True)
        page.set_default_timeout(16000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        go('/planning/weighted-grade')
        expect(page.locator('.plan-links a')).to_have_count(4)
        links=page.locator('.plan-list a')
        assert links.count()>10 and not links.first.is_visible()
        page.locator('.planning-related summary').first.press('Enter')
        page.get_by_role('searchbox',name='Search more study tools').fill('complex number arithmetic')
        expect(links).to_have_count(1)
        visible_width()
        print('PASS calculator disclosure and filter',width,flush=True)
        go('/lab/image-resizer')
        page.get_by_role('button',name='Choose image tool').click()
        expect(page.locator('.iw-tool-dialog')).to_be_visible()
        page.keyboard.press('Escape')
        expect(page.locator('.studio-wordmark')).to_be_visible()
        assert page.locator('.iw-header').bounding_box()['y']>=page.locator('.studio-header').bounding_box()['height']-1
        visible_width()
        if width<760:
            page.locator('.iw-settings-launch').click()
            expect(page.locator('.iw-dialog')).to_be_visible()
            page.keyboard.press('Escape')
        print('PASS image tool picker and header',width,flush=True)
        go('/tools/create-fillable-pdf')
        page.get_by_role('button',name='Add text field',exact=True).click()
        page.get_by_role('button',name='Create fillable PDF',exact=True).click()
        stamp=page.get_by_role('button',name='Replay completion animation')
        expect(stamp).to_be_visible()
        stamp.click()
        assert stamp.evaluate("e=>getComputedStyle(e.querySelector('.stamp-tick')).animationName")==('none' if width==320 else 'stamp-sign')
        stamp.evaluate('e=>Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished))')
        assert stamp.evaluate("e=>!e.getAnimations({subtree:true}).some(a=>a.playState==='running')")
        visible_width()
        shot('result')
        with page.expect_download() as dl:
            page.locator('.merge-result-download').click()
        with fitz.open(str(dl.value.path()),filetype='pdf') as doc:
            assert len(doc)==1 and 'Text field' in doc[0].get_text()
        print('PASS export, replay and motion preference',width,flush=True)
        go('/business/invoice')
        page.get_by_role('button',name='Try sample').click()
        page.get_by_label('Manual tax rate (%)').fill('18')
        page.get_by_label('Discount (%)').fill('10')
        page.get_by_label('Amount paid').fill('100')
        expect(page.locator('.invoice-paper dl')).to_contain_text('INR 298.25')
        page.locator('input[type=file]').first.set_input_files('public/brand/pdf-studio-logo-v2.png')
        expect(page.get_by_role('button',name='Change logo')).to_be_enabled()
        page.get_by_role('button',name='Pine',exact=True).click()
        page.get_by_role('button',name='Duplicate item 2').click()
        page.get_by_role('button',name='Remove item 3').click()
        page.locator('.inv-tools').get_by_role('button',name='Undo').click()
        expect(page.get_by_label('Item 3 description')).to_be_visible()
        page.get_by_role('button',name='Remove item 3').click()
        page.get_by_label('Reference',exact=True).fill('DEMO-001A')
        expect(page.locator('.inv-tools').get_by_role('button',name='Undo')).to_have_count(0)
        visible_width()
        shot('customized')
        if width==1280:
            page.get_by_label('Item 1 description').fill('Long item for page flow testing '*4)
            for i in range(18):
                page.get_by_role('button',name='Duplicate item 1',exact=True).click()
            expect(page.get_by_role('button',name='Add item')).to_be_disabled()
            page.get_by_label('Notes & payment details').fill('Terms and conditions. '*24+'End of notes.')
        with page.expect_download(timeout=35000) as dl:
            page.get_by_role('button',name='Download PDF',exact=True).click()
        with fitz.open(str(dl.value.path()),filetype='pdf') as doc:
            all_text=' '.join(p.get_text() for p in doc)
            assert doc[0].get_images() and 'INVOICE' in all_text and 'North Wind Studio' in all_text
            if width==1280:
                assert len(doc)>1 and 'End of notes.' in all_text
                assert all_text.count('Long item')==76
                assert 'Balance due: INR 5,077.25' in all_text,all_text[-610:]
            else:
                assert 'Balance due: INR 298.25' in all_text
            for p in doc:
                assert all(0<=x0<x1<=596 and 0<y0<y1<=842 for x0,y0,x1,y1,*_ in p.get_text('words'))
                if capture:
                    p.get_pixmap().save(str(Path(capture)/f'invoice-{width}-{p.number}.png'))
        assert not errors,errors
        print('PASS invoice PDF, discount, tax, paid and branding',width,flush=True)
        page.close()
    browser.close()
