from io import BytesIO
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import xml.etree.ElementTree as XML
import zipfile

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'public/samples/raster-b35'
ORIGIN = sys.argv[1].rstrip('/')
APNG = 'apng-frames-to-png-zip'
JPEG = 'jpeg-extract-exif-thumbnail'
ORA = 'png-layer-stack-to-openraster'
LABELS = {
    APNG: ('Extract frames', 'Download frame ZIP'),
    JPEG: ('Extract thumbnail', 'Download JPEG thumbnail'),
    ORA: ('Build OpenRaster file', 'Download OpenRaster file'),
}
R,G,B,T = (255,0,0,255),(0,255,0,255),(0,0,255,255),(0,0,0,0)
cases = [
    ('extract-timed-product-indicator-frames-from-apng', APNG, 'indicator.apng', (2, [100,250], [[R,R],[R,B]])),
    ('skip-the-static-cover-when-extracting-a-transparent-apng-sticker', APNG, 'sticker.apng', (0, [40,80], [[G,T],[T,B]])),
    ('recover-a-small-camera-review-thumbnail-from-a-jpeg', JPEG, 'camera-preview.jpg', (3,2)),
    ('recover-a-wide-contact-strip-jpeg-preview-without-recompressing', JPEG, 'contact-strip-preview.jpg', (4,1)),
    ('package-a-transparency-proof-as-an-editable-openraster-stack', ORA, 'layer-proof.zip', ('Label & proof','0,0',(2,1),(2,1),[R,B])),
    ('position-a-small-badge-without-flattening-it-into-the-base', ORA, 'layer-badge.zip', ('Badge Ω','1,0',(1,1),(3,1),[G,B,G])),
]
mark = 'private-raster-b35-fixture-6036'

def pixels(data):
    with Image.open(BytesIO(data)) as image:
        assert image.format == 'PNG'
        return image.size, list(image.convert('RGBA').getdata())

def check(asset, slug, expected, native):
    if slug == JPEG:
        host = (ASSETS / asset).read_bytes()
        original_thumb = host[68:4+int.from_bytes(host[4:6],'big')]
        assert native == original_thumb
        with Image.open(BytesIO(native)) as image:
            assert image.format == 'JPEG' and image.size == expected
            assert image.getpixel((0,0))[0] > 240
        return
    with zipfile.ZipFile(BytesIO(native)) as bundle:
        assert bundle.testzip() is None
        if slug == APNG:
            assert bundle.namelist() == ['frame-01.png','frame-02.png','timing.json']
            plays, durations, frames = expected
            timing = json.loads(bundle.read('timing.json'))
            assert timing['plays'] == plays and timing['width'] == 2 and timing['height'] == 1
            assert [f['delayMilliseconds'] for f in timing['frames']] == durations
            for i,frame in enumerate(frames,1):
                assert pixels(bundle.read(f'frame-0{i}.png')) == ((2,1),frame)
            return
        name, offset, top_dims, base_dims, merged = expected
        first = bundle.infolist()[0]
        assert first.filename == 'mimetype' and first.compress_type == zipfile.ZIP_STORED
        assert first.header_offset == 0 and first.extra == b''
        assert bundle.read('mimetype') == b'image/openraster'
        root = XML.fromstring(bundle.read('stack.xml'))
        assert (root.tag, int(root.get('w')), int(root.get('h'))) == ('image', *base_dims)
        layers = root.find('stack').findall('layer')
        assert len(layers) == 2 and layers[0].get('name') == name
        assert layers[0].get('x')+','+layers[0].get('y') == offset
        assert layers[0].get('src') != layers[1].get('src')
        assert pixels(bundle.read(layers[0].get('src')))[0] == top_dims
        assert pixels(bundle.read(layers[1].get('src')))[0] == base_dims
        assert pixels(bundle.read('mergedimage.png')) == (base_dims, merged)
        assert pixels(bundle.read('Thumbnails/thumbnail.png')) == (base_dims, merged)

with sync_playwright() as p, tempfile.TemporaryDirectory() as d:
    tmp = Path(d)
    browser = p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx = browser.new_context(viewport={'width':width,'height':850},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        requests = []
        def intercept(route):
            request=route.request
            requests.append((request.method,request.url,request.headers,request.post_data))
            if request.url.startswith(ORIGIN+'/'):
                route.continue_()
            else:
                route.abort()
        ctx.route(re.compile('^https?://'),intercept)
        page=ctx.new_page()
        for guide,slug,asset,expected in cases:
            assert page.goto(ORIGIN+'/utilities/guides/'+guide).ok
            page.wait_for_load_state('networkidle')
            expect(page.locator(f'main a[href="/samples/raster-b35/{asset}"]').first).to_be_visible()
            page.locator(f'main a[href="/utilities/{slug}"]').first.click()
            page.wait_for_url(ORIGIN+'/utilities/'+slug)
            page.wait_for_load_state('networkidle')
            picker = page.locator('form input[type=file]').first
            run = page.get_by_role('button',name=LABELS[slug][0],exact=True)
            expect(run).to_be_disabled()
            if slug == ORA:
                copied = tmp/asset
                with zipfile.ZipFile(ASSETS/asset) as z:
                    copied.mkdir(exist_ok=True)
                    names = z.namelist()
                    for name in names:
                        (copied/name).write_bytes(z.read(name))
                picker.set_input_files([copied/name for name in reversed(names)])
                page.get_by_role('button',name='Move layer 2 earlier',exact=True).click()
                page.get_by_label('Overlay offsets',exact=True).fill('1024,0')
                page.get_by_label('Top layer name',exact=True).fill(mark)
            else:
                bad=tmp/(mark+Path(asset).suffix)
                bad.write_text(mark)
                picker.set_input_files(bad)
            run.click()
            expect(page.get_by_role('alert')).to_be_visible()
            expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
            if slug == ORA:
                name,offset,*_ = expected
                page.get_by_label('Overlay offsets',exact=True).fill(offset)
                page.get_by_label('Top layer name',exact=True).fill(name)
            else:
                picker.set_input_files(ASSETS/asset)
            run.focus()
            run.press('Enter')
            download = page.get_by_role('button',name=LABELS[slug][1],exact=True)
            expect(download).to_be_enabled(timeout=15000)
            with page.expect_download() as result:
                download.click()
            assert result.value.suggested_filename.startswith('pdf-studio-')
            check(asset,slug,expected,Path(result.value.path()).read_bytes())
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(run).to_be_disabled()
            expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
            print(f'PASS {width} {guide}',flush=True)
        assert not any(mark in str(r) for r in requests),requests
        ctx.close()
    browser.close()
