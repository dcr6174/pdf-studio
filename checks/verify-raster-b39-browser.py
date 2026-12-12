"""Run against integrated Worker: python checks/verify-raster-b39-browser.py http://127.0.0.1:8894."""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os
import sys

origin=sys.argv[1].rstrip('/')
marker='private-b39-image-'
cases=[
 ('png-alpha-skeleton','reduce-a-thick-sign-stroke-to-its-centerline','sign-stroke.png','Thin to skeleton',{'Alpha threshold':'128'},(9,7),{(4,2):(255,255,255,255),(4,3):(255,255,255,255),(3,2):(0,0,0,0)},2),
 ('png-alpha-skeleton','trace-an-opaque-frame-without-faint-edge-clutter','faint-frame.png','Thin to skeleton',{'Alpha threshold':'220'},(9,9),{(4,4):(0,0,0,0),(0,4):(0,0,0,0),(8,4):(0,0,0,0),(3,1):(255,255,255,255)},20),
 ('png-radial-twirl','bend-four-pixel-signals-around-a-center','four-signals.png','Apply twirl',{'Center X (px, zero-based)':'3','Center Y (px, zero-based)':'3','Radius (px)':'2','Angle (degrees)':'180'},(7,7),{(3,4):(20,180,30,255),(4,3):(235,20,20,255),(0,0):(20,25,10,255)},None),
 ('png-radial-twirl','curve-a-corner-sticker-without-moving-its-center','corner-spiral.png','Apply twirl',{'Center X (px, zero-based)':'1','Center Y (px, zero-based)':'1','Radius (px)':'2','Angle (degrees)':'-180'},(7,5),{(1,0):(190,15,220,255),(1,1):(252,80,12,105),(5,4):(30,222,120,255)},None),
 ('png-depth-fog-composite','add-aerial-haze-to-distant-ridges-by-depth','ridge-fog-pair.zip','Add depth fog',{'Fog color':'#c8dcf0','Maximum fog (%)':'60','Distant areas are':'White'},(3,1),{(0,0):(40,80,120,255),(1,0):(88,122,156,170),(2,0):(136,164,192,255)},None),
 ('png-depth-fog-composite','shade-a-scene-using-an-inverted-depth-map','charcoal-fog-pair.zip','Add depth fog',{'Fog color':'#28323c','Maximum fog (%)':'50','Distant areas are':'Black'},(4,1),{(0,0):(160,130,100,255),(1,0):(130,110,90,255),(2,0):(100,90,80,128),(3,0):(160,130,100,0)},None),
]
def file_data(name, data):
    return {'name':marker+name,'mimeType':'image/png','buffer':data}

with sync_playwright() as runner:
    browser=runner.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width in [1366,360]:
        def click(node):
            node.tap() if width==360 else node.click()
        context=browser.new_context(viewport={'width':width,'height':845},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        seen=[]
        context.on('request',lambda r:seen.append((r.url,r.method,r.post_data)))
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin+'/','blob:','data:')) else r.abort())
        p=context.new_page()
        for tool,guide,asset,action,fields,dimensions,probes,vis_count in cases:
            p.goto(origin+'/utilities/guides/'+guide)
            expect(p.locator('h1')).to_have_count(1)
            path='/samples/raster-b39/'+asset
            expect(p.locator(f'a[href="{path}"]').first).to_be_attached()
            response=p.request.get(origin+path)
            assert response.ok,(asset,response.status)
            source=response.body()
            click(p.locator(f'a[href="/utilities/{tool}"]').first)
            p.wait_for_url('**/utilities/'+tool)
            p.wait_for_load_state('networkidle')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            run=p.get_by_role('button',name=action,exact=True)
            expect(run).to_be_disabled()
            if asset.endswith('.zip'):
                with ZipFile(BytesIO(source)) as z:
                    scene,depth=z.namelist()
                    scene_file=p.get_by_label('Scene PNG',exact=True)
                    depth_file=p.get_by_label('Depth PNG',exact=True)
                    scene_file.set_input_files(file_data(scene,z.read(scene)))
                    expect(run).to_be_disabled()
                    depth_file.set_input_files(file_data(scene,z.read(scene)))
                    click(run)
                    expect(p.get_by_role('alert')).to_contain_text('must be opaque')
                    depth_file.set_input_files(file_data(depth,z.read(depth)))
            else:
                picker=p.locator('input[type=file]').first
                if tool=='png-alpha-skeleton':
                    picker.set_input_files(file_data('invalid.png',b'not a PNG'))
                    click(run)
                    expect(p.get_by_role('alert')).to_contain_text('valid PNG signature')
                picker.set_input_files(file_data(asset,source))
            for label,value in fields.items():
                field=p.get_by_label(label,exact=True)
                field.select_option(value) if label=='Distant areas are' else field.fill(value)
            if tool=='png-radial-twirl':
                field=p.get_by_label('Center X (px, zero-based)',exact=True)
                field.fill('760')
                click(run)
                expect(p.get_by_role('alert')).to_contain_text('Center X')
                field.fill(fields['Center X (px, zero-based)'])
            click(run)
            download=p.get_by_role('button',name='Download PNG',exact=True)
            expect(download).to_be_enabled(timeout=15000)
            with p.expect_download() as event:
                click(download)
            image=Image.open(BytesIO(Path(event.value.path()).read_bytes())).convert('RGBA')
            assert image.size==dimensions
            assert {xy:image.getpixel(xy) for xy in probes}==probes,guide
            if vis_count is not None:
                assert sum(color[3]!=0 for color in image.getdata())==vis_count
            expect(p.locator(f'a[href="/utilities/guides/{guide}"]').first).to_be_attached()
            click(p.get_by_role('button',name='Clear',exact=True))
            expect(run).to_be_disabled()
            expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
            assert not any(marker in url or marker in (post or '') or method not in ['GET','HEAD','OPTIONS'] for url,method,post in seen)
            print(width,guide,'PNG, recovery, clear and no input egress passed',flush=True)
        context.close()
    browser.close()
