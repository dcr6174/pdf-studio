"""Check all six exact guide flows in the built app, with real downloads."""
import json
import os
from io import BytesIO
from pathlib import Path
import re
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
sample_dir=Path(__file__).resolve().parents[1]/'public/samples/alpha-measuring'
cases=[
 ('png-fill-enclosed-transparency','patch-a-single-enclosed-pinhole-in-a-png-badge','closed-pinhole','#cc4400',(2,2),[]),
 ('png-fill-enclosed-transparency','keep-an-open-cutout-while-filling-a-diagonally-isolated-gap','diagonal-and-open','#005599',(1,1),[]),
 ('png-alpha-histogram','count-partly-transparent-edge-pixels-in-a-sticker-proof','edge-alpha',None,None,[(0,3),(64,1),(128,2),(255,2)]),
 ('png-alpha-histogram','verify-a-solid-png-has-no-hidden-transparency','solid-alpha',None,None,[(255,4)]),
]
css_cases=[
 ('set-up-a-sixteen-by-twelve-pixel-layout-proof-grid',16,12,2,'#335577'),
 ('draw-one-pixel-guides-for-a-six-column-spacing-check',24,32,1,'#aa4400'),
]

def open_case(page,tool,slug,sample=None):
 path='/utilities/guides/'+slug
 dest='/utilities/'+tool
 assert page.goto(origin+path).status==200
 if sample:
  with page.expect_download() as event:
   page.locator('article a[download][href$="/'+sample+'.png"]').click()
  assert event.value.path().read_bytes()==(sample_dir/(sample+'.png')).read_bytes()
 page.locator('article a[href="'+dest+'"]').first.click()
 page.wait_for_url(origin+dest)
 page.wait_for_load_state('networkidle')
 expect(page.locator('main a[href="'+path+'"]').first).to_be_visible()

def download(page,label):
 with page.expect_download() as download_event:
  page.get_by_role('button',name=label,exact=True).click()
 return download_event.value

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
  ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
  page=ctx.new_page()
  violations=[]
  page.on('request',lambda r:violations.append(r.url) if r.method not in ('GET','HEAD','OPTIONS') or 'private-alpha-sample' in r.url else None)
  for tool,slug,sample,color,pixel,bins in cases:
   open_case(page,tool,slug,sample)
   pick=page.locator('input[type=file]').first
   result=page.get_by_role('textbox',name='Result')
   run=page.get_by_role('button',name='Fill enclosed gaps' if color else 'Count alpha values',exact=True)
   pick.set_input_files({'name':'private-alpha-sample.png','mimeType':'image/png','buffer':(sample_dir/(sample+'.png')).read_bytes()})
   if color:
    page.get_by_label('Fill color',exact=True).fill(color)
   run.click()
   expect(result).not_to_have_value('')
   if color:
    assert '1 enclosed transparent pixel(s) filled' in result.input_value()
    out=download(page,'Download PNG')
    source=Image.open(sample_dir/(sample+'.png')).convert('RGBA')
    source.putpixel(pixel,tuple(bytes.fromhex(color[1:]))+(255,))
    with Image.open(out.path()) as got:
     assert got.size==source.size and got.convert('RGBA').tobytes()==source.tobytes()
   else:
    out=download(page,'Download JSON report')
    report=json.loads(out.path().read_text())
    assert [(b['alpha'],b['pixels']) for b in report['bins']]==bins
    assert report['total']==sum(n for _,n in bins)
   pick.set_input_files({'name':'private-alpha-sample.png','mimeType':'image/png','buffer':b'invalid PNG'})
   expect(result).to_have_value('')
   run.click()
   expect(page.get_by_role('alert')).to_be_visible()
   page.get_by_role('button',name='Try sample',exact=True).click()
   expect(result).not_to_have_value('')
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  for slug,w,h,t,color in css_cases:
   open_case(page,'css-measuring-grid',slug)
   labels=['Horizontal pitch (px)','Vertical pitch (px)','Line thickness (px)','Grid line HEX color']
   for label,value in zip(labels,[str(w),str(h),str(t),color]):
    page.get_by_label(label,exact=True).fill(value)
   result=page.get_by_role('textbox',name='Result')
   run=page.get_by_role('button',name='Build measuring grid',exact=True)
   run.click()
   expect(result).to_have_value(re.compile('^background-image: linear-gradient'))
   expect(page.get_by_text('Measuring grid preview',exact=True)).to_be_visible()
   css=result.input_value()
   assert download(page,'Download CSS').path().read_text()==css
   assert f'background-size: {w}px {h}px;' in css
   proof=ctx.new_page()
   proof.set_content(f'<style>#grid{{background-color:white;width:{2*w}px;height:{2*h}px;{css}}}</style><div id="grid"></div>')
   with Image.open(BytesIO(proof.locator('#grid').screenshot())) as rendered:
    rgb=rendered.convert('RGB')
    ink=tuple(bytes.fromhex(color[1:]))
    for x,y in ((0,h//2),(w,h//2),(w//2,0),(w//2,h)):
     assert rgb.getpixel((x,y))==ink
    assert rgb.getpixel((w//2,h//2))==(255,255,255)
   proof.close()
   page.get_by_label(labels[2],exact=True).fill('0')
   expect(result).to_have_value('')
   run.click()
   expect(page.get_by_role('alert')).to_be_visible()
   page.get_by_role('button',name='Try sample',exact=True).click()
   expect(result).to_have_value(re.compile('^background-image: linear-gradient'))
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  assert not violations,violations
  ctx.close()
  print(f'PASS {width}px: four exact PNG/JSON guide outputs and two CSS export/render checks, recovery, links and no observed egress.')
 browser.close()
