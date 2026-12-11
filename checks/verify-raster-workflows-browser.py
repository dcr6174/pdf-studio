"""Exercise all six guide fixtures against the integrated local Worker."""
import io
import json
import os
from pathlib import Path
import re
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
data=Path(__file__).resolve().parents[1] / 'public/samples/raster-workflows'
fixtures=[
 ('apply-png-opacity-mask','place-a-badge-through-a-hard-edge-mask',['colored-badge','badge-mask'],'Apply mask',[255,0,128]),
 ('apply-png-opacity-mask','preserve-and-reduce-an-existing-soft-edge',['soft-sprite','spritemask'],'Apply mask',[64,64]),
 ('mirror-repeat-png','reflect-a-stripe-to-make-its-edges-match',['stripe'],'Make mirror tile',[20,80,200,200,80,20]*2),
 ('mirror-repeat-png','repeat-an-asymmetric-transparent-corner',['corner'],'Make mirror tile',[5,6,9,10]),
 ('png-brightness-histogram','find-dark-and-light-endpoints-in-a-test-strip',['tone-strip'],'Measure brightness',125),
 ('png-brightness-histogram','measure-a-transparent-overlay-on-two-mattes',['overlay-strip'],'Measure brightness',40),
]
def obtain(page,name):
    with page.expect_download() as downloaded:
        page.get_by_role('button',name=name,exact=True).click()
    return downloaded.value.path().read_bytes()

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (1366,360):
        c=b.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        c.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=c.new_page()
        violations=[]
        def observe(req):
            if req.method not in ('GET','HEAD','OPTIONS') or 'private-raster-test' in req.url:
                violations.append(req.url)
        page.on('request',observe)
        for idx,(tool,guide,names,action,expected) in enumerate(fixtures):
            href='/utilities/guides/'+guide
            target='/utilities/'+tool
            assert page.goto(origin+href).status==200
            inputs=[]
            for name in names:
                with page.expect_download() as event:
                    page.locator('article a[download][href$="/'+name+'.png"]').click()
                downloaded=event.value.path().read_bytes()
                assert downloaded==(data/(name+'.png')).read_bytes()
                inputs.append({'name':'private-raster-test.png','mimeType':'image/png','buffer':downloaded})
            page.locator('article a[href="'+target+'"]').first.click()
            page.wait_for_url(origin+target)
            page.wait_for_load_state('networkidle')
            expect(page.locator('main a[href="'+href+'"]').first).to_be_visible()
            for i,item in enumerate(inputs):
                page.locator('input[type=file]').nth(i).set_input_files(item)
            if idx==5:
                page.get_by_label('Matte').select_option('Black')
            page.get_by_role('button',name=action,exact=True).click()
            out=page.get_by_role('textbox',name='Result')
            expect(out).not_to_have_value('')
            if idx>=4:
                report=json.loads(obtain(page,'Download JSON report'))
                assert report['mean']==expected
                bins={i:n for i,n in enumerate(report['histogram']) if n}
                assert bins==({0:1,25:1,220:1,255:1} if idx==4 else {0:1,20:1,100:1})
            else:
                raw=obtain(page,'Download PNG')
                image=Image.open(io.BytesIO(raw)).convert('RGBA')
                values=list(image.getdata())
                if idx<2:
                    assert [x[3] for x in values]==expected
                elif idx==2:
                    assert image.size==(6,2) and [x[0] for x in values]==expected
                else:
                    assert image.size==(4,4) and [i for i,x in enumerate(values) if x[3]==0]==expected
                    assert all(values[k]==(255,0,0,255) for k in [0,3,12,15])
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.locator('input[type=file]').first.set_input_files({'name':'private-raster-test.png','mimeType':'image/png','buffer':b'not PNG'})
            expect(out).to_have_value('')
            page.get_by_role('button',name=action,exact=True).click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample').click()
            expect(out).not_to_have_value('')
        assert not violations,violations
        c.close()
        print(f'PASS: {width}px raster tools, six exact exports, recovery and privacy checks.')
    b.close()
