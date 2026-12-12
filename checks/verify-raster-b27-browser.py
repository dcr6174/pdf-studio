"""Check six actual PNG exports via canonical guided routes."""
import io
import os
import re
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
fixtures = Path(__file__).resolve().parents[1] / 'public/samples/png-raster-b27'
def gray(value, alpha=255):
    return (value,value,value,alpha)
white,black,clear=gray(255),gray(0),gray(0,0)
red=(255,0,0,255)
card=[white,white,black,black,white,white,
      white,white,white,white,white,white,
      black,white,(0,30,90,255),(255,200,0,255),white,black,
      black,white,gray(45),gray(230),white,black,
      white,white,white,white,white,white,
      white,white,black,black,white,white]
label=[white,white,red,white,red,white,white]*2+[red,red,gray(20),clear,gray(190),red,red]+[white,white,red,white,red,white,white]*2
cases=[
 ('png-adaptive-threshold','recover-two-ink-strokes-across-uneven-light','uneven-paper','Make threshold PNG',{},(6,1),[white,black,white,white,black,white],'2 dark pixels'),
 ('png-adaptive-threshold','ignore-clear-pixels-around-a-translucent-sign','translucent-sign','Make threshold PNG',{'Minimum contrast':'25'},(3,1),[clear,gray(0,153),white],'1 dark pixels'),
 ('png-crop-marks','leave-a-white-gap-around-a-card-cut-proof','cut-card','Add crop marks',{},(6,6),card,'2 px margin per side'),
 ('png-crop-marks','put-colored-mark-extensions-on-a-narrow-label','cut-label','Add crop marks',{'Mark length':'2','Gap before marks':'0','Mark color':'#ff0000'},(7,5),label,'2 px margin per side'),
 ('png-shadow-layer','place-a-crisp-shadow-below-and-right-of-a-mark','offset-dot','Make shadow layer',{},(3,2),[clear]*5+[gray(0,153)],'x 0, y 0'),
 ('png-shadow-layer','put-a-soft-shadow-left-of-translucent-artwork','soft-mark','Make shadow layer',{'Blur radius':'1','Horizontal offset':'-1','Vertical offset':'0','Shadow opacity':'100'},(5,3),([gray(0,10)]*3+[clear]*2)*3,'x 2, y 1'),
]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://'),lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
        page=ctx.new_page()
        egress=[]
        page.on('request',lambda r:egress.append(r.url) if 'private-b27-raster-' in r.url or r.method not in ('GET','HEAD','OPTIONS') else None)
        for tool,guide,fixture,action,settings,size,pixels,summary in cases:
            gp,tp='/utilities/guides/'+guide,'/utilities/'+tool
            assert page.goto(origin+gp).status==200
            with page.expect_download() as d:
                page.locator(f'article a[download][href$="/{fixture}.png"]').click()
            data=d.value.path().read_bytes()
            assert data==(fixtures/(fixture+'.png')).read_bytes()
            page.locator(f'article a[href="{tp}"]').first.click()
            page.wait_for_url(origin+tp)
            expect(page.locator(f'main a[href="{gp}"]').first).to_be_visible()
            run=page.get_by_role('button',name=action,exact=True)
            result=page.get_by_role('textbox',name='Result')
            download=page.get_by_role('button',name='Download PNG',exact=True)
            sample=page.get_by_role('button',name='Try sample',exact=True)
            expect(run).to_be_disabled()
            sample.click()
            expect(download).to_be_enabled()
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(run).to_be_disabled()
            upload=page.locator('input[type=file]')
            def choose(raw):
                upload.set_input_files({'name':'private-b27-raster-fixture.png','mimeType':'image/png','buffer':raw})
            choose(data)
            for name,value in settings.items():
                page.get_by_label(name,exact=True).fill(value)
            run.click()
            expect(download).to_be_enabled()
            assert summary in result.input_value()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            with page.expect_download() as d:
                download.click()
            assert d.value.suggested_filename=='pdf-studio-'+tool+'.png'
            image=Image.open(io.BytesIO(d.value.path().read_bytes()))
            assert image.format=='PNG' and image.size==size
            assert list(image.convert('RGBA').getdata())==pixels,(tool,guide,list(image.convert('RGBA').getdata()))
            choose(b'not a PNG')
            expect(result).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_contain_text('PNG signature')
            sample.click()
            expect(download).to_be_enabled()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not egress,egress
        ctx.close()
        print(f'PASS raster B27 {width}px: six actual outputs, errors and recovery, no observed private egress')
    browser.close()
