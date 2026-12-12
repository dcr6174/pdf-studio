"""Verify all six integrated B42 image example outputs on desktop and touch Chromium."""
from io import BytesIO
import json
import os
from pathlib import Path
import sys
from zipfile import ZipFile

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
marker = 'private-raster-b42-'
cases = [
 ('attachment-set-budget-finder','keep-the-most-unchanged-thumbnails-under-one-budget','tight-budget.zip','Find best set',
  {'Combined maximum bytes':'380'}, (365,15,[1,2,3])),
 ('attachment-set-budget-finder','choose-the-fullest-three-file-attachment-set','closest-budget.zip','Find best set',
  {'Combined maximum bytes':'480'}, (475,5,[2,3,4])),
 ('png-pixel-art-edge-upscale','double-a-stepped-icon-without-blending-its-palette','pixel-stair.png','Double pixel art',{},
  ((6,6),{(2,2):(0,0,0,255),(3,2):(255,255,255,255),(2,3):(255,255,255,255),(3,3):(255,255,255,255)})),
 ('png-pixel-art-edge-upscale','double-a-translucent-sprite-corner-using-existing-colors','alpha-corner.png','Double pixel art',{},
  ((6,6),{(2,2):(25,100,180,200),(0,0):(0,0,0,0),(3,3):(0,0,0,0),(3,2):(255,255,255,255)})),
 ('png-local-contrast-map','locate-the-wider-tonal-boundary-in-a-short-image-strip','three-tones.png','Map local contrast',{},
  ((5,1),{(i,0):(v,v,v,255) for i,v in enumerate([0,100,100,150,150])})),
 ('png-local-contrast-map','ignore-hidden-bright-rgb-in-a-transparent-reference','transparent-proof.png','Map local contrast',
  {'Neighborhood radius (px)':'1'}, ((3,2),{(1,0):(70,70,70,220),(0,0):(0,0,0,0),(0,1):(20,20,20,255)})),
]


def upload(name, data):
    return {'name':marker+name, 'mimeType':'image/jpeg' if name.endswith('.jpg') else 'image/png', 'buffer':data}


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (1366,360):
        def use(button):
            button.tap() if width == 360 else button.click()
        context = browser.new_context(viewport={'width':width,'height':845}, is_mobile=width==360,
                                      has_touch=width==360, accept_downloads=True)
        context.route('**/*', lambda route: route.continue_()
                      if route.request.url.startswith((origin+'/', 'blob:', 'data:')) else route.abort())
        requests=[]
        context.on('request', lambda r: requests.append((r.url,r.method,r.post_data)))
        page=context.new_page()
        for tool,guide,asset,action,fields,expected in cases:
            photo=asset.endswith('.zip')
            path='/samples/raster-b42/'+asset
            page.goto(origin+'/utilities/guides/'+guide)
            expect(page.locator('h1')).to_have_count(1)
            expect(page.locator(f'a[href="{path}"]').first).to_be_attached()
            response=page.request.get(origin+path, max_retries=2)
            assert response.ok,(asset,response.status)
            use(page.locator(f'a[href="/utilities/{tool}"]').first)
            page.wait_for_url('**/utilities/'+tool)
            page.wait_for_load_state('networkidle')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            expect(page.locator(f'a[href="/utilities/guides/{guide}"]').first).to_be_attached()
            run=page.get_by_role('button',name=action,exact=True)
            expect(run).to_be_disabled()
            picker=page.locator('input[type=file]').first
            if photo:
                picker.set_input_files([upload('empty.png',b''),upload('some.png',b'x')])
                use(run)
                expect(page.get_by_role('alert')).to_contain_text('nonempty files')
                with ZipFile(BytesIO(response.body())) as bundle:
                    picker.set_input_files([upload(name,bundle.read(name)) for name in bundle.namelist()])
            else:
                picker.set_input_files(upload('invalid.png',b'not an image'))
                use(run)
                expect(page.get_by_role('alert')).to_contain_text('valid PNG signature')
                picker.set_input_files(upload(asset,response.body()))
            for label,value in fields.items():
                field=page.get_by_label(label,exact=True)
                field.select_option(value) if label=='Allowed format' else field.fill(value)
            use(run)
            download=page.get_by_role('button',name='Download JSON' if photo else 'Download PNG',exact=True)
            expect(download).to_be_enabled(timeout=15000)
            with page.expect_download() as saved:
                use(download)
            payload=Path(saved.value.path()).read_bytes()
            if photo:
                report=json.loads(payload)
                assert (report['chosenBytes'],report['unusedBytes'],[row['fileNumber'] for row in report['entries'] if row['chosen']])==expected
                assert marker.encode() not in payload
            else:
                size,probes=expected
                png=Image.open(BytesIO(payload)).convert('RGBA')
                assert png.size==size and {xy:png.getpixel(xy) for xy in probes}==probes
            use(page.get_by_role('button',name='Clear',exact=True))
            expect(run).to_be_disabled()
            assert not any(marker in url or marker in (body or '') or method not in ('GET','HEAD','OPTIONS')
                           for url,method,body in requests)
            print(width, guide, 'verified local output and recovery', flush=True)
        context.close()
    browser.close()
