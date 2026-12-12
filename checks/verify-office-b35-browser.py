import os
import runpy
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

verify=runpy.run_path(str(Path(__file__).with_name('office-b35-output-oracle.py')))['verify']
base=sys.argv[1].rstrip('/')
cases=[
 ('odt-text-to-pdf','print-a-writer-rehearsal-agenda-as-selectable-text','rehearsal.odt','Create PDF','Download PDF',{}),
 ('odt-text-to-pdf','make-a-wide-numbered-writer-packing-checklist','cartons.odt','Create PDF','Download PDF',{'Paper size':'Letter','Orientation':'Landscape','Margin (points)':'64','Lists':'Numbers'}),
 ('docx-chapters-to-epub','give-a-volunteer-booklet-a-chapter-menu','volunteer.docx','Create EPUB','Download EPUB',{'Book title':'Volunteer Notes','Language':'en'}),
 ('docx-chapters-to-epub','preserve-telugu-in-a-reflowable-word-booklet','bilingual.docx','Create EPUB','Download EPUB',{'Book title':'Reading & cues','Language':'te-IN'}),
 ('pptx-to-word-handout','make-an-audience-handout-without-private-presenter-notes','audience.pptx','Create Word handout','Download Word',{}),
 ('pptx-to-word-handout','pair-a-trainers-note-with-the-right-slide-in-word','trainer.pptx','Create Word handout','Download Word',{'Handout mode':'Include speaker notes'}),
]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox'])
 for width in [1366,360]:
  c=b.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  for i,(tool,guide,name,run,download,options) in enumerate(cases):
   p=c.new_page();requests=[];p.on('request',lambda r:requests.append((r.url,r.post_data_buffer,r.all_headers())))
   p.goto(base+'/utilities/guides/'+guide,wait_until='networkidle')
   sample=p.locator('a[href="/samples/office-b35/'+name+'"]').first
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
   sentinel='private-b35-office-sentinel'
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
   assert all(sentinel not in url+str(h)+str(data) and options.get('Book title','absent-sentinel') not in url+str(h)+str(data) for url,data,h in requests)
   p.close();print('OFFICE B35 PASS',width,guide,flush=True)
  c.close()
 b.close()
