import json, os, sys, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
guides=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {linkReviewB23Guides} from './lib/link-review-b23-guides.ts'; console.log(JSON.stringify(linkReviewB23Guides));"],text=True))
actions={'share-composer-link-maker':'Generate draft links','canonical-map-review':'Review canonical map','hreflang-return-link-check':'Check return links'}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  ctx=browser.new_context(viewport={'width':width,'height':850},has_touch=width<400,is_mobile=width<400,accept_downloads=True)
  seen=[]
  ctx.on('request',lambda r:seen.append((r.method,r.url,r.post_data)))
  page=ctx.new_page()
  for g in guides:
   slug=g['tool']; route='/utilities/'+slug; guide='/utilities/guides/'+g['slug']
   assert page.goto(origin+guide,timeout=50000).status==200
   expect(page.get_by_role('heading',name=g['title'],exact=True)).to_be_visible()
   page.locator('main a[href="'+route+'"]').first.click()
   page.wait_for_url(origin+route)
   entry=page.locator('#everyday-input')
   output=page.locator('#everyday-output')
   sample=page.get_by_role('button',name='Try sample',exact=True)
   sample.click()
   expect(output).not_to_have_value('',timeout=18000)
   entry.fill(g['input'])
   button=page.get_by_role('button',name=actions[slug],exact=True)
   button.click()
   expect(output).to_have_value(g['expected'])
   ext='txt' if slug=='share-composer-link-maker' else 'json'
   save=page.get_by_role('button',name='Download text' if ext=='txt' else 'Download JSON',exact=True)
   with page.expect_download() as ev: save.click()
   assert ev.value.suggested_filename=='pdf-studio-'+slug+'.'+ext
   assert Path(ev.value.path()).read_bytes()==g['expected'].encode()
   expect(page.locator('main a[href="'+guide+'"]').first).to_be_visible()
   entry.fill('B23-PRIVATE invalid link')
   button.click()
   expect(page.get_by_role('alert')).to_be_visible()
   expect(save).to_be_disabled()
   sample.click()
   expect(output).not_to_have_value('')
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(route,width)
   print('PASS',width,g['slug'],flush=True)
  assert not any(any(s in str(record) for s in ('evidence.invalid','B23-PRIVATE','docs.example','events.example','shop.example')) for record in seen),seen
  assert not any(method not in ('GET','HEAD','OPTIONS') and not url.endswith('/api/analytics') for method,url,_ in seen),seen
  ctx.close()
 browser.close()
