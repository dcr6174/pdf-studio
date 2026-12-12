"""Test B30 native PNG/ZIP outputs against a Worker or lightweight component harness."""
import io
import json
import os
import re
import sys
import zipfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright
ORIGIN=sys.argv[1].rstrip('/')
FIX=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b30'
SENTINEL='private-raster-b30-verify-X19Q.png'
R,B,G,K,W,T=(200,0,0,255),(0,50,220,255),(30,200,0,255),(64,64,64,255),(255,255,255,255),(0,0,0,0)
RH,BH=(200,0,0,0),(0,50,220,0)
cases=[
 ('png-clone-patch-repair','replace-a-bad-tile-with-an-intact-copy','repair-tile','Copy patch',{},'Copied 2 × 2',((5,3),[R,B,K,K,K,G,T,K,R,B,K,K,K,G,T])),
 ('png-clone-patch-repair','copy-a-color-run-one-pixel-without-smearing','overlapping-patch','Copy patch',{'Destination x':'1','Destination y':'0','Width':'3','Height':'1'},'Copied 3 × 1',((5,1),[R,R,B,G,T])),
 ('png-split-visible-parts','extract-two-transparent-sprite-icons','sprite-icons','Extract parts',{},'2 part(s)',[
  (0,0,2,2,3,[R,T,R,R]),(3,0,2,2,3,[B,B,T,B])]),
 ('png-split-visible-parts','separate-diagonal-ink-and-drop-faint-specks','ink-specks','Extract parts',{'Minimum alpha':'128'},'3 part(s)',[
  (0,0,1,1,1,[R]),(1,1,1,1,1,[B]),(3,1,1,1,1,[G])]),
 ('png-transparent-color-bleed','extend-red-into-the-clear-texture-gutter','texture-gutter','Pad transparent colors',{},'2 transparent pixels',((5,1),[T,RH,R,RH,T])),
 ('png-transparent-color-bleed','pad-two-palette-colors-with-a-repeatable-tie','dashboard-colors','Pad transparent colors',{'Bleed distance':'2'},'13 transparent pixels',
  ((5,3),[RH,RH,RH,BH,BH,RH,R,RH,B,BH,RH,RH,RH,BH,BH])),
]
def check_png(raw,size,pixels):
    with Image.open(io.BytesIO(raw)) as img:
        assert img.format=='PNG' and img.size==size
        assert list(img.convert('RGBA').getdata())==pixels
def choose(field,raw):
    field.set_input_files({'name':SENTINEL,'mimeType':'image/png','buffer':raw})
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx=br.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://'),lambda r:r.continue_() if r.request.url.startswith(ORIGIN+'/') else r.abort())
        p=ctx.new_page()
        egress=[]
        def observe(req):
            fields=(req.url,req.post_data or '',str(req.all_headers()))
            if any(SENTINEL in field for field in fields) or req.method not in ('GET','HEAD','OPTIONS'):
                egress.append((req.method,req.url))
        p.on('request',observe)
        p.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
        for slug,guide,name,action,options,summary,wanted in cases:
            print(width,slug,guide,flush=True)
            gp,tp='/utilities/guides/'+guide,'/utilities/'+slug
            assert p.goto(ORIGIN+gp).status==200
            with p.expect_download() as d:
                p.locator(f'article a[download][href$="/{name}.png"]').click()
            src=d.value.path().read_bytes()
            assert src==(FIX/(name+'.png')).read_bytes()
            p.locator(f'article a[href="{tp}"]').first.click()
            p.wait_for_url(ORIGIN+tp)
            expect(p.locator(f'main a[href="{gp}"]').first).to_be_visible(timeout=25_000)
            run=p.get_by_role('button',name=action,exact=True)
            result=p.get_by_role('textbox',name='Result')
            save=p.get_by_role('button',name=re.compile(r'^Download (PNG|ZIP|file|report)$'))
            field=p.locator('input[type=file]')
            expect(run).to_be_disabled()
            p.get_by_role('button',name='Try sample',exact=True).click()
            expect(save).to_be_enabled(timeout=12_000)
            p.get_by_role('button',name='Clear',exact=True).click()
            expect(run).to_be_disabled()
            choose(field,src)
            for label,value in options.items():
                p.get_by_label(label,exact=True).fill(value)
            run.click()
            expect(save).to_be_enabled(timeout=10_000)
            assert summary in result.input_value(),result.input_value()
            suffix={'png-clone-patch-repair':'png-clone-patch.png','png-split-visible-parts':'png-visible-parts.zip','png-transparent-color-bleed':'png-transparent-color-bleed.png'}
            with p.expect_download() as d: save.click()
            assert d.value.suggested_filename=='pdf-studio-'+suffix[slug]
            raw=d.value.path().read_bytes()
            if slug=='png-split-visible-parts':
                with zipfile.ZipFile(io.BytesIO(raw)) as z:
                    manifest=json.loads(z.read('part-positions.json'))
                    with Image.open(io.BytesIO(src)) as img: assert img.size==(manifest['sourceWidth'],manifest['sourceHeight'])
                    assert manifest['minAlpha']==int(options.get('Minimum alpha','1'))
                    assert z.testzip() is None
                    assert z.namelist()==[f'part-{j+1:02}.png' for j in range(len(wanted))]+['part-positions.json']
                    for j,(x,y,w,h,n,pixels) in enumerate(wanted):
                        item=manifest['parts'][j]
                        assert item==dict(name=f'part-{j+1:02}.png',x=x,y=y,width=w,height=h,pixels=n)
                        check_png(z.read(item['name']),(w,h),pixels)
            else:
                expect(p.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile('^blob:'))
                check_png(raw,*wanted)
            choose(field,b'not a PNG')
            expect(result).to_have_value('')
            run.click()
            expect(p.get_by_role('alert')).to_contain_text('PNG signature')
            expect(save).to_be_disabled()
            choose(field,src)
            run.click()
            expect(save).to_be_enabled(timeout=12_000)
            assert summary in result.input_value(),result.input_value()
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not egress,egress
        ctx.close()
        print(f'PASS {width}: six B30 raster flows, exact PNG/ZIP and alpha-zero RGB bytes, local inputs')
    br.close()
