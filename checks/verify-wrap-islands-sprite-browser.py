"""Run the six worked cases through the production Worker in real Chromium."""
import json
from PIL import Image
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
def open_tool(page,guide,tool):
    source='/utilities/guides/'+guide
    dest='/utilities/'+tool
    page.locator('article a[href="'+dest+'"]').first.click()
    page.wait_for_url(origin+dest)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="'+source+'"]').first).to_be_visible()

def download(page,label):
    with page.expect_download() as event:
        page.get_by_role('button',name=label,exact=True).click()
    return event.value

def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

folder = Path(__file__).resolve().parents[1] / 'public/samples/wrap-islands'
red,green,blue,empty=(255,0,0,255),(0,255,0,255),(0,0,255,255),(0,0,0,0)
raster_cases=[
 ('png-wrap-offset','bring-the-right-tile-edge-inside-the-image','seam-bars',{'Horizontal offset (px)':'1','Vertical offset (px)':'0'},'Wrap pixels',((3,1),[blue,red,green])),
 ('png-wrap-offset','move-a-marker-upward-across-a-texture-boundary','upward-marker',{'Horizontal offset (px)':'0','Vertical offset (px)':'-1'},'Wrap pixels',((2,2),[blue,empty,red,green])),
 ('png-alpha-islands','count-two-decals-that-meet-at-a-corner','diagonal-decals',{'Minimum alpha':'255'},'Find islands',[(0,0,1,1,1),(1,1,1,1,1)]),
 ('png-alpha-islands','ignore-a-faint-connector-between-logo-parts','faint-bridge',{'Minimum alpha':'101'},'Find islands',[(0,0,1,1,1),(2,0,1,1,1)])
]
css_fields=['Frame width (px)','Frame height (px)','Frame count','Loop duration (ms)']
css_cases=[
 ('animate-four-frames-of-a-pixel-walk',(32,24,4,800)),
 ('build-a-two-frame-indicator-with-a-still-fallback',(20,16,2,400)),
]
with sync_playwright() as client:
    browser=client.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for viewport in (1366,360):
        context=browser.new_context(viewport={'width':viewport,'height':800},is_mobile=viewport==360,has_touch=viewport==360,accept_downloads=True)
        context.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=context.new_page()
        violations=[]
        page.on('request',lambda req:violations.append(req.url) if req.method not in ('GET','HEAD','OPTIONS') or 'private-pixel-strips' in req.url else None)
        for tool,guide,fixture,fields,action,want in raster_cases:
            assert page.goto(origin+'/utilities/guides/'+guide).status==200
            with page.expect_download() as event:
                page.locator('article a[download][href$="/'+fixture+'.png"]').click()
            sample=event.value.path().read_bytes()
            assert sample==(folder/(fixture+'.png')).read_bytes()
            open_tool(page,guide,tool)
            file=page.locator('input[type=file]').first
            result=page.get_by_role('textbox',name='Result')
            button=page.get_by_role('button',name=action,exact=True)
            file.set_input_files({'name':'private-pixel-strips.png','mimeType':'image/png','buffer':sample})
            for key,value in fields.items():
                page.get_by_label(key,exact=True).fill(value)
            button.click()
            expect(result).not_to_have_value('')
            if tool=='png-alpha-islands':
                out=download(page,'Download JSON report')
                data=json.loads(out.path().read_text())
                assert [tuple(obj[k] for k in ('left','top','width','height','pixels')) for obj in data['islands']]==want
                assert data['coveredPixels']==2 and 'private-pixel-strips' not in out.path().read_text()
            else:
                out=download(page,'Download PNG')
                with Image.open(out.path()) as decoded:
                    assert decoded.size==want[0] and list(decoded.convert('RGBA').getdata())==want[1]
            file.set_input_files({'name':'private-pixel-strips.png','mimeType':'image/png','buffer':b'invalid PNG'})
            expect(result).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).not_to_have_value('')
            no_overflow(page)
        for guide,values in css_cases:
            tool='css-sprite-strip-animator'
            assert page.goto(origin+'/utilities/guides/'+guide).status==200
            open_tool(page,guide,tool)
            for name,value in zip(css_fields,values):
                page.get_by_label(name,exact=True).fill(str(value))
            button=page.get_by_role('button',name='Build sprite CSS',exact=True)
            result=page.get_by_role('textbox',name='Result')
            button.click()
            expect(result).to_have_value(re.compile(r'^\.sprite-strip'))
            css=result.input_value()
            output=download(page,'Download CSS')
            assert output.suggested_filename.endswith('.css') and output.path().read_text()==css
            # Evaluate exported CSS without any source image or network reference.
            width,height,count,duration=values
            proof=context.new_page()
            proof.set_content('<style>'+css+'</style><div class="sprite-strip"></div>')
            actual=proof.locator('.sprite-strip').evaluate("""(el,p)=>{
              const a=el.getAnimations()[0]; a.pause();
              return Array.from({length:p.count},(_,i)=>{
                a.currentTime=(i+0.5)*p.duration/p.count;
                return getComputedStyle(el).backgroundPositionX;
              });
            }""",{'duration':duration,'count':count})
            assert actual==[f'{-i*width}px' for i in range(count)],actual
            proof.emulate_media(reduced_motion='reduce')
            assert proof.locator('.sprite-strip').evaluate('(el)=>el.getAnimations().length')==0
            proof.close()
            page.get_by_label(css_fields[2],exact=True).fill('1')
            expect(result).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).to_have_value(re.compile(r'^\.sprite-strip'))
            no_overflow(page)
        assert not violations,violations
        context.close()
        print(f'PASS {viewport}px: six examples, exact PNG/JSON/CSS downloads, real sprite frames and reduced motion, bad-input recovery and no observed data egress.')
    browser.close()
