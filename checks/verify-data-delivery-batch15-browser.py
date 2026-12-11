import json, os, sys, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
guides=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {dataDeliveryBatch15Guides} from './lib/data-delivery-batch15-guides.ts'; console.log(JSON.stringify(dataDeliveryBatch15Guides));"],text=True))
controls={
 'csv-lookup-enrichment':('Append lookup fields','CSV','csv','key-no-lookup-hit\ncanary,1,2'),
 'csv-spreadsheet-formula-audit':('Check formula-like cells','JSON','csv','cell\n"unclosed'),
 'json-array-to-json-lines':('Convert to JSON Lines','JSONL','json','{"not":"array"}'),
}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':850},has_touch=width<400,is_mobile=width<400,accept_downloads=True)
  page=ctx.new_page()
  seen=[]
  page.on('request',lambda r:seen.append((r.method,r.url,r.post_data or '')))
  for g in guides:
   slug=g['tool']; action,fmt,extension,bad=controls[slug]
   route='/utilities/'+slug; guide='/utilities/guides/'+g['slug']
   assert page.goto(origin+guide,timeout=50000).status==200
   page.locator('main a[href="'+route+'"]').first.click()
   page.wait_for_url(origin+route)
   entry=page.locator('#everyday-input'); output=page.locator('#everyday-output')
   page.get_by_role('button',name='Try sample',exact=True).click()
   expect(output).not_to_have_value('')
   source=g['input']
   picker=page.locator('.everyday-editor input[type=file]').last
   if slug=='csv-lookup-enrichment':
    envelope=json.loads(source);source=envelope['source']
    page.get_by_role('textbox',name='Key headers (comma-separated)').fill(envelope['keys'])
    page.locator('.everyday-editor input[type=file]').first.set_input_files({'name':'B15-private-lookup.csv','mimeType':'text/csv','buffer':envelope['reference'].encode()})
    expect(page.locator('#everyday-reference')).to_have_value(envelope['reference'])
   picker.set_input_files({'name':'B15-private-source.'+extension,'mimeType':'text/plain','buffer':source.encode()})
   expect(entry).to_have_value(source)
   btn=page.get_by_role('button',name=action,exact=True)
   btn.click()
   expect(output).to_have_value(g['expected'].replace('\r\n','\n'))
   save=page.get_by_role('button',name='Download '+fmt,exact=True)
   with page.expect_download() as ev:save.click()
   assert ev.value.suggested_filename=='pdf-studio-'+slug+'.'+fmt.lower()
   assert Path(ev.value.path()).read_bytes()==g['expected'].encode()
   expect(page.locator('main a[href="'+guide+'"]').first).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(route,width)
   entry.fill(bad); expect(output).to_have_value('');btn.click()
   expect(page.get_by_role('alert')).to_be_visible();expect(save).to_be_disabled()
   picker.set_input_files({'name':'B15-private-bad.'+extension,'mimeType':'text/plain','buffer':b'B15-NO-UPLOAD-\xff'})
   expect(page.get_by_role('alert')).to_contain_text('not UTF-8');expect(save).to_be_disabled()
   page.get_by_role('button',name='Try sample',exact=True).click();expect(output).not_to_have_value('')
   print('PASS',width,g['slug'],flush=True)
  assert not any(any(s in str(entry) for s in ('B15-private-','B15-NO-UPLOAD','9007199254740993','key-no-lookup-hit')) for entry in seen),seen
  assert not any(m not in ('GET','HEAD','OPTIONS') and not u.endswith('/api/analytics') for m,u,_ in seen),seen
  ctx.close()
 browser.close()
