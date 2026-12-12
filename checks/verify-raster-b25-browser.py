"""Check six actual guided PNG downloads in the integrated Worker preview."""
import io
import os
import re
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
sample_dir = Path(__file__).resolve().parents[1] / 'public/samples/png-raster-b25'
def gray(v):
    return (v,v,v,255)
def gray_list(*values):
    return list(map(gray,values))

cases=[
 ('png-red-cyan-comparison','spot-a-fainter-rule-in-an-invoice-proof',['invoice-reference','invoice-revision'],'Make red/cyan overlay',{},(3,1),[gray(0),(255,64,64,255),gray(128)],'first brighter at 1 pixels'),
 ('png-red-cyan-comparison','find-the-direction-of-a-shifted-letter-edge',['type-left','type-right'],'Make red/cyan overlay',{},(3,1),[(0,255,255,255),(255,0,0,255),gray(64)],'second brighter at 1 pixels'),
 ('png-alpha-difference-map','ignore-a-color-change-in-a-sticker-alpha-proof',['sticker-before','sticker-after'],'Compare transparency',{},(3,1),gray_list(0,128,128),'maximum difference 128 / 255'),
 ('png-alpha-difference-map','check-the-effect-of-softening-a-mask',['mask-strong','mask-soft'],'Compare transparency',{},(3,1),gray_list(127,0,20),'maximum difference 127 / 255'),
 ('png-seam-equalizer','smooth-only-the-side-joins-of-a-wood-strip',['wood-strip'],'Blend tile edges',{'Edge pair':'Left and right','Blend width (px)':2},(6,2),gray_list(100,60,40,80,140,100)*2,'blended 2 px inward'),
 ('png-seam-equalizer','prepare-a-square-print-for-two-directional-repeat',['two-axis-print'],'Blend tile edges',{'Edge pair':'Both axes','Blend width (px)':1},(4,4),gray_list(80,55,70,80,45,30,50,45,65,50,70,65,80,55,70,80),'blended 1 px inward'),
]

def set_files(page, buffers):
    page.locator('input[type=file]').set_input_files([
        {'name':f'private-b25-raster-{i}.png','mimeType':'image/png','buffer':raw}
        for i,raw in enumerate(buffers)
    ])

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [1366,360]:
        ctx=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=ctx.new_page()
        egress=[]
        page.on('request',lambda r:egress.append(r.url) if 'private-b25-raster' in r.url or r.method not in ('GET','HEAD','OPTIONS') else None)
        for slug,guide,samples,action,settings,size,expected,summary in cases:
            gp,tp='/utilities/guides/'+guide,'/utilities/'+slug
            assert page.goto(origin+gp).status==200
            buffers=[]
            for name in samples:
                with page.expect_download() as received:
                    page.locator(f'article a[download][href$="/{name}.png"]').click()
                raw=received.value.path().read_bytes()
                assert raw==(sample_dir/(name+'.png')).read_bytes()
                buffers.append(raw)
            page.locator('article a[href="'+tp+'"]').first.click()
            page.wait_for_url(origin+tp)
            expect(page.locator('main a[href="'+gp+'"]').first).to_be_visible()
            run=page.get_by_role('button',name=action,exact=True)
            sample=page.get_by_role('button',name='Try sample',exact=True)
            preview=page.get_by_alt_text('Preview of the output PNG')
            report=page.get_by_role('textbox',name='Result')
            expect(run).to_be_disabled()
            sample.click()
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(run).to_be_disabled()
            set_files(page,buffers)
            for label,value in settings.items():
                if isinstance(value,str):
                    page.locator('label').filter(has_text=label).locator('select').select_option(value)
                else:
                    page.get_by_label(label,exact=True).fill(str(value))
            run.click()
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            assert summary in report.input_value()
            download=page.get_by_role('button',name='Download PNG',exact=True)
            with page.expect_download() as handle:
                download.click()
            assert handle.value.suggested_filename=='pdf-studio-'+slug+'.png'
            image=Image.open(io.BytesIO(handle.value.path().read_bytes()))
            assert image.size==size and image.format=='PNG'
            assert list(image.convert('RGBA').getdata())==expected
            set_files(page,[b'not a PNG']+buffers[1:])
            expect(report).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_contain_text('PNG signature')
            if slug=='png-seam-equalizer':
                page.get_by_label('Blend width (px)',exact=True).fill('1')
            sample.click()
            expect(download).to_be_enabled()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not egress,egress
        print(f'PASS raster batch 25 {width}px: six guided PNG downloads, stale prevention, invalid recovery, no observed egress')
        ctx.close()
    browser.close()
