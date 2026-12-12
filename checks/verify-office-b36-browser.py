import os
import runpy
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

verify=runpy.run_path(str(Path(__file__).with_name('office-b36-output-oracle.py')))['verify']
base=sys.argv[1].rstrip('/')
cases=[
 ('ods-typed-to-xlsx','move-a-two-tab-market-register-from-calc-to-excel','market.ods','Create Excel workbook','Download Excel',{}),
 ('ods-typed-to-xlsx','keep-lab-sample-labels-literal-in-an-excel-copy','lab.ods','Create Excel workbook','Download Excel',{}),
 ('odp-text-to-pptx','reuse-impress-handover-text-in-an-editable-powerpoint-deck','handover.odp','Create PowerPoint','Download PowerPoint',{}),
 ('odp-text-to-pptx','share-orientation-slides-without-hidden-slides-or-notes','orient.odp','Create PowerPoint','Download PowerPoint',{}),
 ('odt-to-editable-docx','move-a-bilingual-writer-welcome-note-to-word','welcome.odt','Create Word document','Download Word',{}),
 ('odt-to-editable-docx','reuse-a-nested-writer-packing-checklist-in-word','packing.odt','Create Word document','Download Word',{}),
]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox'])
 for width in [1366,360]:
  c=b.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  for i,(tool,guide,name,run,download,options) in enumerate(cases):
   p=c.new_page();requests=[];p.on('request',lambda r:requests.append((r.url,r.post_data_buffer,r.all_headers())))
   p.goto(base+'/utilities/guides/'+guide,wait_until='networkidle')
   sample=p.locator('a[href="/samples/office-b36/'+name+'"]').first
   expect(sample).to_be_visible()
   response=c.request.get(base+sample.get_attribute('href'));assert response.ok
   source=response.body()
   p.locator('a[href="/utilities/'+tool+'"]').first.click()
   p.wait_for_url('**/utilities/'+tool);p.wait_for_load_state('networkidle')
   assert p.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
   assert p.locator('html').evaluate('(v)=>v.scrollWidth<=v.clientWidth+1')
   pick=p.locator('input[type=file]').first
   ext=Path(name).suffix
   assert ext in pick.get_attribute('accept')
   sentinel='private-b36-office-sentinel'
   def choose(data):pick.set_input_files({'name':sentinel+ext,'mimeType':'application/octet-stream','buffer':data})
   go=p.get_by_role('button',name=run,exact=True);dl=p.get_by_role('button',name=download,exact=True)
   if i%2==0:
    p.get_by_role('button',name='Try sample',exact=True).click();expect(dl).to_be_enabled(timeout=20000)
    with p.expect_download() as demo:dl.click()
    verify(Path(name).stem,Path(demo.value.path()).read_bytes())
   choose(source)
   for label,value in options.items():
    el=p.get_by_label(label,exact=True)
    if el.evaluate('(v)=>v.tagName')=='SELECT':el.select_option(label=value)
    else:el.fill(value)
   go.click();expect(dl).to_be_enabled(timeout=20000)
   with p.expect_download() as result:dl.click()
   verify(Path(name).stem,Path(result.value.path()).read_bytes())
   choose(sentinel.encode());go.click()
   expect(p.get_by_role('alert').first).to_be_visible()
   expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   choose(source);go.click();expect(dl).to_be_enabled(timeout=20000)
   assert all(sentinel not in url+str(h)+str(data) for url,data,h in requests)
   assert not any(data for url,data,h in requests), [(url, len(data or b'')) for url,data,h in requests if data]
   p.close();print('OFFICE B36 PASS',width,guide,flush=True)
  c.close()
 b.close()
