"""Native PNG output and private guide journeys, including real projective geometry."""
from fractions import Fraction as F
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import os
import sys
from PIL import Image
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
samples=Path(__file__).resolve().parents[1]/'public/samples/raster-b37'
cases=[
 ('png-perspective-stamp','center-a-pixel-label-in-a-transparent-proof-canvas','label-grid.png',(8,6,[(1,1),(7,1),(7,5),(1,5)])),
 ('png-perspective-stamp','place-transparent-window-art-in-a-skewed-quad','window-tile.png',(8,7,[(2,1),(7,2),(6,6),(0,5)])),
 ('png-reference-luminance-match','match-four-flat-swatch-levels-to-a-darker-proof','slate-reference-pair.zip',None),
 ('png-reference-luminance-match','use-a-gray-reference-to-balance-a-colored-palette','color-reference-pair.zip',None),
 ('png-straight-motion-blur','build-a-horizontal-trail-around-a-single-signal-pixel','signal.png',(2,0)),
 ('png-straight-motion-blur','make-a-diagonal-trail-that-stays-on-a-sprite-canvas','bubble.png',(1,-1)),
]

def image(data):
 return Image.open(BytesIO(data)).convert('RGBA')

def file(name,data):
 return {'name':'private-path-b37-'+name,'mimeType':'image/png','buffer':data}

def oracle_projective(src,w,h,corners):
 # The inverse projective matrix maps an output pixel into the source. Solve in
 # pixel units with exact rationals independently of the browser's normalized solver.
 rows=[]
 for (x,y),(u,v) in zip(corners,[(0,0),(src.width,0),src.size,(0,src.height)]):
  rows += [[x,y,1,0,0,0,-x*u,-y*u,u],[0,0,0,x,y,1,-x*v,-y*v,v]]
 rows=[list(map(F,r)) for r in rows]
 for i in range(8):
  j=next(j for j in range(i,8) if rows[j][i])
  rows[i],rows[j]=rows[j],rows[i]
  divisor=rows[i][i]
  rows[i]=[n/divisor for n in rows[i]]
  for j in range(8):
   if j!=i:
    k=rows[j][i]
    rows[j]=[n-k*d for n,d in zip(rows[j],rows[i])]
 a,b,c,d,e,f,g,hc=[r[-1] for r in rows]
 # Exact rational oracle clips on the mathematical source rectangle, rather
 # than sampling transparent RGB or relying on float tie rounding.
 expect_pix=[]
 for y in range(h):
  for x in range(w):
   X,Y=F(2*x+1,2),F(2*y+1,2)
   divisor=g*X+hc*Y+1
   if not divisor:expect_pix.append((0,0,0,0));continue
   u,v=(a*X+b*Y+c)/divisor,(d*X+e*Y+f)/divisor
   if 0<=u<=src.width and 0<=v<=src.height:
    color=src.getpixel((min(src.width-1,int(u)),min(src.height-1,int(v))))
    expect_pix.append(color if color[3] else (0,0,0,0))
   else:expect_pix.append((0,0,0,0))
 return expect_pix

with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 for width in [1366,360]:
  ctx=browser.new_context(viewport={'width':width,'height':845},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
  seen=[]
  ctx.on('request',lambda r:seen.append((r.url,r.method,r.post_data)))
  ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin+'/','blob:','data:')) else r.abort())
  page=ctx.new_page()
  for tool,guide,name,options in cases:
   page.goto(origin+'/utilities/guides/'+guide)
   expect(page.locator('h1')).to_have_count(1)
   page.locator(f'a[href="/utilities/{tool}"]').first.click()
   page.wait_for_url(f'**/utilities/{tool}')
   page.wait_for_load_state('networkidle')
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   if name.endswith('.zip'):
    action='Match luminance'
    with ZipFile(samples/name) as z:
     left,right=[file(n,z.read(n)) for n in z.namelist()]
    page.get_by_label('Luminance source PNG',exact=True).set_input_files(left)
    ref=page.get_by_label('Luminance reference PNG',exact=True)
    ref.set_input_files(file('transparent.png',(samples/'window-tile.png').read_bytes()))
    page.get_by_role('button',name=action,exact=True).click()
    expect(page.get_by_role('alert')).to_contain_text('opaque')
    ref.set_input_files(right)
   else:
    raw=(samples/name).read_bytes()
    page.locator('input[type=file]').first.set_input_files(file(name,raw))
    source=image(raw)
    if 'stamp' in tool:
     action='Place stamp';w,h,quad=options
     page.get_by_label('Canvas width (px)',exact=True).fill(str(w))
     page.get_by_label('Canvas height (px)',exact=True).fill(str(h))
     field=page.get_by_label('Clockwise corners (x,y pairs)',exact=True)
     field.fill('1,1; 1,5; 7,1; 7,5')
     page.get_by_role('button',name=action,exact=True).click()
     expect(page.get_by_role('alert')).to_contain_text('clockwise')
     field.fill('; '.join(f'{x},{y}' for x,y in quad))
    else:
     action='Make motion blur';dx,dy=options
     field=page.get_by_label('Horizontal motion (px)',exact=True)
     field.fill('0')
     page.get_by_label('Vertical motion (px)',exact=True).fill('0')
     page.get_by_role('button',name=action,exact=True).click()
     expect(page.get_by_role('alert')).to_contain_text('both zero')
     field.fill(str(dx))
     page.get_by_label('Vertical motion (px)',exact=True).fill(str(dy))
   expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   page.get_by_role('button',name=action,exact=True).click()
   button=page.get_by_role('button',name='Download PNG',exact=True)
   expect(button).to_be_enabled(timeout=15000)
   with page.expect_download() as pending:
    button.click()
   out=image(Path(pending.value.path()).read_bytes())
   if 'stamp' in tool:
    assert out.size==(w,h)
    assert list(out.getdata())==oracle_projective(source,w,h,quad)
   elif name=='slate-reference-pair.zip':
    assert out.size==(4,2)
    assert list(out.getdata())==[(v,v,v,255) for v in [15,40,95,230,230,95,40,15]]
   elif name=='color-reference-pair.zip':
    assert out.size==(4,1)
    assert list(out.getdata())==[(156,76,36,255),(210,120,65,255),(46,66,106,255),(25,30,45,255)]
   else:
    assert out.size==source.size
    if name=='signal.png':
     expected={(x,2):(0,220,190,51) for x in range(1,6)}
    else:
     expected={(x,6-x):(230,100,50,85) for x in range(2,5)}
    assert list(out.getdata())==[expected.get((x,y),(0,0,0,0)) for y in range(out.height) for x in range(out.width)]
   expect(page.locator(f'a[href="/utilities/guides/{guide}"]').first).to_be_attached()
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   print(f'B37 RASTER PASS {width} {guide}',flush=True)
  assert all(method in ('GET','HEAD') and not body and 'private-path-b37-' not in url for url,method,body in seen),seen
  ctx.close()
 browser.close()
