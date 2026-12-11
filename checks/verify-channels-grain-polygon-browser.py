"""Validate native downloads and linked worked guides against local production."""
import io
import os
from pathlib import Path
import re
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
folder=Path(__file__).resolve().parents[1]/'public/samples/channels-and-grain'
images=[
    ('png-rgb-channel-plate','inspect-red-signal-in-a-three-color-proof','signal-swatches','Make channel plate',(3,1),[(220,220,220,255),(20,20,20,255),(0,0,0,255)]),
    ('png-rgb-channel-plate','inspect-blue-in-a-translucent-label-without-flattening-it','label-overlay','Make channel plate',(3,1),[(40,40,40,128),(255,255,255,255),(0,0,0,0)]),
    ('png-seeded-grain','reproduce-subtle-grain-for-same-size-mockups','uniform-proof','Apply seeded grain',(4,1),[(133,133,133,255),(128,128,128,255),(124,124,124,255),(129,129,129,255)]),
    ('png-seeded-grain','inspect-grain-clipping-on-ink-endpoints','ink-endpoints','Apply seeded grain',(4,1),[(0,0,0,255),(255,255,255,255),(255,212,112,255),(0,1,29,255)]),
]
styles=[
    ('make-a-chamfered-corner-for-a-product-image','0 0\n85 0\n100 15\n100 100\n0 100','clip-path: polygon(0% 0%, 85% 0%, 100% 15%, 100% 100%, 0% 100%);'),
    ('create-an-inward-chevron-notch-with-local-css','0 0\n100 0\n65 50\n100 100\n0 100','clip-path: polygon(0% 0%, 100% 0%, 65% 50%, 100% 100%, 0% 100%);'),
]
def download(page,name):
    with page.expect_download() as event:
        page.get_by_role('button',name=name,exact=True).click()
    return event.value

def open_tool(page,guide_path,tool):
    path='/utilities/'+tool
    page.locator('article a[href="'+path+'"]').first.click()
    page.wait_for_url(origin+path)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="'+guide_path+'"]').first).to_be_visible()

with sync_playwright() as client:
    chromium=client.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        context=chromium.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=context.new_page()
        violations=[]
        def track(request):
            if request.method not in ('GET','HEAD','OPTIONS') or 'private-photo-color' in request.url:
                violations.append(request.url)
        page.on('request',track)
        for tool,guide,fixture,action,size,expected in images:
            guide_path='/utilities/guides/'+guide
            assert page.goto(origin+guide_path).status==200
            with page.expect_download() as event:
                page.locator('article a[download][href$="/'+fixture+'.png"]').click()
            sample=event.value.path().read_bytes()
            assert sample==(folder/(fixture+'.png')).read_bytes()
            open_tool(page,guide_path,tool)
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            f=page.locator('input[type=file]').first
            f.set_input_files({'name':'private-photo-color.png','mimeType':'image/png','buffer':sample})
            if fixture=='label-overlay':
                page.get_by_role('combobox',name=re.compile(r'^RGB channel')).select_option('Blue')
            elif fixture=='ink-endpoints':
                page.get_by_label('Seed',exact=True).fill('17')
                page.get_by_label('Grain strength',exact=True).fill('16')
            page.get_by_role('button',name=action,exact=True).click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            out=download(page,'Download PNG')
            assert out.suggested_filename.endswith('.png')
            img=Image.open(io.BytesIO(out.path().read_bytes()))
            assert img.format=='PNG' and img.size==size and not img.getexif()
            p=img.convert('RGBA')
            assert [p.getpixel((x,0)) for x in range(size[0])]==expected
            f.set_input_files({'name':'private-photo-color.png','mimeType':'image/png','buffer':b'invalid PNG'})
            expect(page.get_by_role('textbox',name='Result')).to_have_value('')
            page.get_by_role('button',name=action,exact=True).click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for guide,source,expected in styles:
            guide_path='/utilities/guides/'+guide
            assert page.goto(origin+guide_path).status==200
            open_tool(page,guide_path,'css-polygon-clip-builder')
            field=page.locator('textarea#everyday-input')
            field.fill(source)
            page.get_by_role('button',name='Build clip path',exact=True).click()
            result=page.get_by_role('textbox',name='Result')
            expect(result).to_have_value(expected)
            preview=page.get_by_text('Shape preview',exact=True)
            expect(preview).to_be_visible()
            assert preview.evaluate("(el) => getComputedStyle(el.nextElementSibling).clipPath !== 'none'")
            assert page.evaluate("(value) => CSS.supports('clip-path',value)",expected[len('clip-path: '):-1])
            out=download(page,'Download CSS')
            assert out.suggested_filename.endswith('.css')
            assert out.path().read_text()==expected
            field.fill('0 0\n100 100\n0 100\n100 0')
            expect(result).to_have_value('')
            page.get_by_role('button',name='Build clip path',exact=True).click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not violations,violations
        context.close()
        print(f'PASS {width}px: six guides/backlinks, four exact PNGs, two exact CSS files, previews, invalid recovery, no egress or horizontal overflow.')
    chromium.close()
