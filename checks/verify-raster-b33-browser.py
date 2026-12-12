import os,re,sys,tempfile
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from PIL import Image
from playwright.sync_api import sync_playwright,expect

origin=sys.argv[1].rstrip('/')
root=Path(__file__).resolve().parents[1]/'public/samples/png-raster-b33'
cases=[
 ('recover-two-toolbar-icon-sizes-from-an-ico','ico-extract-png-frames','toolbar-color.ico','Extract PNG frames',[('icon-01-16x16.png',16,(220,20,60,255)),('icon-02-32x32.png',32,(30,144,255,255))]),
 ('preserve-alpha-in-a-large-embedded-icon','ico-extract-png-frames','large-alpha.ico','Extract PNG frames',[('icon-01-256x256.png',256,(12,45,100,128))]),
 ('preview-big-endian-grayscale-tiff-with-original-tones','uncompressed-tiff-to-png','white-is-zero.tif','Convert to PNG',[(255,255,255,255),(191,191,191,255),(63,63,63,255),(0,0,0,255)]),
 ('turn-a-two-strip-rgb-proof-into-a-browser-png','uncompressed-tiff-to-png','rgb-proof.tiff','Convert to PNG',[(51,102,153,255),(208,128,16,255),(0,250,90,255),(80,40,220,255)]),
 ('lift-a-soft-badge-from-two-solid-mattes','png-recover-matte-alpha','soft-badge','Recover transparency',[(199,100,0,128),(0,0,0,0)]),
 ('recover-mixed-opacity-glass-and-solid-artwork','png-recover-matte-alpha','glass-icon','Recover transparency',[(20,30,40,255),(0,128,255,64),(235,118,39,195),(0,0,0,0)]),
]
with sync_playwright() as p,tempfile.TemporaryDirectory() as temp:
 private='B33raster_PRIVATE_MARKER'
 bad=Path(temp)/(private+'.bin')
 bad.write_text(private)
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':850},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
  requests=[]
  def capture(route):
   req=route.request
   requests.append((req.url,req.post_data or '',req.headers))
   return route.continue_() if req.url.startswith(origin+'/') else route.abort()
  ctx.route(re.compile('^https?://'),capture)
  page=ctx.new_page()
  for guide,tool,file,button,pixels in cases:
   assert page.goto(origin+'/utilities/guides/'+guide).ok
   page.wait_for_load_state('networkidle')
   href=page.locator('main a[href="/utilities/'+tool+'"]').first
   expect(href).to_be_visible()
   matte=tool=='png-recover-matte-alpha'
   ico=tool=='ico-extract-png-frames'
   sample=file+'-pair.zip' if matte else file
   expect(page.locator('main a[href="/samples/png-raster-b33/'+sample+'"]').first).to_be_visible()
   href.click()
   page.wait_for_url(origin+'/utilities/'+tool)
   page.wait_for_load_state('networkidle')
   run=page.get_by_role('button',name=button,exact=True)
   if matte:
    black,white=page.get_by_label('Black matte PNG',exact=True),page.get_by_label('White matte PNG',exact=True)
    black.set_input_files(root/(file+'-white.png'));white.set_input_files(root/(file+'-black.png'))
    run.click()
    expect(page.get_by_role('alert')).to_contain_text('does not match')
    black.set_input_files(root/(file+'-black.png'));white.set_input_files(root/(file+'-white.png'))
   else:
    picker=page.locator('input[type=file]').first
    picker.set_input_files(bad)
    run.click()
    expect(page.get_by_role('alert')).to_be_visible()
    picker.set_input_files(root/file)
   run.click()
   download=page.get_by_role('button',name='Download ZIP' if ico else 'Download PNG',exact=True)
   expect(download).to_be_enabled(timeout=15000)
   if not ico: expect(page.get_by_alt_text('Preview of the output PNG')).to_be_visible()
   with page.expect_download() as info: download.click()
   path=info.value.path()
   if ico:
    raw=(root/file).read_bytes()
    with ZipFile(path) as bundle:
     assert bundle.testzip() is None and bundle.namelist()==[x[0] for x in pixels]
     for i,(name,side,rgba) in enumerate(pixels):
      pos=6+16*i
      count=int.from_bytes(raw[pos+8:pos+12],'little')
      start=int.from_bytes(raw[pos+12:pos+16],'little')
      png=bundle.read(name)
      assert png==raw[start:start+count]
      im=Image.open(BytesIO(png))
      assert im.size==(side,side) and set(im.convert('RGBA').getdata())=={rgba}
   else:
    im=Image.open(path)
    assert im.format=='PNG' and im.size==(2,len(pixels)//2)
    assert list(im.convert('RGBA').getdata())==pixels,(file,list(im.convert('RGBA').getdata()))
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   print('Passed',width,guide,flush=True)
  assert not any(private in str(r) for r in requests)
  ctx.close()
 browser.close()
