import json, os, sys, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/') if len(sys.argv)>1 else os.environ['PDF_TEST_ORIGIN'].rstrip('/')
guides=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {textLayoutB18Guides} from './lib/text-layout-b18-guides.ts'; console.log(JSON.stringify(textLayoutB18Guides));"],text=True))
names={g['tool']:('Limit blank runs' if g['tool']=='limit-blank-line-runs' else 'Run audit') for g in guides}
formats={slug:(('Download text','.txt') if slug=='limit-blank-line-runs' else ('Download JSON','.json')) for slug in names}
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for width in (1366,360):
    ctx=browser.new_context(viewport={'width':width,'height':800},has_touch=width<400,is_mobile=width<400,accept_downloads=True)
    page=ctx.new_page()
    seen=[]
    page.on('request',lambda r:seen.append((r.url,r.post_data)))
    for g in guides:
      slug=g['tool']; download_name, suffix=formats[slug]
      route=origin+'/utilities/'+slug
      gpath='/utilities/guides/'+g['slug']
      resp=page.goto(origin+gpath,timeout=50000)
      assert resp.status==200
      source_bytes=g['input'].encode()
      if 'sampleAsset' in g:
        with page.expect_download() as sample:
          page.locator('main a[download][href="'+g['sampleAsset']+'"]').click()
        source_bytes=Path(sample.value.path()).read_bytes()
        assert source_bytes==g['input'].encode()
      page.locator('main a[href="/utilities/'+slug+'"]').first.click()
      page.wait_for_url(route)
      page.get_by_role('button',name='Try sample',exact=True).click()
      expect(page.locator('#everyday-output')).not_to_have_value('',timeout=18000)
      expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://pdf-studio.in/utilities/'+slug)
      entry=page.locator('#everyday-input')
      page.locator('.everyday-editor input[type=file]').set_input_files({'name':'PNOEGRESS-fixture.txt','mimeType':'text/plain','buffer':source_bytes})
      expect(page.get_by_role('button',name=names[slug],exact=True)).to_be_enabled()
      button=page.get_by_role('button',name=names[slug],exact=True)
      button.click()
      expect(page.locator('#everyday-output')).to_have_value(g['expected'].replace('\r\n','\n').replace('\r','\n'),timeout=16000)
      download=page.get_by_role('button',name=download_name,exact=True)
      with page.expect_download() as ev: download.click()
      assert ev.value.suggested_filename=='pdf-studio-'+slug+suffix
      assert Path(ev.value.path()).read_bytes()==g['expected'].encode()
      expect(page.locator('main a[href="/utilities/guides/'+g['slug']+'"]').first).to_be_visible()
      assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(route,width)
      entry.fill('Changed locally after export')
      expect(page.locator('#everyday-output')).to_have_value('')
      expect(download).to_be_disabled()
      page.locator('.everyday-editor input[type=file]').set_input_files({'name':'PNOEGRESS-fixture.txt','mimeType':'text/plain','buffer':b'PRIVATE-NO-UPLOAD-\xff'})
      expect(page.get_by_role('alert')).to_contain_text('not UTF-8')
      expect(download).to_be_disabled()
      page.get_by_role('button',name='Try sample',exact=True).click()
      expect(page.locator('#everyday-output')).not_to_have_value('')
      g_resp=page.goto(origin+'/utilities/guides/'+g['slug'],wait_until='domcontentloaded')
      assert g_resp.status==200
      expect(page.get_by_role('heading',name=g['title'],exact=True)).to_be_visible()
      assert page.locator('a[href="/utilities/'+slug+'"]').count()>0
      print('PASS',width,g['slug'],flush=True)
    assert not any('PNOEGRESS-fixture' in str(entry) or 'PRIVATE-NO-UPLOAD' in str(entry) or 'evidence.invalid/not-requested' in str(entry) for entry in seen), seen
    ctx.close()
  browser.close()
