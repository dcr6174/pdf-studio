"""Verify all six integrated B41 image example outputs on desktop and touch Chromium."""
from io import BytesIO
import json
import os
from pathlib import Path
import sys
from zipfile import ZipFile

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
marker = 'private-raster-b41-'
cases = [
    ('photo-attachment-batch-check', 'catch-a-landscape-photo-in-a-portrait-batch', 'orientation-batch.zip',
     'Check photos', {'Allowed format':'PNG only','Maximum bytes per image':'1000'},
     [[], ['Stored dimensions differ']]),
    ('photo-attachment-batch-check', 'check-photo-format-and-byte-limits-together', 'format-byte-batch.zip',
     'Check photos', {'Allowed format':'JPEG only','Maximum bytes per image':'600'},
     [[], ['Exceeds maximum bytes'], ['Format differs']]),
    ('png-connected-region-isolator', 'isolate-a-game-piece-from-touching-corners', 'game-pieces.png',
     'Isolate region', {'Alpha threshold':'128'}, ((5,5), {(1,2):(55,89,156,210),(3,3):(0,0,0,0)})),
    ('png-connected-region-isolator', 'exclude-a-faint-bridge-between-badge-pieces', 'badge-stray.png',
     'Isolate region', {'Alpha threshold':'200'}, ((5,5), {(1,1):(140,70,20,240),(2,1):(0,0,0,0),(3,1):(0,0,0,0)})),
    ('png-ring-to-strip', 'lay-out-four-directions-of-a-circular-dial', 'dial.png',
     'Unroll ring', {'Inner radius (px)':'2','Outer radius (px)':'4','Output columns':'8'},
     ((8,3), {(0,0):(120,80,10,255),(2,0):(80,120,10,255),(4,0):(40,80,10,255),(6,0):(80,40,10,255)})),
    ('png-ring-to-strip', 'unwrap-a-seal-with-an-offset-center', 'seal.png',
     'Unroll ring', {'Center X (px, zero-based)':'3','Inner radius (px)':'1','Outer radius (px)':'3','Output columns':'12'},
     ((12,3), {(0,2):(120,80,20,255),(3,2):(60,140,20,255),(6,2):(0,80,20,255),(0,1):(100,80,20,140)})),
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
            path='/samples/raster-b41/'+asset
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
            picker.set_input_files(upload('invalid.png',b'not an image'))
            use(run)
            if photo:
                expect(page.get_by_label('Result',exact=True)).to_have_value(
                    '0 of 1 files match the entered rules. Dimensions are stored values.\n\nFile 1 · Unsupported · 12 bytes · Unsupported or unreadable image structure')
                with ZipFile(BytesIO(response.body())) as bundle:
                    picker.set_input_files([upload(name,bundle.read(name)) for name in bundle.namelist()])
            else:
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
                assert report['matched']==1 and [row['issues'] for row in report['entries']]==expected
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
