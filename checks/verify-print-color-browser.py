"""Validate native downloads and linked worked guides against local production."""
import io
import os
from pathlib import Path
import re
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
folder=Path(__file__).resolve().parents[1]/'public/samples/print-color'
images=[
    ('png-hue-shift','rotate-a-primary-color-legend-without-changing-its-alpha','primary-key','Shift hue',(3,1),[(0,255,0,255),(0,0,255,255),(255,0,0,255)]),
    ('png-hue-shift','recolor-a-translucent-accent-and-keep-its-gray-guide','accent-overlays','Shift hue',(3,1),[(255,0,0,128),(128,128,128,255),(0,0,0,0)]),
    ('png-halftone','make-a-comic-value-strip-with-readable-dot-sizes','comic-value-card','Make halftone',(12,4),[21,0,0,21,171,0,0,171,255,255,255,255]),
    ('png-halftone','test-a-translucent-stamp-against-white-paper','fade-to-paper','Make halftone',(8,4),[171,0,0,171,255,255,255,255]),
]
styles=[
    ('keep-white-subtitles-legible-on-a-varying-background','0 1 0 #000000\n0 3 6 #00000080','text-shadow: 0px 1px 0px #000000,\n             0px 3px 6px #00000080;'),
    ('make-an-offset-two-color-letterpress-heading','-2 -1 0 #F6C453\n 2 3 0 #503980','text-shadow: -2px -1px 0px #f6c453,\n             2px 3px 0px #503980;'),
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
            f=page.locator('input[type=file]').first
            f.set_input_files({'name':'private-photo-color.png','mimeType':'image/png','buffer':sample})
            if fixture=='accent-overlays':
                page.get_by_label('Hue rotation (°)',exact=True).fill('-60')
            page.get_by_role('button',name=action,exact=True).click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            out=download(page,'Download PNG')
            assert out.suggested_filename.endswith('.png')
            img=Image.open(io.BytesIO(out.path().read_bytes()))
            assert img.format=='PNG' and img.size==size and not img.getexif()
            p=img.convert('RGBA')
            if tool=='png-hue-shift':
                assert [p.getpixel((x,0)) for x in range(3)]==expected
            else:
                assert [p.getpixel((x,1))[0] for x in range(size[0])]==expected
                assert all(p.getpixel((x,y))[3]==255 for x in range(size[0]) for y in range(size[1]))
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
            open_tool(page,guide_path,'css-text-shadow-stack')
            field=page.locator('textarea#everyday-input')
            field.fill(source)
            page.get_by_role('button',name='Build text shadow',exact=True).click()
            result=page.get_by_role('textbox',name='Result')
            expect(result).to_have_value(expected)
            preview=page.get_by_text('A little depth',exact=True)
            expect(preview).to_be_visible()
            assert preview.evaluate("(el) => getComputedStyle(el).textShadow !== 'none'")
            assert page.evaluate("(value) => CSS.supports('text-shadow',value)",expected[len('text-shadow: '):-1])
            out=download(page,'Download CSS')
            assert out.suggested_filename.endswith('.css')
            assert out.path().read_text()==expected
            field.fill('0 1 0 #000000; color:red')
            expect(result).to_have_value('')
            page.get_by_role('button',name='Build text shadow',exact=True).click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not violations,violations
        context.close()
        print(f'PASS {width}px: six guides/backlinks, four exact PNGs, two exact CSS files, previews, invalid recovery, no egress or horizontal overflow.')
    chromium.close()
