"""Run against the integrated Worker: python checks/verify-raster-b40-browser.py ORIGIN."""
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright
import os
import sys

origin=sys.argv[1].rstrip('/')
marker='private-raster-b40-'
cases=[
 ('png-print-safe-area-proof','mark-a-balanced-safe-frame-on-a-sign-proof','card.png','Make marked proof',
  {'Left inset (px)':'1','Top inset (px)':'1','Right inset (px)':'1','Bottom inset (px)':'1'},(8,6),{(1,1):(255,255,255,255),(2,2):(35,100,170,255),(0,0):(35,100,170,255)}),
 ('png-print-safe-area-proof','reserve-a-wider-binding-side-on-an-artwork-proof','label.png','Make marked proof',
  {'Left inset (px)':'3','Top inset (px)':'2','Right inset (px)':'1','Bottom inset (px)':'0'},(9,7),{(3,2):(0,0,0,255),(2,3):(160,70,35,240),(0,3):(180,220,30,0),(7,6):(0,0,0,255)}),
 ('png-radial-color-fringe','add-a-colored-perimeter-to-a-neutral-graphic','gradient.png','Add color fringe',
  {'Edge separation (px)':'2'},(9,9),{(7,4):(120,40,160,255),(4,4):(80,40,80,255)}),
 ('png-radial-color-fringe','keep-transparent-glass-edges-while-adding-a-fringe','glass.png','Add color fringe',
  {'Edge separation (px)':'2'},(5,5),{(1,0):(80,0,0,130),(0,0):(0,0,0,0)}),
 ('png-isometric-tile-projection','turn-a-four-color-square-into-a-map-tile','quadrants.png','Project tile',
  {'Tile width (px, even)':'8','Orientation':'Front right'},(8,4),{(3,0):(240,20,30,255),(5,1):(20,240,30,255),(2,2):(20,30,240,255),(0,0):(0,0,0,0)}),
 ('png-isometric-tile-projection','flip-a-river-bank-for-the-other-map-direction','river.png','Project tile',
  {'Tile width (px, even)':'12','Orientation':'Front left'},(12,6),{(8,2):(25,80,200,150),(3,2):(80,175,70,255),(0,5):(0,0,0,0)}),
]
def uploaded(name,data):
    return {'name':marker+name,'mimeType':'image/png','buffer':data}
with sync_playwright() as manager:
    browser=manager.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width in (1366,360):
        def use(node):
            node.tap() if width==360 else node.click()
        c=browser.new_context(viewport={'width':width,'height':845},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        c.route('**/*',lambda route:route.continue_() if route.request.url.startswith((origin+'/','blob:','data:')) else route.abort())
        seen=[]
        c.on('request',lambda r:seen.append((r.url,r.method,r.post_data)))
        p=c.new_page()
        for tool,guide,asset,action,fields,size,probes in cases:
            p.goto(origin+'/utilities/guides/'+guide)
            expect(p.locator('h1')).to_have_count(1)
            path='/samples/raster-b40/'+asset
            expect(p.locator(f'a[href="{path}"]').first).to_be_attached()
            response=p.request.get(origin+path)
            assert response.ok,(asset,response.status)
            use(p.locator(f'a[href="/utilities/{tool}"]').first)
            p.wait_for_url('**/utilities/'+tool)
            p.wait_for_load_state('networkidle')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            run=p.get_by_role('button',name=action,exact=True)
            expect(run).to_be_disabled()
            picker=p.locator('input[type=file]').first
            picker.set_input_files(uploaded('invalid.png',b'not a PNG'))
            use(run)
            expect(p.get_by_role('alert')).to_contain_text('valid PNG signature')
            picker.set_input_files(uploaded(asset,response.body()))
            for label,value in fields.items():
                field=p.get_by_label(label,exact=True)
                field.select_option(value) if label=='Orientation' else field.fill(value)
            if tool=='png-isometric-tile-projection':
                field=p.get_by_label('Tile width (px, even)',exact=True)
                field.fill('7')
                use(run)
                expect(p.get_by_role('alert')).to_contain_text('even tile width')
                field.fill(fields['Tile width (px, even)'])
            use(run)
            download=p.get_by_role('button',name='Download PNG',exact=True)
            expect(download).to_be_enabled(timeout=15000)
            with p.expect_download() as result:
                use(download)
            decoded=Image.open(BytesIO(Path(result.value.path()).read_bytes())).convert('RGBA')
            assert decoded.size==size,guide
            assert {xy:decoded.getpixel(xy) for xy in probes}==probes,guide
            expect(p.locator(f'a[href="/utilities/guides/{guide}"]').first).to_be_attached()
            use(p.get_by_role('button',name='Clear',exact=True))
            expect(run).to_be_disabled()
            expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
            assert not any(marker in url or marker in (body or '') or method not in ['GET','HEAD','OPTIONS'] for url,method,body in seen)
            print(width,guide,'native PNG, recovery, clear, and no input egress passed',flush=True)
        c.close()
    browser.close()
