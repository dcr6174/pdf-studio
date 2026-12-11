"""Verify exact mask pixels, downloads and scroll-snap rendering in Chromium."""
import io
import os
from pathlib import Path
import re
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

base=sys.argv[1].rstrip('/')
fixtures=Path(__file__).resolve().parents[1]/'public/samples/masks-and-snap'
cases=[
 ('png-alpha-morphology','expand-a-single-mask-pixel-without-touching-corners','isolated-dot','Expand',(3,3),[0,255,0,255,255,255,0,255,0]),
 ('png-alpha-morphology','contract-the-outer-edge-of-a-half-opaque-tile','solid-tile','Contract',(3,3),[0,0,0,0,128,0,0,0,0]),
 ('png-luma-to-alpha','derive-different-opacity-from-three-primary-swatches','opaque-primary-proof',None,(3,1),[54,182,18]),
 ('png-luma-to-alpha','keep-translucent-white-from-becoming-a-solid-mask','translucent-lightness-ramp',None,(3,1),[128,0,0]),
]
styles=[
 ('align-gallery-cards-with-a-sixteen-pixel-inset','mandatory','12','16'),
 ('use-gentle-snap-stops-for-a-compact-activity-strip','proximity','4','0'),
]

def open_case(page,tool,guide,fixture=None):
    guide_path='/utilities/guides/'+guide
    tool_path='/utilities/'+tool
    assert page.goto(base+guide_path).status==200
    data=None
    if fixture:
        with page.expect_download() as event:
            page.locator('article a[download][href$="/'+fixture+'.png"]').click()
        data=event.value.path().read_bytes()
        assert data==(fixtures/(fixture+'.png')).read_bytes()
    page.locator('article a[href="'+tool_path+'"]').first.click()
    page.wait_for_url(base+tool_path)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="'+guide_path+'"]').first).to_be_visible()
    return data

def pick(page,data):
    page.locator('input[type=file]').first.set_input_files({'name':'private-mask-proof.png','mimeType':'image/png','buffer':data})

def save(page,name):
    with page.expect_download() as event:
        page.get_by_role('button',name=name,exact=True).click()
    return event.value

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
        page=ctx.new_page()
        violations=[]
        page.on('request',lambda r:violations.append(r.url) if r.method not in ('GET','HEAD','OPTIONS') or 'private-mask-proof' in r.url else None)
        for tool,guide,fixture,mode,size,alphas in cases:
            pick(page,open_case(page,tool,guide,fixture))
            if mode:
                page.get_by_role('combobox',name=re.compile('Mask operation')).select_option(mode)
            action='Build opacity mask' if mode else 'Convert brightness to opacity'
            button=page.get_by_role('button',name=action,exact=True)
            button.click()
            preview=page.get_by_alt_text('Preview of the output PNG')
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            out=save(page,'Download PNG')
            assert out.suggested_filename=='pdf-studio-'+tool+'.png'
            pix=Image.open(io.BytesIO(out.path().read_bytes())).convert('RGBA')
            assert pix.size==size and list(pix.getdata())==[(0,0,0,a) for a in alphas]
            pick(page,b'not a PNG')
            expect(page.get_by_role('textbox',name='Result')).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for guide,mode,gap,inset in styles:
            open_case(page,'css-scroll-snap-strip',guide)
            mode_box=page.get_by_label('Snap mode (mandatory or proximity)',exact=True)
            mode_box.fill(mode)
            page.get_by_label('Card gap (px)',exact=True).fill(gap)
            page.get_by_label('Side inset (px)',exact=True).fill(inset)
            button=page.get_by_role('button',name='Build snap strip',exact=True)
            button.click()
            expected=f""".snap-strip {{
  display: flex;
  overflow-x: auto;
  gap: {gap}px;
  padding-inline: {inset}px;
  scroll-padding-inline: {inset}px;
  scroll-snap-type: x {mode};
}}
.snap-strip > * {{
  flex: 0 0 min(75%, 16rem);
  min-width: 0;
  overflow-wrap: anywhere;
  scroll-snap-align: start;
}}"""
            result=page.get_by_role('textbox',name='Result')
            expect(result).to_have_value(expected)
            region=page.get_by_role('region',name='Scrollable card strip')
            expected_snap=['x mandatory'] if mode=='mandatory' else ['x','x proximity']
            style=region.evaluate("""(p) => {
                const style = getComputedStyle(p);
                return [style.scrollSnapType,style.gap,style.scrollPaddingInlineStart,p.scrollWidth > p.clientWidth,
                        getComputedStyle(p.firstElementChild).scrollSnapAlign];
            }""")
            assert style[0] in expected_snap and style[1:]==[gap+'px',inset+'px',True,'start'],style
            region.focus()
            expect(region).to_be_focused()
            out=save(page,'Download CSS')
            assert out.suggested_filename.endswith('.css') and out.path().read_text()==expected
            mode_box.fill('invalid')
            expect(result).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(region).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not violations,violations
        ctx.close()
        print(f'PASS batch 20 {width}: six guide links, exact mask/CSS downloads, preview, malformed recovery and no observed private egress.')
    browser.close()
