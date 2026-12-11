"""Verify Batch 19 image and CSS output in the integrated app."""
import io
import json
import os
from pathlib import Path
import re
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

base=sys.argv[1].rstrip('/')
folder=Path(__file__).resolve().parents[1]/'public/samples/fade-clip-grid'
fades=[
 ('make-the-left-edge-of-a-banner-disappear','flat-blue-banner','Left',(4,1),[0,128,255,255]),
 ('blend-a-soft-overlay-out-along-its-bottom-edge','soft-card-overlay','Bottom',(1,3),[128,64,0]),
]
clips=[
 ('find-channel-extremes-without-counting-clear-background','highlight-proof','0','255',dict(width=3,height=1,visiblePixels=2,transparentPixels=1,thresholds=dict(low=0,high=255),channels=dict(red=dict(low=0,high=1),green=dict(low=1,high=1),blue=dict(low=0,high=1)))),
 ('measure-near-endpoint-channel-headroom-in-a-proof','channel-headroom','16','240',dict(width=3,height=1,visiblePixels=3,transparentPixels=0,thresholds=dict(low=16,high=240),channels=dict(red=dict(low=1,high=1),green=dict(low=2,high=0),blue=dict(low=0,high=1)))),
]
grids=[
 ('stretch-two-cards-across-a-wide-panel','auto-fit','264px 264px 0px'),
 ('reserve-an-empty-track-for-the-next-catalog-card','auto-fill','172px 172px 172px'),
]

def open_case(page,tool,guide,sample=None):
    g='/utilities/guides/'+guide
    t='/utilities/'+tool
    assert page.goto(base+g).status==200
    data=None
    if sample:
        with page.expect_download() as event:
            page.locator('article a[download][href$="/'+sample+'.png"]').click()
        data=event.value.path().read_bytes()
        assert data==(folder/(sample+'.png')).read_bytes()
    page.locator('article a[href="'+t+'"]').first.click()
    page.wait_for_url(base+t)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="'+g+'"]').first).to_be_visible()
    return data

def save(page,name):
    with page.expect_download() as event:
        page.get_by_role('button',name=name,exact=True).click()
    return event.value

def input_file(page,data):
    page.locator('input[type=file]').first.set_input_files({'name':'private-fade-proof.png','mimeType':'image/png','buffer':data})

def recover(page,button,name):
    input_file(page,b'not a PNG')
    expect(page.get_by_role('textbox',name='Result')).to_have_value('')
    button.click()
    expect(page.get_by_role('alert')).to_be_visible()
    page.get_by_role('button',name='Try sample',exact=True).click()
    expect(page.get_by_role('button',name=name,exact=True)).to_be_enabled()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
        page=ctx.new_page()
        violations=[]
        page.on('request',lambda r:violations.append(r.url) if r.method not in ('GET','HEAD','OPTIONS') or 'private-fade-proof' in r.url else None)
        for guide,sample,edge,size,alphas in fades:
            input_file(page,open_case(page,'png-alpha-edge-fade',guide,sample))
            page.get_by_role('combobox',name='Fade edge',exact=True).select_option(edge)
            page.get_by_label('Fade length (px)',exact=True).fill('2')
            btn=page.get_by_role('button',name='Fade edge',exact=True)
            btn.click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            out=save(page,'Download PNG')
            assert out.suggested_filename=='pdf-studio-png-alpha-edge-fade.png'
            img=Image.open(io.BytesIO(out.path().read_bytes())).convert('RGBA')
            assert img.size==size and [pixel[3] for pixel in img.getdata()]==alphas
            recover(page,btn,'Download PNG')
        for guide,sample,low,high,expected in clips:
            input_file(page,open_case(page,'png-channel-clipping-audit',guide,sample))
            page.get_by_label('Low threshold',exact=True).fill(low)
            page.get_by_label('High threshold',exact=True).fill(high)
            btn=page.get_by_role('button',name='Count low and high values',exact=True)
            btn.click()
            out=save(page,'Download JSON report')
            assert out.suggested_filename=='pdf-studio-png-channel-clipping.json'
            assert json.loads(out.path().read_text())==expected
            recover(page,btn,'Download JSON report')
        for guide,mode,tracks in grids:
            open_case(page,'css-responsive-card-grid',guide)
            page.get_by_label('Minimum card width (px)',exact=True).fill('160')
            page.get_by_label('Grid gap (px)',exact=True).fill('12')
            choose=page.get_by_label('Track mode (auto-fit or auto-fill)',exact=True)
            choose.fill(mode)
            btn=page.get_by_role('button',name='Build card grid',exact=True)
            btn.click()
            result=page.get_by_role('textbox',name='Result')
            expected='display: grid;\ngrid-template-columns: repeat('+mode+', minmax(min(100%, 160px), 1fr));\ngap: 12px;'
            expect(result).to_have_value(expected)
            preview=page.get_by_text('Card grid preview',exact=True)
            assert preview.evaluate("""(el) => {
                const grid = el.nextElementSibling.cloneNode(true);
                Object.assign(grid.style,{width:'540px',maxWidth:'unset',position:'absolute',visibility:'hidden'});
                document.body.append(grid);
                try{return getComputedStyle(grid).gridTemplateColumns}finally{grid.remove()}
            }""")==tracks
            assert preview.evaluate("""(el) => {
                const grid = el.nextElementSibling.cloneNode(true);
                Object.assign(grid.style,{width:'120px',maxWidth:'unset',position:'absolute',visibility:'hidden'});
                document.body.append(grid);
                try{return getComputedStyle(grid).gridTemplateColumns}finally{grid.remove()}
            }""")=='120px'
            out=save(page,'Download CSS')
            assert out.suggested_filename.endswith('.css') and out.path().read_text()==expected
            choose.fill('repeat')
            expect(result).to_have_value('')
            btn.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not violations,violations
        ctx.close()
        print(f'PASS batch 19 {width}: six guide links, verified exports and responsive tracks, invalid recovery, no overflow or observed private egress.')
    browser.close()
