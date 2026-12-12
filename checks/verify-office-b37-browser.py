import os
import runpy
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

verify=runpy.run_path(str(Path(__file__).with_name('office-b37-output-oracle.py')))['verify']
base=sys.argv[1].rstrip('/')
cases=[
 ('pptx-replace-slide-literal-text','relabel-a-training-slide-without-editing-the-rest','relabel.pptx','Replace text','Download PowerPoint',{}),
 ('pptx-replace-slide-literal-text','rename-a-modules-repeated-labels-on-one-visible-slide','module.pptx','Replace text','Download PowerPoint',{'Slide number':'2','Find text':'Module 7','Replacement text':'Topic B'}),
 ('docx-remove-legacy-comments','make-a-training-copy-without-legacy-review-comments','review.docx','Remove legacy comments','Download Word',{}),
 ('docx-remove-legacy-comments','keep-bilingual-word-text-and-a-table-without-review-comments','committee.docx','Remove legacy comments','Download Word',{}),
 ('xlsx-export-rectangle-values','share-just-a-warehouse-block-with-its-stored-types','warehouse.xlsx','Export selection','Download Excel',{}),
 ('xlsx-export-rectangle-values','isolate-bilingual-lab-labels-in-a-new-workbook','lab.xlsx','Export selection','Download Excel',{'Worksheet number':'2','Cell rectangle':'C3:E4'}),
]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox'])
 for width in [1366,360]:
  c=b.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  for i,(tool,guide,name,run,download,options) in enumerate(cases):
   p=c.new_page();requests=[];p.on('request',lambda r:requests.append((r.url,r.post_data_buffer,r.all_headers())))
   p.goto(base+'/utilities/guides/'+guide,wait_until='networkidle')
   sample=p.locator('a[href="/samples/office-b37/'+name+'"]').first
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
   sentinel='private-b37-office-sentinel'
   def choose(data):pick.set_input_files({'name':sentinel+ext,'mimeType':'application/octet-stream','buffer':data})
   go=p.get_by_role('button',name=run,exact=True);dl=p.get_by_role('button',name=download,exact=True)
   if i%2==0:
    p.get_by_role('button',name='Try sample',exact=True).click();expect(dl).to_be_enabled(timeout=20000)
    with p.expect_download() as demo:dl.click()
    verify(name,Path(demo.value.path()).read_bytes())
   choose(source)
   for label,value in options.items():
    el=p.get_by_label(label,exact=True)
    if el.evaluate('(v)=>v.tagName')=='SELECT':el.select_option(label=value)
    else:el.fill(value)
   go.click();expect(dl).to_be_enabled(timeout=20000)
   with p.expect_download() as result:dl.click()
   verify(name,Path(result.value.path()).read_bytes())
   choose(sentinel.encode());go.click()
   expect(p.get_by_role('alert').first).to_be_visible()
   expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   choose(source);go.click();expect(dl).to_be_enabled(timeout=20000)
   assert all(sentinel not in url+str(h)+str(data) for url,data,h in requests)
   assert not any(data for url,data,h in requests), [(url, len(data or b'')) for url,data,h in requests if data]
   p.close();print('OFFICE B37 PASS',width,guide,flush=True)
  c.close()
 b.close()
