"""Verify the six mask, channel and checkerboard guide examples against a built Worker."""
from io import BytesIO
import os
from pathlib import Path
import re
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
samples = Path(__file__).resolve().parents[1] / 'public/samples/mask-channels'
raster_cases = [
    ('png-export-opacity-mask', 'turn-soft-decal-opacity-into-a-grayscale-mask', 'soft-decal', {},
     'Export opacity mask', (3, 1), [(n,n,n,255) for n in (0,128,255)]),
    ('png-export-opacity-mask', 'recover-a-two-by-two-binary-opacity-stencil', 'opacity-stencil', {},
     'Export opacity mask', (2, 2), [(n,n,n,255) for n in (255,0,255,0)]),
    ('png-rgb-channel-remap', 'swap-red-and-blue-for-an-opaque-texture-layout', 'texture-channels',
     {'Output red':'Blue','Output green':'Green','Output blue':'Red'}, 'Remap RGB',
     (2, 1), [(212,70,16,255), (220,120,44,255)]),
    ('png-rgb-channel-remap', 'keep-one-sample-channel-and-initialize-two-others', 'selected-layer',
     {'Output red':'Green','Output green':'Black (0)','Output blue':'White (255)'}, 'Remap RGB',
     (2, 2), [(g,0,255,255) for g in (60,75,90,115)]),
]
css_cases = [
    ('lay-out-a-square-checkerboard-for-a-pixel-proof', 12,12,'#f3eefc','#9a75df'),
    ('build-wide-checkered-cells-for-a-decorative-panel',20,8,'#17324d','#deedf5'),
]

def open_guide(page, tool, guide):
    path = '/utilities/guides/' + guide
    dest = '/utilities/' + tool
    assert page.goto(origin+path).status == 200
    return path, dest

def navigate(page,path,dest):
    page.locator('article a[href="'+dest+'"]').first.click()
    page.wait_for_url(origin+dest)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="'+path+'"]').first).to_be_visible()

def download(page, label):
    with page.expect_download() as event:
        page.get_by_role('button',name=label,exact=True).click()
    return event.value

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=ctx.new_page()
        violations=[]
        page.on('request',lambda req:violations.append(req.url) if req.method not in ('GET','HEAD','OPTIONS') or 'private-mask-channel-pair' in req.url else None)
        for tool,guide,fixture,fields,action,dimensions,pixels in raster_cases:
            path,dest=open_guide(page,tool,guide)
            with page.expect_download() as event:
                page.locator('article a[download][href$="/'+fixture+'.png"]').click()
            sample=event.value.path().read_bytes()
            assert sample==(samples/(fixture+'.png')).read_bytes()
            navigate(page,path,dest)
            pick=page.locator('input[type=file]').first
            result=page.get_by_role('textbox',name='Result')
            run=page.get_by_role('button',name=action,exact=True)
            pick.set_input_files({'name':'private-mask-channel-pair.png','mimeType':'image/png','buffer':sample})
            for field,value in fields.items():
                page.get_by_role('combobox',name=field,exact=True).select_option(value)
            run.click()
            expect(result).not_to_have_value('')
            out=download(page,'Download PNG')
            assert out.suggested_filename.startswith('pdf-studio-')
            with Image.open(out.path()) as decoded:
                assert decoded.size==dimensions and list(decoded.convert('RGBA').getdata())==pixels
            pick.set_input_files({'name':'private-mask-channel-pair.png','mimeType':'image/png','buffer':b'invalid PNG'})
            expect(result).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).not_to_have_value('')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for guide,w,h,first,second in css_cases:
            path,dest=open_guide(page,'css-checkerboard-pattern',guide)
            navigate(page,path,dest)
            fields=['Tile width (px)','Tile height (px)','First HEX color','Second HEX color']
            for field,val in zip(fields,(w,h,first,second)):
                page.get_by_label(field,exact=True).fill(str(val))
            result=page.get_by_role('textbox',name='Result')
            run=page.get_by_role('button',name='Build checkerboard',exact=True)
            run.click()
            expect(result).to_have_value(re.compile(r'^background-image: conic-gradient'))
            expect(page.get_by_text('Checkerboard preview',exact=True)).to_be_visible()
            css=result.input_value()
            out=download(page,'Download CSS')
            assert out.suggested_filename.endswith('.css') and out.path().read_text()==css
            assert f'background-size: {2*w}px {2*h}px;' in css
            proof=ctx.new_page()
            proof.set_content(f'<style>#check{{width:{4*w}px;height:{2*h}px;{css}}}</style><div id="check"></div>')
            with Image.open(BytesIO(proof.locator('#check').screenshot())) as png:
                raster=png.convert('RGB')
                color1,color2=tuple(bytes.fromhex(first[1:])),tuple(bytes.fromhex(second[1:]))
                top=[raster.getpixel((w//2+i*w,h//2)) for i in range(4)]
                bottom=[raster.getpixel((w//2+i*w,h//2+h)) for i in range(4)]
                assert top==[color2,color1,color2,color1] and bottom==[color1,color2,color1,color2],(top,bottom)
            proof.close()
            page.get_by_label(fields[0],exact=True).fill('0')
            expect(result).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).to_have_value(re.compile(r'^background-image: conic-gradient'))
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not violations,violations
        ctx.close()
        print(f'PASS {width}px: all six mask/channel/checkerboard guide flows, valid exact exports, bad-input recovery and no observed content egress.')
    browser.close()
