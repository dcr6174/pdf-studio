"""Run every Batch 17 design guide against a built local Worker."""
from io import BytesIO
import json
import os
from pathlib import Path
import re
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
pngs = [
 ('png-alpha-center','find-an-opacity-weighted-anchor-for-an-uneven-layer','uneven-ink',{},
  'Find alpha center',{'width':3,'height':1,'alphaWeight':340,'center':{'x':0.5,'y':0}}),
 ('png-alpha-center','check-whether-a-clear-overlay-has-an-alpha-anchor','clear-layer',{},
  'Find alpha center',{'width':2,'height':2,'alphaWeight':0,'center':None}),
 ('png-replace-exact-rgb','swap-a-flat-ticket-accent-without-changing-nearby-swatches','ticket-accent',
  {'Find HEX color':'#ff0000','Replacement HEX color':'#223344'},'Replace exact color',
  ((2,2),[(34,51,68,255),(0,0,255,255),(34,51,68,255),(128,0,0,255)])),
 ('png-replace-exact-rgb','verify-that-an-exact-swatch-is-absent-before-recoloring','muted-tile',
  {'Find HEX color':'#ff0000','Replacement HEX color':'#ffffff'},'Replace exact color',
  ((2,1),[(0,0,255,255),(0,255,0,255)])),
]
css = [('build-a-sparse-dot-field-with-extra-vertical-spacing',12,16,2,'#334455','#ddeeff'),
       ('make-a-dense-dot-strip-for-an-interface-proof',10,8,3,'#ffffff','#17324d')]
sample_dir = Path(__file__).resolve().parents[1]/'public/samples/ink-balance'

def guide(page,slug):
    route = '/utilities/guides/'+slug
    assert page.goto(origin+route).status==200
    return route

def tool(page,slug,back):
    href = '/utilities/'+slug
    page.locator(f'article a[href="{href}"]').first.click()
    page.wait_for_url(origin+href)
    expect(page.locator(f'main a[href="{back}"]').first).to_be_visible()

def download(page,label):
    with page.expect_download() as event:
        page.get_by_role('button',name=label,exact=True).click()
    return event.value.path()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=ctx.new_page()
        violations=[]
        page.on('request',lambda req:violations.append(req.url) if req.method not in ('GET','HEAD','OPTIONS') or 'private-ink-balance' in req.url else None)
        for name,slug,fixture,fields,action,expected in pngs:
            back=guide(page,slug)
            with page.expect_download() as event:
                page.locator(f'article a[download][href$="/{fixture}.png"]').click()
            sample=event.value.path().read_bytes()
            assert sample==(sample_dir/(fixture+'.png')).read_bytes()
            tool(page,name,back)
            page.wait_for_load_state('networkidle')
            pick=page.locator('input[type=file]').first
            result=page.get_by_role('textbox',name='Result')
            run=page.get_by_role('button',name=action,exact=True)
            pick.set_input_files({'name':'private-ink-balance.png','mimeType':'image/png','buffer':sample})
            for field,value in fields.items():
                page.get_by_label(field,exact=True).fill(value)
            run.click()
            expect(result).not_to_have_value('')
            if isinstance(expected,dict):
                assert json.loads(download(page,'Download JSON report').read_text())==expected
            else:
                with Image.open(download(page,'Download PNG')) as im:
                    assert (im.size,list(im.convert('RGBA').getdata()))==expected
            pick.set_input_files({'name':'private-ink-balance.png','mimeType':'image/png','buffer':b'not PNG'})
            expect(result).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).not_to_have_value('')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for slug,w,h,r,fg,bg in css:
            tool(page,'css-dot-tile',guide(page,slug))
            fields=('Horizontal pitch (px)','Vertical pitch (px)','Dot radius (px)','Dot HEX color','Background HEX color')
            for field,value in zip(fields,(w,h,r,fg,bg)):
                page.get_by_label(field,exact=True).fill(str(value))
            button=page.get_by_role('button',name='Build dot tile',exact=True)
            button.click()
            result=page.get_by_role('textbox',name='Result')
            expected=f'background-image: radial-gradient(circle at center, {fg} {r}px, {bg} {r}px);\nbackground-size: {w}px {h}px;\nbackground-repeat: repeat;'
            expect(result).to_have_value(expected)
            expect(page.get_by_text('Dot tile preview',exact=True)).to_be_visible()
            assert download(page,'Download CSS').read_text()==expected
            proof=ctx.new_page()
            proof.set_content(f'<style>#dot{{width:{2*w}px;height:{2*h}px;{expected}}}</style><div id="dot"></div>')
            with Image.open(BytesIO(proof.locator('#dot').screenshot())) as im:
                im=im.convert('RGB')
                for x,y in [(w//2,h//2),(w+w//2,h//2),(w//2,h+h//2)]:
                    assert im.getpixel((x,y))==tuple(bytes.fromhex(fg[1:]))
                assert im.getpixel((0,0))==tuple(bytes.fromhex(bg[1:]))
            proof.close()
            page.get_by_label(fields[2],exact=True).fill('128')
            expect(result).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).not_to_have_value('')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not violations,violations
        ctx.close()
        print(f'PASS {width}: all 6 exact alpha-anchor, replacement and CSS dot guide flows.')
    browser.close()
