"""Validate six B36 guide-to-tool downloads on desktop and touch against Pillow / exact arithmetic."""
from fractions import Fraction
from io import BytesIO
from math import floor
from pathlib import Path
from zipfile import ZipFile
import os
import sys
from PIL import Image
from playwright.sync_api import sync_playwright, expect

origin = sys.argv[1]
sample = Path(__file__).resolve().parents[1] / 'public/samples/raster-b36'
browser_path = os.environ.get('CHROMIUM_PATH')
options = ['Left pixel (zero-based)', 'Top pixel (zero-based)', 'Region width (px)', 'Region height (px)']
cases = [
 ('png-dust-region-repair','repair-a-dust-patch-on-a-gradient-wall','wall-dust.png',(2,2,3,2)),
 ('png-dust-region-repair','fill-a-small-black-mark-on-a-product-backdrop','backdrop-mark.png',(4,3,4,3)),
 ('png-paired-exposure-fusion','blend-an-aligned-short-and-long-window-exposure','window-exposures.zip',None),
 ('png-paired-exposure-fusion','combine-two-stationary-product-exposures-with-color','product-exposures.zip',None),
 ('png-retouch-frequency-separation','separate-a-linen-seam-from-a-soft-base','linen-seam.png',1),
 ('png-retouch-frequency-separation','rebuild-a-grain-proof-from-its-three-frequency-planes','grain-proof.png',2),
]

def rgba(data):
 return Image.open(BytesIO(data)).convert('RGBA')

def expected_w(x):
 l=sum(v*w for v,w in zip(x,(54,183,19)))
 return 256+min(l,65280-l)

def fixture(name):
 return {'name':'private-probe-'+name,'mimeType':'image/png','buffer':(sample/name).read_bytes()}

def pick(page, name):
 if name.endswith('.zip'):
  with ZipFile(sample/name) as z:
   files=[{'name':'private-probe-'+n,'mimeType':'image/png','buffer':z.read(n)} for n in z.namelist()]
  for label,f in zip(['First PNG exposure','Second PNG exposure'],files):
   page.get_by_label(label,exact=True).set_input_files(f)
  return [rgba(f['buffer']) for f in files]
 page.locator('input[type=file]').first.set_input_files(fixture(name))
 return rgba((sample/name).read_bytes())

with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=browser_path,args=['--no-sandbox'])
 for width in [1366,360]:
  context=browser.new_context(viewport={'width':width,'height':850},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
  seen=[]
  context.on('request',lambda req:seen.append((req.url,req.method,req.post_data)))
  context.route('**/*',lambda route:route.continue_() if route.request.url.startswith((origin+'/','blob:', 'data:')) else route.abort())
  page=context.new_page()
  for tool,guide,name,setting in cases:
   page.goto(origin+'/utilities/guides/'+guide)
   expect(page.locator('h1')).to_have_count(1)
   page.locator(f'a[href="/utilities/{tool}"]').first.click()
   page.wait_for_url(f'**/utilities/{tool}')
   page.wait_for_load_state('networkidle')
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   if 'repair' in tool:
    action='Repair region'; download='Download PNG'
    source=pick(page,name)
    x,y,w,h=setting
    for label,n in zip(options,(x,y,w,h)):
     page.get_by_label(label,exact=True).fill(str(n))
    # Narrow surfaces can set the rectangle by tapping directly, and users can type values.
    if width==360 and x==4:
     control=page.get_by_role('button',name='Center repair region on image')
     expect(control).to_be_enabled()
     dims=control.bounding_box()
     control.tap(position={'x':dims['width']*(6.5/12),'y':dims['height']*(4.5/8)})
     expect(page.get_by_label(options[0],exact=True)).to_have_value('4')
     expect(page.get_by_label(options[1],exact=True)).to_have_value('3')
    if x==2:
     page.get_by_label(options[0],exact=True).fill(str(source.width-1))
     page.get_by_role('button',name=action,exact=True).click()
     expect(page.get_by_role('alert')).to_contain_text('clean pixel')
     page.get_by_label(options[0],exact=True).fill(str(x))
   elif 'fusion' in tool:
    action='Fuse exposures'; download='Download PNG'
    a,b=pick(page,name)
    page.get_by_label('Second PNG exposure',exact=True).set_input_files(fixture('grain-proof.png'))
    page.get_by_role('button',name=action,exact=True).click()
    expect(page.get_by_role('alert')).to_contain_text('matching pixel dimensions')
    a,b=pick(page,name)
   else:
    action='Split frequencies';download='Download ZIP'
    page.locator('input[type=file]').first.set_input_files({'name':'private-probe-invalid.png','mimeType':'image/png','buffer':b'private-probe-invalid PNG data'})
    page.get_by_role('button',name=action,exact=True).click()
    expect(page.get_by_role('alert')).to_be_visible()
    expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
    source=pick(page,name)
    page.get_by_label('Blur radius (px)',exact=True).fill(str(setting))
   page.get_by_role('button',name=action,exact=True).click()
   result=page.get_by_role('button',name=download,exact=True)
   expect(result).to_be_enabled(timeout=15000)
   with page.expect_download() as pending:
    result.click()
   data=Path(pending.value.path()).read_bytes()
   if 'repair' in tool:
    out=rgba(data)
    assert out.size==source.size
    for j in range(source.height):
     for i in range(source.width):
      inside=x<=i<x+w and y<=j<y+h
      expected=((40+i*7+j*2,70+i*4+j*6,90+i*3+j*2,255) if x==2 else (80+i*6+j,110+i*3+j*2,125+i*4+j,255)) if inside else source.getpixel((i,j))
      assert out.getpixel((i,j))==expected,(i,j,expected,out.getpixel((i,j)))
   elif 'fusion' in tool:
    out=rgba(data)
    assert out.size==a.size==b.size
    for q,r,s in zip(out.getdata(),a.getdata(),b.getdata()):
     u,v=expected_w(r),expected_w(s)
     assert q==tuple(floor(Fraction(c*u+d*v,u+v)+Fraction(1,2)) for c,d in zip(r,s))
   else:
    with ZipFile(BytesIO(data)) as archive:
     assert set(archive.namelist())=={'base.png','detail-positive.png','detail-negative.png','readme.txt'}
     base,pos,neg=[rgba(archive.read(n)) for n in ['base.png','detail-positive.png','detail-negative.png']]
     assert all(im.size==source.size for im in [base,pos,neg])
     for i in range(source.width):
      for j in range(source.height):
       pixels=[source.getpixel((x,y)) for x in range(max(0,i-setting),min(source.width,i+setting+1)) for y in range(max(0,j-setting),min(source.height,j+setting+1))]
       value=tuple(floor(Fraction(sum(v),len(v))+Fraction(1,2)) for v in zip(*pixels))
       assert base.getpixel((i,j))==value
       assert tuple(x+y-z for x,y,z in zip(value,pos.getpixel((i,j)),neg.getpixel((i,j))))[:3]==source.getpixel((i,j))[:3]
   expect(page.locator(f'a[href="/utilities/guides/{guide}"]').first).to_be_attached()
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(page.get_by_role('button',name=download,exact=True)).to_have_count(0)
   print(f'B36 RASTER PASS {width} {guide}',flush=True)
  assert all(method in ['GET','HEAD'] and not body and 'private-probe-' not in url for url,method,body in seen),seen
  context.close()
 browser.close()
