import os
from pathlib import Path
import re
import sys
import tempfile
from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b34'
ORIGIN=sys.argv[1].rstrip('/')
BLUE=(0,96,255,176)
ORANGE=(255,64,32,176)
EMPTY=(0,0,0,0)
def opaque(*rgb): return [(*v,255) for v in rgb]

cases=[
 ('shade-a-raised-texture-lip-with-a-normal-map','png-height-map-to-normal-map','raised-lip.png',None,'Make normal map',(4,1),opaque((128,128,255),(37,128,218),(37,128,218),(128,128,255))),
 ('check-ridge-shading-before-flipping-the-green-channel','png-height-map-to-normal-map','ridge-profile.png',None,'Make normal map',(1,5),opaque((128,218,218),(128,218,218),(128,128,255),(128,37,218),(128,37,218))),
 ('reuse-a-channel-style-across-brand-swatches-with-a-cube-lut','png-apply-cube-lut','brand-swatches.png',('brand-channel-grade.cube','brand-grade-example.zip'),'Apply LUT',(3,1),opaque((16,255,64),(128,0,255),(224,16,32))),
 ('check-mixed-colors-between-cube-lookup-points','png-apply-cube-lut','grade-mixed-colors.png',('nonlinear-grade.cube','mixed-grade-example.zip'),'Apply LUT',(2,2),opaque((128,96,64),(64,112,32),(0,0,127),(0,0,255))),
 ('mark-a-product-highlight-and-shadow-on-a-review-layer','png-exposure-warning-overlay','lighting-proof.png',(10,235),'Make overlay',(2,2),[ORANGE,EMPTY,EMPTY,BLUE]),
 ('inspect-dark-ui-colors-at-an-inclusive-luma-cutoff','png-exposure-warning-overlay','dark-ui-proof.png',(18,245),'Make overlay',(3,2),[BLUE,BLUE,EMPTY,EMPTY,ORANGE,EMPTY]),
]
with sync_playwright() as p,tempfile.TemporaryDirectory() as d:
 mark='PRIVATE_RASTER_B34_BENCH_6035'
 tmp=Path(d)
 bad=tmp/(mark+'.png')
 bad.write_text(mark)
 transparent=tmp/(mark+'-transparent.png')
 Image.new('RGBA',(2,1),(0,0,0,127)).save(transparent)
 badcube=tmp/(mark+'.cube')
 badcube.write_text('TITLE "'+mark+'"\nLUT_3D_SIZE 2\nNaN 0 1')
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=b.new_context(viewport={'width':width,'height':850},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
  requests=[]
  def intercept(route):
   r=route.request
   requests.append((r.method,r.url,r.post_data or '',r.headers))
   if r.url.startswith(ORIGIN+'/'):route.continue_()
   else:route.abort()
  ctx.route(re.compile('^https?://'),intercept)
  page=ctx.new_page()
  for guide,slug,img,extra,button,dims,expected in cases:
   assert page.goto(ORIGIN+'/utilities/guides/'+guide).ok
   page.wait_for_load_state('networkidle')
   is_grade=slug=='png-apply-cube-lut'
   asset=extra[1] if is_grade else img
   expect(page.locator('main a[href="/samples/png-raster-b34/'+asset+'"]').first).to_be_visible()
   page.locator('main a[href="/utilities/'+slug+'"]').first.click()
   page.wait_for_url(ORIGIN+'/utilities/'+slug)
   page.wait_for_load_state('networkidle')
   run=page.get_by_role('button',name=button,exact=True)
   picker=page.get_by_label('Source PNG',exact=True) if is_grade else page.locator('input[type=file]').first
   picker.set_input_files(bad if slug!='png-exposure-warning-overlay' else transparent)
   if is_grade:
    lut=page.get_by_label('CUBE LUT',exact=True)
    expect(run).to_be_disabled()
    lut.set_input_files(badcube)
   run.click()
   expect(page.get_by_role('alert')).to_be_visible()
   expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   picker.set_input_files(ROOT/img)
   if is_grade: lut.set_input_files(ROOT/extra[0])
   elif extra is not None:
    page.get_by_label('Shadow at or below',exact=True).fill(str(extra[0]))
    page.get_by_label('Highlight at or above',exact=True).fill(str(extra[1]))
   run.focus()
   run.press('Enter')
   download=page.get_by_role('button',name='Download PNG',exact=True)
   expect(download).to_be_enabled(timeout=15000)
   expect(page.get_by_alt_text('Preview of the output PNG')).to_be_visible()
   with page.expect_download() as result: download.click()
   assert result.value.suggested_filename.startswith('pdf-studio-')
   with Image.open(result.value.path()) as im:
    assert im.format=='PNG' and im.size==dims
    assert list(im.convert('RGBA').getdata())==expected,(img,list(im.convert('RGBA').getdata()))
   picker.set_input_files(bad)
   expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(run).to_be_disabled()
   print(f'PASS {width} {guide}',flush=True)
  assert not any(mark in str(r) for r in requests),requests
  ctx.close()
 b.close()
