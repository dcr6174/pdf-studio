"""Verify six Batch 21 PNG guide examples on the integrated local site."""
import io
import json
import os
from pathlib import Path
import re
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

base = sys.argv[1].rstrip('/')
folder = Path(__file__).resolve().parents[1]/'public/samples/png-raster-b21'
COLORS = {'R':(255,0,0,255),'G':(0,255,0,255),'B':(0,0,255,255),'T':(0,0,0,0),'K':(0,0,0,255),'A':(0,0,0,128),'W':(255,255,255,255)}
palettes = [
    ('lock-an-emblem-to-three-approved-inks','draft-emblem',['#ff0000','#00ff00','#0000ff'],'RGBT'),
    ('check-midpoint-ties-in-a-three-ink-proof','proof-band',['#000000','#606060','#ffffff'],'KAW'),
]
scanlines = [
    ('find-double-rows-in-a-striped-export','striped-export','Rows',2,5,[(0,1),(3,4)]),
    ('check-adjacent-clear-columns-in-a-gutter','clear-gutter','Columns',5,2,[(1,2),(3,4)]),
]
samples = [
    ('read-three-legend-colors-in-order','legend-swatch','Row',1,1,3,4,2,'RGB'),
    ('measure-an-overlay-edge-vertically','overlay-stack','Column',1,0,2,2,4,'BTA'),
]

def feed(page, data):
    page.locator('input[type=file]').set_input_files({'name':'private-b21-raster-fixture.png','mimeType':'image/png','buffer':data})

def open_case(page, tool, guide, sample):
    g = '/utilities/guides/'+guide
    t = '/utilities/'+tool
    assert page.goto(base+g).status == 200
    with page.expect_download() as event:
        page.locator('article a[download][href$="/'+sample+'.png"]').click()
    data = event.value.path().read_bytes()
    assert data == (folder/(sample+'.png')).read_bytes()
    page.locator('article a[href="'+t+'"]').first.click()
    page.wait_for_url(base+t)
    expect(page.locator('main a[href="'+g+'"]').first).to_be_visible()
    feed(page, data)

def run_save(page, action, label, name):
    page.get_by_role('button',name=action,exact=True).click()
    with page.expect_download() as event:
        page.get_by_role('button',name=label,exact=True).click()
    assert event.value.suggested_filename == 'pdf-studio-'+name
    return event.value.path().read_bytes()

def recover(page, action, label):
    feed(page, b'not a PNG')
    expect(page.get_by_role('textbox',name='Result')).to_have_value('')
    page.get_by_role('button',name=action,exact=True).click()
    expect(page.get_by_role('alert')).to_be_visible()
    page.get_by_role('button',name='Try sample',exact=True).click()
    expect(page.get_by_role('button',name=label,exact=True)).to_be_enabled()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
        page=ctx.new_page()
        violations=[]
        page.on('request',lambda r:violations.append(r.url) if r.method not in ('GET','HEAD','OPTIONS') or 'private-b21-raster-fixture' in r.url else None)
        for guide,sample,palette,expected in palettes:
            open_case(page,'png-three-color-palette',guide,sample)
            for title,value in zip(['First','Second','Third'],palette):
                page.get_by_label(title+' palette color',exact=True).fill(value)
            data=run_save(page,'Apply palette','Download PNG','png-three-color-palette.png')
            img=Image.open(io.BytesIO(data)).convert('RGBA')
            assert img.size==(len(expected),1) and list(img.getdata())==[COLORS[x] for x in expected]
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            recover(page,'Apply palette','Download PNG')
        for guide,sample,direction,w,h,groups in scanlines:
            open_case(page,'png-duplicate-scanline-report',guide,sample)
            page.locator('label').filter(has_text='Compare adjacent').locator('select').select_option(direction)
            data=run_save(page,'Find repeated scanlines','Download JSON report','png-duplicate-scanline.json')
            assert json.loads(data)==dict(width=w,height=h,axis=direction.lower(),groups=[dict(first=a,last=b,lines=b-a+1) for a,b in groups])
            recover(page,'Find repeated scanlines','Download JSON report')
        for guide,sample,direction,line,start,end,w,h,expected in samples:
            open_case(page,'png-pixel-line-sampler',guide,sample)
            page.locator('label').filter(has_text='Sample a').locator('select').select_option(direction)
            for title,value in [('Row or column index',line),('First pixel index',start),('Last pixel index',end)]:
                page.get_by_label(title,exact=True).fill(str(value))
            data=run_save(page,'Sample pixel line','Download JSON report','png-pixel-line.json')
            pixels=[dict(x=i if direction=='Row' else line,y=line if direction=='Row' else i,**dict(zip('rgba',COLORS[v]))) for i,v in enumerate(expected,start)]
            assert json.loads(data)==dict(width=w,height=h,pixels=pixels)
            recover(page,'Sample pixel line','Download JSON report')
        assert not violations,violations
        ctx.close()
        print(f'PASS batch 21 raster width {width}: six exact fixture exports, recovery, linked guides, no overflow or observed private egress')
    browser.close()
