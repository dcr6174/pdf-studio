"""Integrated B31 raster browser fixtures: pass origin and CHROMIUM_PATH."""
import io,os,re,sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect,sync_playwright
origin=sys.argv[1].rstrip('/')
samples=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b31'
sentinel='private-b31-art-K38.png'
r,b,g,t,h,w,m=(255,0,0,255),(0,0,255,255),(0,255,0,255),(0,0,0,0),(255,0,0,128),(255,255,255,255),(128,0,127,255)
cases=[
 ('png-indexed-color-export','package-a-two-color-logo-as-indexed-png',['pixel-logo'],'Export indexed PNG',{},'indexed',(3,2),[r,b,r,b,r,b]),
 ('png-indexed-color-export','keep-transparent-and-half-alpha-palette-entries',['sprite-transparency'],'Export indexed PNG',{},'indexed',(4,1),[t,h,r,h]),
 ('png-polygon-cutout','cut-a-diagonal-triangle-without-moving-artwork',['triangle-sign'],'Cut out polygon',{'Vertices (x,y; x,y; …)':'0,0;3,0;0,3'},'polygon-cutout',(3,3),[w,w,w,w,w,t,w,t,t]),
 ('png-polygon-cutout','keep-a-concave-sticker-and-clear-its-notch',['notched-sticker'],'Cut out polygon',{'Vertices (x,y; x,y; …)':'0,0;3,0;3,1;1,1;1,3;0,3'},'polygon-cutout',(3,3),[r,r,r,r,t,t,r,t,t]),
 ('png-positioned-composite','blend-a-half-transparent-badge-at-an-offset',['badge-base','badge-layer'],'Composite PNGs',{'X offset':'1','Y offset':'0'},'positioned-composite',(3,2),[b,m,b,b,b,b]),
 ('png-positioned-composite','place-an-icon-without-flattening-transparency',['icon-canvas','icon-layer'],'Composite PNGs',{'X offset':'1','Y offset':'0'},'positioned-composite',(2,2),[t,g,t,h]),
]
def choose(field,raw):
 field.set_input_files({'name':sentinel,'mimeType':'image/png','buffer':raw})
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH',os.getenv('CHROMIUM','/usr/bin/chromium')),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
  ctx.route(re.compile(r'^https?://'),lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
  page=ctx.new_page()
  leaks=[]
  def request(req):
   if any(sentinel in x for x in [req.url,req.post_data or '',str(req.all_headers())]) or req.method not in ('GET','HEAD','OPTIONS'):
    leaks.append((req.method,req.url))
  page.on('request',request)
  for slug,guide,names,action,options,suffix,size,pixels in cases:
   gp,tp='/utilities/guides/'+guide,'/utilities/'+slug
   assert page.goto(origin+gp).status==200
   src=[]
   for n in names:
    with page.expect_download() as dl: page.locator(f'article a[download][href$="/{n}.png"]').click()
    src.append(dl.value.path().read_bytes())
    assert src[-1]==(samples/(n+'.png')).read_bytes()
   page.locator(f'article a[href="{tp}"]').first.click()
   page.wait_for_url(origin+tp)
   expect(page.locator(f'main a[href="{gp}"]').first).to_be_visible()
   run=page.get_by_role('button',name=action,exact=True)
   save=page.get_by_role('button',name=re.compile('^Download (PNG|file|report)$'))
   fields=page.locator('input[type=file]')
   expect(run).to_be_disabled()
   page.get_by_role('button',name='Try sample',exact=True).click()
   expect(save).to_be_enabled()
   page.get_by_role('button',name='Clear',exact=True).click()
   for i,blob in enumerate(src): choose(fields.nth(i),blob)
   for label,value in options.items(): page.get_by_label(label,exact=True).fill(value)
   run.click()
   expect(save).to_be_enabled()
   with page.expect_download() as dl: save.click()
   assert dl.value.suggested_filename=='pdf-studio-'+suffix+'.png'
   with Image.open(io.BytesIO(dl.value.path().read_bytes())) as img:
    assert img.format=='PNG' and img.size==size and list(img.convert('RGBA').getdata())==pixels
    assert img.mode==('P' if suffix=='indexed' else 'RGBA')
   expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile('^blob:'))
   choose(fields.first,b'bad png')
   run.click()
   expect(page.get_by_role('alert')).to_contain_text('PNG signature')
   expect(save).to_be_disabled()
   choose(fields.first,src[0]);run.click();expect(save).to_be_enabled()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   print(width,slug,guide,flush=True)
  assert not leaks,leaks
  ctx.close()
