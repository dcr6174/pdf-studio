"""Check all six B29 raster guides against a production-like Worker."""
import io
import os
import re
import sys
import zipfile
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import expect,sync_playwright

ORIGIN=sys.argv[1].rstrip('/')
FIX=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b29'
SENTINEL='private-raster-b29-eyJ0PNG'
R,B,G,K,W,T=(255,0,0,255),(0,0,255,255),(0,255,0,255),(0,0,0,255),(255,255,255,255),(0,0,0,0)
def pattern(points):
    return [points.get(i,T) for i in range(20)]
cases=[
 ('png-matte-fringe-correction','recover-a-red-icon-from-a-white-edge-fringe',['paper-fringe'],'Correct matte fringe',{},'1 partly transparent pixels processed',((3,1),[R,(255,0,0,128),T])),
 ('png-matte-fringe-correction','remove-a-black-matte-from-a-blue-translucent-detail',['dark-fringe'],'Correct matte fringe',{'Matte color':'#000000'},'1 partly transparent pixels processed',((3,1),[(0,0,255,128),B,T])),
 ('png-opacity-align','recenter-a-shifted-badge-by-its-silhouette',['badge-reference','badge-moving'],'Align by opacity',{},'x -1, y -1 px. Overlap: 3 of 3',((5,4),pattern({6:B,7:B,11:B}))),
 ('png-opacity-align','check-a-frame-shift-that-would-crop-a-faint-edge',['frame-reference','frame-moving'],'Align by opacity',{'Canvas edges':'Allow clipping'},'Visible pixels clipped: 1',((5,4),pattern({2:G,7:G,8:G}))),
 ('png-color-separation-zip','isolate-two-label-inks-without-shifting-the-art',['two-ink-label'],'Export color plates',{},'Opaque pixels not assigned to a plate: 1',((3,2),{'plate-ff0000.png':[R,T,T,R,T,T],'plate-0000ff.png':[T,B,T,T,T,B]})),
 ('png-color-separation-zip','split-a-three-color-map-into-registered-overlays',['three-layer-map'],'Export color plates',{'Plate colors':'#000000, #FFFFFF, #0000FF'},'Opaque pixels not assigned to a plate: 0',((2,2),{'plate-000000.png':[K,T,T,K],'plate-ffffff.png':[T,W,T,T],'plate-0000ff.png':[T,T,B,T]})),
]
def check_png(raw,size,pixels,forgiving=False):
    with Image.open(io.BytesIO(raw)) as im:
        assert im.format=='PNG' and im.size==size
        actual=list(im.convert('RGBA').getdata())
    for a,b in zip(actual,pixels):
        if forgiving and b[3] not in (0,255):
            assert a[3]==b[3] and all(abs(i-j)<=3 for i,j in zip(a[:3],b[:3])),(a,b)
        else:
            assert a==b,(a,b)
def choose(field,raw):
    field.set_input_files({'name':SENTINEL+'.png','mimeType':'image/png','buffer':raw})

with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx=br.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://'),lambda r:r.continue_() if r.request.url.startswith(ORIGIN+'/') else r.abort())
        page=ctx.new_page()
        egress=[]
        def observe(req):
            channels=(req.url, req.post_data or '',str(req.all_headers()))
            if any(SENTINEL in c for c in channels) or req.method not in ('GET','HEAD','OPTIONS'):
                egress.append((req.method,urlsplit(req.url).netloc))
        page.on('request',observe)
        for tool,guide,names,action,options,summary,(size,pixels) in cases:
            gp,tp='/utilities/guides/'+guide,'/utilities/'+tool
            assert page.goto(ORIGIN+gp).status==200
            source=[]
            for name in names:
                with page.expect_download() as d:
                    page.locator(f'article a[download][href$="/{name}.png"]').click()
                raw=d.value.path().read_bytes()
                assert raw==(FIX/(name+'.png')).read_bytes()
                source.append(raw)
            page.locator(f'article a[href="{tp}"]').first.click()
            page.wait_for_url(ORIGIN+tp)
            expect(page.locator(f'main a[href="{gp}"]').first).to_be_visible()
            go=page.get_by_role('button',name=action,exact=True)
            result=page.get_by_role('textbox',name='Result')
            download=page.get_by_role('button',name=re.compile(r'^Download (PNG|ZIP|file|report)$'))
            expect(go).to_be_disabled()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(download).to_be_enabled()
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(go).to_be_disabled()
            fields=[page.get_by_label(x,exact=True) for x in ('Reference PNG','Moving PNG')] if len(names)==2 else [page.locator('input[type=file]')]
            for pos,(field,raw) in enumerate(zip(fields,source)):
                choose(field,raw)
                if pos+1<len(source):
                    expect(go).to_be_disabled()
            if 'Canvas edges' in options:
                go.click()
                expect(page.get_by_role('alert')).to_contain_text('would clip 1 visible pixels')
                expect(download).to_be_disabled()
            for label,value in options.items():
                box=page.get_by_label(label,exact=True)
                if label=='Canvas edges':
                    box.select_option(value)
                else:
                    box.fill(value)
            go.click()
            expect(download).to_be_enabled(timeout=10_000)
            assert summary in result.input_value(),result.input_value()
            zipped=isinstance(pixels,dict)
            if not zipped:
                expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile('^blob:'))
            with page.expect_download() as d:
                download.click()
            names_by_tool={'png-matte-fringe-correction':'pdf-studio-matte-fringe-correction.png','png-opacity-align':'pdf-studio-opacity-aligned.png','png-color-separation-zip':'pdf-studio-png-spot-color-plates.zip'}
            assert d.value.suggested_filename==names_by_tool[tool]
            raw=d.value.path().read_bytes()
            if zipped:
                with zipfile.ZipFile(io.BytesIO(raw)) as z:
                    assert set(z.namelist())==set(pixels) and z.testzip() is None
                    for name,expect_pixels in pixels.items():
                        check_png(z.read(name),size,expect_pixels)
            else:
                check_png(raw,size,pixels,tool=='png-matte-fringe-correction')
            choose(fields[-1],b'not a PNG')
            expect(result).to_have_value('')
            go.click()
            expect(page.get_by_role('alert')).to_contain_text('PNG signature')
            choose(fields[-1],source[-1])
            go.click()
            expect(download).to_be_enabled()
            assert summary in result.input_value(),result.input_value()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not egress,egress
        ctx.close()
        print(f'PASS raster B29 {width}px: six actual guided downloads, pixel/ZIP oracles, no private data in URL/body/headers')
    br.close()
