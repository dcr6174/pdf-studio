"""Test original guide PNGs, preview and downloads against the local Worker."""
import io
import os
import re
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
sample_folder=Path(__file__).resolve().parents[1]/'public/samples/raster-effects'
fixtures=[
    ('png-duotone','proof-two-ink-tones-on-a-paper-test-strip','paper-tone-strip','Recolor PNG'),
    ('png-duotone','recolor-a-translucent-overlay-without-flattening-it','translucent-overlay','Recolor PNG'),
    ('png-rounded-corners','round-an-opaque-badge-to-fit-a-card','solid-badge','Round corners'),
    ('png-rounded-corners','preserve-an-existing-soft-tile-while-rounding','soft-tile','Round corners'),
    ('png-edge-map','locate-a-soft-boundary-in-a-two-panel-scan','two-panel-test','Make edge map'),
    ('png-edge-map','isolate-a-sign-outline-by-switching-backgrounds','transparent-sign','Make edge map'),
]

def execute(page,action):
    page.get_by_role('button',name=action,exact=True).click()
    expect(page.get_by_role('textbox',name='Result')).not_to_have_value('')
    preview=page.get_by_alt_text('Preview of the output PNG')
    expect(preview).to_be_visible()
    expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
    with page.expect_download() as event:
        page.get_by_role('button',name='Download PNG',exact=True).click()
    image=Image.open(io.BytesIO(event.value.path().read_bytes()))
    assert image.format=='PNG'
    assert not image.getexif()
    return image.convert('RGBA')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=ctx.new_page()
        violations=[]
        def observe(request):
            if request.method not in ('GET','HEAD','OPTIONS') or 'private-image-guide' in request.url:
                violations.append(request.url)
        page.on('request',observe)
        for idx,(tool,guide,fixture,action) in enumerate(fixtures):
            guide_path='/utilities/guides/'+guide
            assert page.goto(origin+guide_path).status==200
            with page.expect_download() as event:
                page.locator('article a[download][href$="/'+fixture+'.png"]').click()
            sample=event.value.path().read_bytes()
            assert sample==(sample_folder/(fixture+'.png')).read_bytes()
            tool_path='/utilities/'+tool
            page.locator('article a[href="'+tool_path+'"]').first.click()
            page.wait_for_url(origin+tool_path)
            expect(page.locator('main a[href="'+guide_path+'"]').first).to_be_visible()
            file=page.locator('input[type=file]').first
            assert file.get_attribute('accept')=='.png,image/png'
            file.set_input_files({'name':'private-image-guide.png','mimeType':'image/png','buffer':sample})
            if idx==1:
                page.get_by_label('Shadow color').fill('#000000')
                page.get_by_label('Highlight color').fill('#00ff00')
            if idx==3:
                page.get_by_label('Radius (px)',exact=True).fill('2')
            output=execute(page,action)
            pixels=list(output.getdata())
            if idx==0:
                assert output.size==(3,1) and pixels==[(0,0,128,255),(128,128,64,255),(255,255,0,255)]
            elif idx==1:
                assert output.size==(3,1) and pixels==[(0,255,0,128),(0,0,0,255),(0,0,0,0)]
            elif idx==2:
                assert output.size==(8,6)
                assert [output.getpixel(xy)[3] for xy in [(0,0),(7,0),(0,5),(7,5),(1,0),(3,3)]]==[0,0,0,0,143,255]
            elif idx==3:
                assert output.size==(6,6)
                assert [output.getpixel(xy)[3] for xy in [(0,0),(5,0),(0,5),(5,5),(3,3)]]==[48,48,48,48,128]
            elif idx==4:
                assert output.size==(5,5) and [px[0] for px in pixels[10:15]]==[0,80,80,0,0]
                page.get_by_label('Strength').select_option('2×')
                expect(page.get_by_alt_text('Preview of the output PNG')).to_have_count(0)
                stronger=execute(page,action)
                assert [stronger.getpixel((x,2))[0] for x in range(5)]==[0,160,160,0,0]
            else:
                assert output.size==(5,5) and [px[0] for px in pixels[10:15]]==[0,255,255,0,0]
                page.get_by_label('Matte').select_option('White')
                white=execute(page,action)
                assert all(px==(0,0,0,255) for px in white.getdata())
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            file.set_input_files({'name':'private-image-guide.png','mimeType':'image/png','buffer':b'not a PNG'})
            expect(page.get_by_role('textbox',name='Result')).to_have_value('')
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_count(0)
            page.get_by_role('button',name=action,exact=True).click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_be_visible()
        assert not violations,violations
        ctx.close()
        print(f'PASS {width}px: six guides, eight PNG downloads, exact dimensions/colors/alpha, preview, invalid recovery, no egress or x-overflow.')
    browser.close()
