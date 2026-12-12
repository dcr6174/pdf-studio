import io
import os
import runpy
import sys
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

verify=runpy.run_path(str(Path(__file__).with_name('office-b39-native-oracle.py')))['verify']
base=sys.argv[1].rstrip('/')
cases=[
 ('docx-compare-paragraphs','find-what-changed-in-a-library-opening-notice','library.zip','Compare paragraphs','Download text report',{}),
 ('docx-compare-paragraphs','check-a-telugu-club-agenda-for-a-deleted-item','agenda.zip','Compare paragraphs','Download text report',{}),
 ('xlsx-compare-rectangle-literals','compare-a-delivery-rectangle-without-exporting-other-cells','stock.zip','Compare cells','Download JSON report',{}),
 ('xlsx-compare-rectangle-literals','spot-a-dropped-leading-zero-and-a-removed-excel-label','membership.zip','Compare cells','Download JSON report',{'Cell rectangle':'A1:B2'}),
 ('pptx-set-slide-auto-advance','set-a-five-second-museum-welcome-slide','exhibit.pptx','Save slide timer','Download PowerPoint',{'Click advance':'Timer only'}),
 ('pptx-set-slide-auto-advance','remove-a-timer-from-a-question-and-answer-slide','questions.pptx','Save slide timer','Download PowerPoint',{'Slide number':'2','Advance after (ms)':'0'}),
]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox'])
 for width in [1366,360]:
  c=b.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  for i,(tool,guide,name,run,download,options) in enumerate(cases):
   p=c.new_page();requests=[];p.on('request',lambda r:requests.append((r.url,r.post_data_buffer,r.all_headers())))
   act=lambda obj:obj.tap() if width==360 else obj.click()
   p.goto(base+'/utilities/guides/'+guide,wait_until='networkidle')
   sample=p.locator('a[href="/samples/office-b39/'+name+'"]').first
   expect(sample).to_be_visible()
   response=c.request.get(base+sample.get_attribute('href'));assert response.ok
   source=response.body()
   act(p.locator('a[href="/utilities/'+tool+'"]').first)
   p.wait_for_url('**/utilities/'+tool);p.wait_for_load_state('networkidle')
   assert p.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
   assert p.locator('html').evaluate('(v)=>v.scrollWidth<=v.clientWidth+1')
   pick=p.locator('input[type=file]').first
   ext=Path(name).suffix
   is_pair=ext=='.zip'
   input_ext='.docx' if tool.startswith('docx') else '.xlsx' if is_pair else ext
   assert input_ext in pick.get_attribute('accept')
   sentinel='private-b39-office-sentinel'
   def choose(valid):
    items=[]
    if is_pair:
      with zipfile.ZipFile(io.BytesIO(source)) as z:
       for idx,n in enumerate(z.namelist()):
        items.append({'name':f'{sentinel}-{idx}{input_ext}','mimeType':'application/octet-stream','buffer':z.read(n) if valid else sentinel.encode()})
    else:items=[{'name':sentinel+ext,'mimeType':'application/octet-stream','buffer':source if valid else sentinel.encode()}]
    pick.set_input_files(items)
   go=p.get_by_role('button',name=run,exact=True);dl=p.get_by_role('button',name=download,exact=True)
   name_key=Path(name).stem
   proof_source=source if ext=='.pptx' else None
   if i in (0,2):
    act(p.get_by_role('button',name='Try sample',exact=True));expect(dl).to_be_enabled(timeout=20000)
    with p.expect_download() as demo:act(dl)
    verify(name_key,Path(demo.value.path()).read_bytes(),proof_source)
   choose(True)
   if is_pair:
    swap=p.get_by_role('button',name='Swap reference and candidate',exact=True)
    act(swap);act(swap)
   for label,value in options.items():
    el=p.get_by_label(label,exact=True)
    if el.evaluate('(v)=>v.tagName')=='SELECT':el.select_option(label=value)
    else:el.fill(value)
   act(go);expect(dl).to_be_enabled(timeout=20000)
   with p.expect_download() as result:act(dl)
   verify(name_key,Path(result.value.path()).read_bytes(),proof_source)
   choose(False);act(go)
   expect(p.get_by_role('alert').first).to_be_visible()
   expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   choose(True);act(go);expect(dl).to_be_enabled(timeout=20000)
   assert all(sentinel not in url+str(h)+str(data) for url,data,h in requests)
   assert not any(data for url,data,h in requests)
   p.close();print('OFFICE B39 PASS',width,guide,flush=True)
  c.close()
 b.close()
