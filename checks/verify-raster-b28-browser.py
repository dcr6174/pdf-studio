"""Exercise all six raster B28 guide routes, file repairs and actual downloads."""
import io
import os
import re
import sys
from pathlib import Path
from xml.etree import ElementTree
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
fixtures=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b28'
def gray(n,a=255): return (n,n,n,a)
clear=gray(0,0)
widget=[
 (255,0,0,255),gray(32),gray(32),gray(32),(0,255,0,255),
 gray(48),clear,clear,clear,gray(80),
 gray(48),clear,clear,clear,gray(80),
 (0,0,255,255),gray(96),gray(96),gray(96),gray(224)
]
caption=[gray(v) for v in [10,20,30,50,60,70,80,100,60,70,80,100,110,120,130,150]]
cases=[
 ('png-nine-slice-resize','widen-a-panel-without-stretching-its-corners',['widget-panel'],'Resize with fixed corners',{},(5,4),widget,'corner pixels stay at original size'),
 ('png-nine-slice-resize','shrink-a-caption-panel-with-an-asymmetric-border',['asymmetric-caption'],'Resize with fixed corners',{'Output width':'4','Left border':'2'},(4,4),caption,'5 × 3 → 4 × 4'),
 ('png-alpha-silhouette','turn-a-notched-badge-into-a-solid-svg-silhouette',['notched-badge'],'Export silhouette',{},(3,3),'M0 0h3v1h-3zM0 1h1v1h-1zM2 1h1v1h-1zM0 2h3v1h-3z','8 filled pixels · 4 horizontal runs'),
 ('png-alpha-silhouette','keep-strong-opacity-in-a-soft-edge-stamp',['soft-edge-stamp'],'Export silhouette',{'Minimum alpha':'64'},(4,1),'M2 0h2v1h-2z','2 filled pixels · 1 horizontal run'),
 ('png-rgb-mask-pack','pack-detail-wear-and-material-masks-into-rgb',['detail','wear','material'],'Pack RGB masks',{},(2,1),[(255,0,64,255),(100,128,200,255)],'2 × 1 pixels'),
 ('png-rgb-mask-pack','combine-surface-masks-with-explicit-channel-order',['occlusion','roughness','metalness'],'Pack RGB masks',{},(2,2),[(255,10,0,255),(128,20,0,255),(64,30,255,255),(0,40,255,255)],'2 × 2 pixels'),
]
def choose(field,data):
    field.set_input_files({'name':'private-b28-raster-fixture.png','mimeType':'image/png','buffer':data})

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://'),lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
        page=ctx.new_page()
        egress=[]
        page.on('request',lambda r:egress.append(r.url) if 'private-b28-raster-' in r.url or r.method not in ('GET','HEAD','OPTIONS') else None)
        for tool,guide,names,action,settings,size,expected,summary in cases:
            gp,tp='/utilities/guides/'+guide,'/utilities/'+tool
            assert page.goto(origin+gp).status==200
            fixture_inputs=[]
            for name in names:
                with page.expect_download() as d:
                    page.locator(f'article a[download][href$="/{name}.png"]').click()
                raw=d.value.path().read_bytes()
                assert raw==(fixtures/(name+'.png')).read_bytes()
                fixture_inputs.append(raw)
            page.locator(f'article a[href="{tp}"]').first.click()
            page.wait_for_url(origin+tp)
            expect(page.locator(f'main a[href="{gp}"]').first).to_be_visible()
            run=page.get_by_role('button',name=action,exact=True)
            result=page.get_by_role('textbox',name='Result')
            svg=tool=='png-alpha-silhouette'
            pack=tool=='png-rgb-mask-pack'
            download=page.get_by_role('button',name='Download '+('SVG' if svg else 'PNG'),exact=True)
            sample=page.get_by_role('button',name='Try sample',exact=True)
            expect(run).to_be_disabled()
            sample.click()
            expect(download).to_be_enabled()
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(run).to_be_disabled()
            fields=[page.get_by_label(c+' mask',exact=True) for c in ['Red','Green','Blue']] if pack else [page.locator('input[type=file]')]
            for i,(field,data) in enumerate(zip(fields,fixture_inputs)):
                choose(field,data)
                if i+1<len(fields): expect(run).to_be_disabled()
            for label,value in settings.items():
                page.get_by_label(label,exact=True).fill(value)
            run.click()
            expect(download).to_be_enabled()
            assert summary in result.input_value(),result.input_value()
            preview=page.get_by_alt_text('Preview of the SVG silhouette' if svg else 'Preview of the output PNG')
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            page.wait_for_function('(alt)=>[...document.images].find(i=>i.alt===alt)?.naturalWidth>0',arg=preview.get_attribute('alt'))
            with page.expect_download() as d:
                download.click()
            assert d.value.suggested_filename=='pdf-studio-'+tool+('.svg' if svg else '.png')
            data=d.value.path().read_bytes()
            if svg:
                root=ElementTree.fromstring(data)
                assert root.tag=='{http://www.w3.org/2000/svg}svg'
                w,h=size
                assert root.attrib=={'width':str(w),'height':str(h),'viewBox':f'0 0 {w} {h}'}
                assert len(root)==1 and root[0].tag=='{http://www.w3.org/2000/svg}path'
                assert root[0].attrib=={'fill':'#000000','d':expected} and not len(root[0])
            else:
                image=Image.open(io.BytesIO(data))
                assert image.format=='PNG' and image.size==size
                assert list(image.convert('RGBA').getdata())==expected,(tool,guide)
            if pack:
                choose(fields[-1],(fixtures/'widget-panel.png').read_bytes())
                expect(result).to_have_value('')
                run.click()
                expect(page.get_by_role('alert')).to_contain_text('same width and height')
                choose(fields[-1],fixture_inputs[-1])
            else:
                choose(fields[0],b'not a PNG')
                expect(result).to_have_value('')
                run.click()
                expect(page.get_by_role('alert')).to_contain_text('PNG signature')
                choose(fields[0],fixture_inputs[0])
            run.click()
            expect(download).to_be_enabled()
            assert summary in result.input_value()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not egress,egress
        ctx.close()
        print(f'PASS raster B28 {width}px: six guided exports, pixel/SVG oracles, rejected input, recovery, no observed private egress')
    browser.close()
