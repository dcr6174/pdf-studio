import io
import os
import runpy
import sys
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

verify=runpy.run_path(str(Path(__file__).with_name('office-b38-native-oracle.py')))['verify']
base=sys.argv[1].rstrip('/')
cases=[
 ('docx-combine-editable-bodies','build-an-editable-two-shift-handover','handover.zip','Combine documents','Download Word',{}),
 ('docx-combine-editable-bodies','assemble-a-three-part-bilingual-club-notice','club.zip','Combine documents','Download Word',{'Document boundaries':'Continue on the same page'}),
 ('xlsx-expand-merged-labels-csv','flatten-a-merged-enrolment-heading-for-csv-import','enrolment.xlsx','Expand labels and export CSV','Download CSV',{}),
 ('xlsx-expand-merged-labels-csv','carry-a-vertical-supply-label-into-each-csv-record','supplies.xlsx','Expand labels and export CSV','Download CSV',{'Cell rectangle':'A1:C2'}),
 ('pptx-replace-presenter-notes','write-a-two-line-opening-cue-on-slide-one','orientation.pptx','Save presenter notes','Download PowerPoint',{'New presenter notes':'Welcome the group.\nPause for questions.'}),
 ('pptx-replace-presenter-notes','replace-only-the-closing-notes-in-a-bilingual-briefing','briefing.pptx','Save presenter notes','Download PowerPoint',{'Slide number':'3','New presenter notes':'ధన్యవాదాలు\nShare A & B after the meeting.'}),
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
   sample=p.locator('a[href="/samples/office-b38/'+name+'"]').first
   expect(sample).to_be_visible()
   response=c.request.get(base+sample.get_attribute('href'));assert response.ok
   source=response.body()
   act(p.locator('a[href="/utilities/'+tool+'"]').first)
   p.wait_for_url('**/utilities/'+tool);p.wait_for_load_state('networkidle')
   assert p.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
   assert p.locator('html').evaluate('(v)=>v.scrollWidth<=v.clientWidth+1')
   pick=p.locator('input[type=file]').first
   ext=Path(name).suffix
   is_word=ext=='.zip'
   assert ('.docx' if is_word else ext) in pick.get_attribute('accept')
   sentinel='private-b38-office-sentinel'
   def choose(valid):
    items=[]
    if is_word:
      with zipfile.ZipFile(io.BytesIO(source)) as z:
       for idx,n in enumerate(z.namelist()):
        items.append({'name':f'{sentinel}-{idx}.docx','mimeType':'application/octet-stream','buffer':z.read(n) if valid else sentinel.encode()})
    else:items=[{'name':sentinel+ext,'mimeType':'application/octet-stream','buffer':source if valid else sentinel.encode()}]
    pick.set_input_files(items)
   go=p.get_by_role('button',name=run,exact=True);dl=p.get_by_role('button',name=download,exact=True)
   name_key=Path(name).stem
   proof_source=source if ext=='.pptx' else None
   if i%2==0:
    act(p.get_by_role('button',name='Try sample',exact=True));expect(dl).to_be_enabled(timeout=20000)
    with p.expect_download() as demo:act(dl)
    verify(name_key,Path(demo.value.path()).read_bytes(),proof_source)
   choose(True)
   if is_word:
    act(p.get_by_role('button',name='Move document 2 earlier'));act(p.get_by_role('button',name='Move document 1 later'))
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
   p.close();print('OFFICE B38 PASS',width,guide,flush=True)
  c.close()
 b.close()
