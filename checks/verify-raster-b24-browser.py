"""Open the six worked guides and check their real private PNG exports."""
import io
import os
import re
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
sample_dir = Path(__file__).resolve().parents[1] / 'public/samples/png-raster-b24'

def gray(n, a=255):
    return (n, n, n, a)

C, W, R, B, G, Y = (0,0,0,0), gray(255), (255,0,0,255), (0,0,255,255), (0,255,0,255), (255,255,0,255)
def circle(primary):
    pixels=[]
    for y in range(6):
        for x in range(6):
            inside=sum((8*x+2*sx+1-24)**2+(8*y+2*sy+1-24)**2 <= 24**2
                       for sx in range(4) for sy in range(4))
            alpha=(255*inside+8)//16
            pixels.append((*primary[:3],alpha) if alpha else C)
    return pixels

cases = [
  ('png-pencil-sketch','draw-a-dark-book-spine-on-white-paper',['dark-book-spine'],'Draw pencil sketch',
   {'Graphite strength (%)':150,'Paper shading (%)':0}, (5,2), [W,W,gray(75),W,W]*2),
  ('png-pencil-sketch','shade-a-pencil-study-without-filling-transparent-space',['transparent-ink-study'],'Draw pencil sketch',
   {'Graphite strength (%)':100,'Paper shading (%)':25}, (3,2),[C,gray(163,128),gray(236)]*2),
  ('png-circle-avatar','frame-a-round-avatar-at-the-right-edge-of-a-wide-photo',['wide-team-avatar'],'Make circle avatar',
   {'Diameter (px, 0 for auto)':6,'Horizontal framing (%)':100,'Vertical framing (%)':50},(6,6),circle(B)),
  ('png-circle-avatar','use-a-round-cutout-from-the-bottom-of-a-tall-product-shot',['tall-product-avatar'],'Make circle avatar',
   {'Diameter (px, 0 for auto)':6,'Horizontal framing (%)':50,'Vertical framing (%)':100},(6,6),circle(G)),
  ('stitch-two-pngs','join-before-and-after-panels-without-rescaling',['before-panel','after-panel'],'Stitch images',
   {'Direction':'Side by side','Cross-axis alignment':'Start','Transparent gap (px)':0},(5,3),
   [R,Y,R,B,B]*2+[C,C,C,B,B]),
  ('stitch-two-pngs','stack-a-status-header-over-a-centered-card',['status-header','status-card'],'Stitch images',
   {'Direction':'Top to bottom','Cross-axis alignment':'Center','Transparent gap (px)':1},(4,4),
   [R,Y,Y,R,C,C,C,C,C,B,G,C,C,G,B,C]),
]

def select_input(page, data, index=0):
    page.locator('input[type=file]').nth(index).set_input_files({
        'name':f'private-b24-raster-{index}.png','mimeType':'image/png','buffer':data,
    })

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in [1366,360]:
        ctx=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=ctx.new_page()
        egress=[]
        page.on('request',lambda r: egress.append(r.url) if 'private-b24-raster' in r.url or r.method not in ('GET','HEAD','OPTIONS') else None)
        for slug, guide, samples, action, settings, expected_size, expected in cases:
            gp, tp = '/utilities/guides/'+guide, '/utilities/'+slug
            assert page.goto(origin+gp).status==200
            inputs=[]
            for name in samples:
                with page.expect_download() as handle:
                    page.locator(f'article a[download][href$="/{name}.png"]').click()
                raw=handle.value.path().read_bytes()
                assert raw==(sample_dir/(name+'.png')).read_bytes()
                inputs.append(raw)
            page.locator('article a[href="'+tp+'"]').first.click()
            page.wait_for_url(origin+tp)
            expect(page.locator('main a[href="'+gp+'"]').first).to_be_visible()
            run=page.get_by_role('button',name=action,exact=True)
            expect(run).to_be_disabled()
            # Wait for the app's delegated click handler to hydrate and populate a sample,
            # then clear it to exercise the actual guide input files and button flow.
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(run).to_be_disabled()
            for index, raw in enumerate(inputs):
                select_input(page,raw,index)
            for label, value in settings.items():
                if isinstance(value,str):
                    page.locator('label').filter(has_text=label).locator('select').select_option(value)
                else:
                    page.get_by_label(label,exact=True).fill(str(value))
            run.click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            download=page.get_by_role('button',name='Download PNG',exact=True)
            with page.expect_download() as event:
                download.click()
            assert event.value.suggested_filename=='pdf-studio-'+slug+'.png'
            img=Image.open(io.BytesIO(event.value.path().read_bytes()))
            assert img.size==expected_size and img.format=='PNG'
            actual=list(img.convert('RGBA').getdata())
            if slug=='png-pencil-sketch' and len(expected)==6:
                assert all(a[3]==e[3] and max(abs(x-y) for x,y in zip(a[:3],e[:3]))<=1 for a,e in zip(actual,expected)), (actual,expected)
            else:
                assert actual==expected,(actual,expected)
            select_input(page,b'not a PNG')
            expect(page.get_by_role('textbox',name='Result')).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_contain_text('PNG signature')
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(download).to_be_enabled()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not egress,egress
        print(f'PASS raster batch 24 {width}px: six guide files, exact exports, invalid/stale and recovery, no observed egress')
        ctx.close()
    browser.close()
