import io,os,sys
from PIL import Image
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
asset=io.BytesIO();Image.new('RGB',(33,33),(160,120,80)).save(asset,format='PNG')
tools=[
 ('image-vignette','Photo Vignette','Apply vignette',[(16,16,(160,120,80)),(0,0,(64,48,32)),(16,0,(112,84,56))]),
 ('image-invert','Invert Image Colors','Invert colors',[(16,16,(95,135,175))]),
 ('image-grayscale','Grayscale','Create grayscale images',[(16,16,(126,126,126))]),
 ('image-posterize','Posterize Image','Posterize images',[(16,16,(170,85,85))]),
]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for width in (360,1366):
  c=b.new_context(viewport={'width':width,'height':880},is_mobile=width<500,has_touch=width<500,accept_downloads=True,service_workers='block')
  out=[]
  def guard(r):
   out.append((r.request.url,r.request.method,r.request.post_data_buffer))
   r.continue_() if r.request.url.startswith(base+'/') else r.abort()
  c.route('**/*',guard)
  x=c.new_page()
  for slug,heading,button,positions in tools:
   assert x.goto(base+'/lab/'+slug,wait_until='domcontentloaded',timeout=60000).status==200
   expect(x.get_by_role('heading',name=heading,exact=True,level=2).first).to_be_visible()
   apply=x.get_by_role('button',name=button,exact=True)
   choose=x.get_by_role('button',name='Choose images',exact=True).last
   x.wait_for_function("() => Array.from(document.querySelectorAll('input[type=file][multiple]')).some(el=>Object.keys(el).some(k=>k.startsWith('__reactProps$')))",timeout=30000)
   with x.expect_file_chooser(timeout=12000) as choice:
    choose.click()
   choice.value.set_files({'name':'fictional-swatch.png','mimeType':'image/png','buffer':asset.getvalue()})
   expect(apply).to_be_enabled(timeout=20000)
   apply.click()
   link=x.get_by_role('link',name='Download PNG',exact=False).first
   expect(link).to_be_visible(timeout=20000)
   with x.expect_download() as dl:link.click()
   with Image.open(dl.value.path()) as result:
    assert result.size==(33,33)
    im=result.convert('RGB')
    for px,py,color in positions:assert im.getpixel((px,py))==color,(slug,px,py,im.getpixel((px,py)),color)
   print('Existing image match:',heading,width,'actual PNG dimensions and colors verified',flush=True)
  assert all(method=='GET' and data is None and 'fictional-swatch' not in url for url,method,data in out)
  c.close()
 b.close()
