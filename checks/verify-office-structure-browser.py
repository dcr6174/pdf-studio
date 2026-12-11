"""Check real Office guide JSON and recovery against the local Worker."""
import os,re,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

origin=sys.argv[1].rstrip('/')
guides=json.loads(Path("lib/office-structure-guides.ts").read_text().split('=',1)[1].rsplit(' as const;',1)[0])
labels={'pptx-section-inventory':'Map deck sections','xlsx-print-break-inventory':'Audit print breaks','docx-section-header-footer-map':'Map header and footer references'}
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for width in (1366,360):
    ctx=browser.new_context(viewport={'width':width,'height':800},has_touch=width<400,is_mobile=width<400,accept_downloads=True)
    ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
    page=ctx.new_page()
    seen=[]
    page.on('request',lambda r:seen.append((r.url,r.post_data)))
    for g in guides:
      route=origin+'/utilities/'+g['tool']
      g_route=origin+'/utilities/guides/'+g['slug']
      g_resp=page.goto(g_route,timeout=45000)
      assert g_resp.status==200
      expect(page.get_by_role('heading',name=g['title'],exact=True)).to_be_visible()
      with page.expect_download() as source:
        page.locator('main a[download][href="'+g['sampleAsset']+'"]').click()
      payload=Path(source.value.path()).read_bytes()
      assert payload==Path('public'+g['sampleAsset']).read_bytes()
      page.locator('main a[href="/utilities/'+g['tool']+'"]').first.click()
      page.wait_for_url(route)
      page.get_by_role('button',name='Try sample',exact=True).click()
      expect(page.locator('#file-utility-output')).not_to_have_value('',timeout=18000)
      button=page.get_by_role('button',name=labels[g['tool']],exact=True)
      ext=g['sampleAsset'].rsplit('.',1)[-1]
      page.locator('input[type=file]').set_input_files({'name':'DO-NOT-EGRESS-sample.'+ext,'mimeType':'application/octet-stream','buffer':payload})
      button.click(timeout=12000)
      expect(page.locator('#file-utility-output')).to_have_value(g['expected'],timeout=16000)
      with page.expect_download() as ev:
        page.get_by_role('button',name='Download JSON report',exact=True).click()
      assert ev.value.suggested_filename.endswith('.json')
      report=Path(ev.value.path()).read_text()
      assert report==g['expected']
      assert not any(piece in report for piece in ('PRIVATE-SECTION','PRIVATE-SHEET','PRIVATE-CELL','PRIVATE-HEADER','PRIVATE-FOOTER'))
      expect(page.locator('main a[href="/utilities/guides/'+g['slug']+'"]').first).to_be_visible()
      assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(route,width)
      page.locator('input[type=file]').set_input_files({'name':'DO-NOT-EGRESS-'+g['sampleAsset'].rsplit('.',1)[-1],'mimeType':'application/octet-stream','buffer':b'PRIVATE-TEST-BAD-INPUT'})
      expect(page.locator('#file-utility-output')).to_have_value('')
      button.click()
      expect(page.get_by_role('alert')).to_be_visible()
      page.get_by_role('button',name=re.compile('Try (a )?sample',re.I)).click()
      expect(page.locator('#file-utility-output')).not_to_have_value('',timeout=16000)
      assert not any('DO-NOT-EGRESS-' in str(x) or 'PRIVATE-TEST-BAD-INPUT' in str(x) or any(k in str(x) for k in ('PRIVATE-SECTION','PRIVATE-SHEET','PRIVATE-CELL','PRIVATE-HEADER','PRIVATE-FOOTER')) for x in seen),seen
      print('PASS',width,g['slug'],flush=True)
    ctx.close()
  browser.close()
