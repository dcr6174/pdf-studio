import os, re, sys, tempfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
ROOT=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b32'
cases=[
('convert-a-bottom-up-tga-for-web-preview','tga-to-png','bottom-up-sign.tga','Convert to PNG',None,(2,2),[(255,0,0,255),(0,255,0,255),(0,0,255,255),(255,255,0,255)]),
('keep-opacity-in-a-run-length-tga-badge','tga-to-png','right-origin-badge.tga','Convert to PNG',None,(3,1),[(0,0,255,255),(255,0,0,128),(255,0,0,128)]),
('preview-a-text-ppm-palette','ppm-to-png','plain-swatch.ppm','Convert to PNG',None,(2,1),[(255,0,136,255),(0,255,119,255)]),
('preview-a-high-depth-binary-ppm-ramp','ppm-to-png','high-depth-ramp.ppm','Convert to PNG',None,(2,1),[(0,128,255,255),(255,64,0,255)]),
('remove-one-bright-scan-speck','png-point-defect-repair','bright-speck.png','Repair pixels','1,1',(3,3),[(20,40,60,255)]*9),
('rebuild-two-corner-pixels-in-one-pass','png-point-defect-repair','dark-corner.png','Repair pixels','0,0; 2,1',(3,2),[(16,32,48,255),(12,24,36,255),(90,90,90,255),(20,40,60,255),(40,80,120,255),(65,85,105,255)]),
]
with sync_playwright() as p, tempfile.TemporaryDirectory() as temp:
 invalid=Path(temp)/'private-b32-raster-token-invalid.bin';invalid.write_text('private-b32-raster-token-bad-data')
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':850}, is_mobile=width==360, has_touch=width==360,accept_downloads=True)
  requests=[]
  def capture(r):
   q=r.request
   requests.append((q.url,q.post_data or '',q.headers))
   return r.continue_() if q.url.startswith(origin+'/') else r.abort()
  ctx.route(re.compile('^https?://'),capture)
  page=ctx.new_page()
  for gs,tool,f,run,val,size,pixels in cases:
   assert page.goto(origin+'/utilities/guides/'+gs).ok
   page.wait_for_load_state('networkidle')
   href=page.get_by_role('link').filter(has_text='Open tool').first
   if not href.count(): href=page.locator('main a[href="/utilities/'+tool+'"]').first
   expect(href).to_have_attribute('href','/utilities/'+tool)
   asset=page.locator('main a[href="/samples/png-raster-b32/'+f+'"]').first
   expect(asset).to_be_visible()
   href.click()
   page.wait_for_url(origin+'/utilities/'+tool)
   page.wait_for_load_state('networkidle')
   picker=page.locator('input[type=file]').first
   choose=page.get_by_role('button',name=run,exact=True)
   download=page.get_by_role('button',name='Download PNG',exact=True)
   if val is None:
    picker.set_input_files(str(invalid))
    expect(choose).to_be_enabled()
    choose.click()
    expect(page.get_by_role('alert')).to_be_visible()
   picker.set_input_files(str(ROOT/f))
   expect(choose).to_be_enabled()
   if val:
    coords=page.get_by_label('Repair coordinates')
    coords.fill('999,999')
    coords.press('Tab')
    choose.click()
    expect(page.get_by_role('alert')).to_contain_text('in-bounds')
    coords.fill(val)
    coords.press('Tab')
    expect(coords).to_have_value(val)
   choose.click()
   expect(download).to_be_enabled(timeout=15000)
   expect(page.get_by_alt_text('Preview of the output PNG')).to_be_visible()
   with page.expect_download() as info: download.click()
   downloaded=Image.open(info.value.path())
   assert downloaded.format=='PNG' and downloaded.size==size
   assert list(downloaded.convert('RGBA').getdata())==pixels,(tool,f,list(downloaded.convert('RGBA').getdata()))
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   print('Passed',width,tool,f,flush=True)
  assert not any('private-b32-raster-token' in str(r) for r in requests)
  ctx.close()
 browser.close()
