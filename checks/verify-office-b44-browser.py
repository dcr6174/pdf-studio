"""Follow a worked guide to its live workspace and verify the native download."""
import os
import runpy
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

verify=runpy.run_path(str(Path(__file__).with_name('office-b44-native-oracle.py')))['verify']
base=sys.argv[1].rstrip('/')
cases=[
 ('docx-to-editable-odt','move-a-team-handoff-with-headings-and-list-items-to-writer','handoff.docx','Convert to ODT','Download ODT',{}),
 ('docx-to-editable-odt','keep-cafe-catalogue-text-editable-with-tabs-in-writer','catalogue.docx','Convert to ODT','Download ODT',{}),
 ('xlsx-to-editable-ods','move-visible-intake-sheets-to-calc-without-a-private-tab','intake.xlsx','Convert to ODS','Download ODS',{}),
 ('xlsx-to-editable-ods','keep-a-formula-looking-room-note-as-literal-calc-text','rooms.xlsx','Convert to ODS','Download ODS',{}),
 ('pptx-to-editable-odp','rebuild-a-meeting-deck-without-the-hidden-decision-slide','meeting.pptx','Convert to ODP','Download ODP',{}),
 ('pptx-to-editable-odp','rebuild-bilingual-training-slide-text-in-impress','training.pptx','Convert to ODP','Download ODP',{}),
]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox'])
 for width in (1366,360):
  c=browser.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  for i,(tool,guide,name,run,download,options) in enumerate(cases):
   p=c.new_page();requests=[]
   p.on('request',lambda r:requests.append((r.url,r.post_data_buffer)))
   def act(obj):
    return obj.tap() if width==360 else obj.click()
   p.goto(base+'/utilities/guides/'+guide,wait_until='networkidle')
   sample=p.locator('a[href="/samples/office-b44/'+name+'"]').first
   expect(sample).to_be_visible()
   source=bytes(p.evaluate('async (href)=>{const r=await fetch(href);if(!r.ok) throw Error(r.status);return [...new Uint8Array(await r.arrayBuffer())]}',sample.get_attribute('href')))
   act(p.locator('a[href="/utilities/'+tool+'"]').first)
   p.wait_for_url('**/utilities/'+tool);p.wait_for_load_state('networkidle')
   assert p.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
   assert p.locator('html').evaluate('(v)=>v.scrollWidth<=v.clientWidth+1')
   pick=p.locator('input[type=file]').first
   picker=p.locator('.everyday-file-picker')
   empty_picker_height=picker.bounding_box()['height']
   ext=Path(name).suffix
   assert ext in (pick.get_attribute('accept') or '')
   sentinel='private-b44-office-sentinel'
   def choose(valid):
    pick.set_input_files([{'name':sentinel+ext,'mimeType':'application/octet-stream','buffer':source if valid else sentinel.encode()}])
   go=p.get_by_role('button',name=run,exact=True);dl=p.get_by_role('button',name=download,exact=True)
   if i in (0,2,4):
    act(p.get_by_role('button',name='Try sample',exact=True));expect(dl).to_be_enabled(timeout=20000)
    with p.expect_download() as demo:act(dl)
    verify(name,Path(demo.value.path()).read_bytes(),source)
   choose(True)
   if width==360:
    button=picker.bounding_box()
    assert button['height']>=44 and button['height']<empty_picker_height-40,button
   for label,value in options.items():
    el=p.get_by_label(label,exact=True)
    if el.evaluate('(v)=>v.tagName')=='SELECT':el.select_option(label=value)
    else:el.fill(value)
   act(go);expect(dl).to_be_enabled(timeout=20000)
   with p.expect_download() as result:act(dl)
   verify(name,Path(result.value.path()).read_bytes(),source)
   choose(False)
   expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   act(go)
   expect(p.get_by_role('alert').first).to_be_visible()
   expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   choose(True);act(go);expect(dl).to_be_enabled(timeout=20000)
   assert all(sentinel not in url+str(data) for url,data in requests)
   assert not any(data for url,data in requests)
   p.close();print('OFFICE B44 PASS',width,guide,flush=True)
  c.close()
 browser.close()
