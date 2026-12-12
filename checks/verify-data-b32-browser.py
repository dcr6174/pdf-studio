"""Batch 32 data guide and download workflow checks against a served site."""
import json,os,re,subprocess,sys
from pathlib import Path
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
repo=Path(__file__).resolve().parent.parent
cases=json.loads(subprocess.check_output([os.environ.get('NODE','node'),'--experimental-strip-types','--input-type=module','-e',
 'import {dataB32Cases} from "./lib/data-b32-cases.ts"; console.log(JSON.stringify(dataB32Cases));'],cwd=repo,text=True))
labels={
 'json-three-way-merge':(['Base JSON','Left JSON','Right JSON'],'Merge snapshots','JSON'),
 'markdown-reference-to-inline':(['Source Markdown'],'Convert reference links','MD'),
 'csv-repair-duplicate-headers':(['Source CSV'],'Repair headers','CSV'),
}
marker='PRIVATE_B32_SENTINEL'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  mobile=width==360
  ctx=b.new_context(viewport={'width':width,'height':820},is_mobile=mobile,has_touch=mobile,accept_downloads=True,service_workers='block')
  seen=[]
  def route(r):
   q=r.request
   seen.append((q.method,q.url,q.post_data or '',str(q.headers)))
   return r.continue_() if q.url.startswith(origin+'/') else r.abort()
  ctx.route(re.compile(r'^https?://'),route)
  page=ctx.new_page()
  for i,c in enumerate(cases):
   seen.clear()
   given,action,ext=labels[c['tool']]
   assert page.goto(origin+'/utilities/guides/'+c['slug']).ok
   link=page.locator('a[href="/utilities/'+c['tool']+'"]').first
   if mobile: link.tap()
   else: link.click()
   page.wait_for_url(origin+'/utilities/'+c['tool'])
   page.wait_for_load_state('networkidle')
   run=page.get_by_role('button',name=action,exact=True)
   run.click()
   expect(page.get_by_role('alert')).to_contain_text('Enter input first')
   page.get_by_role('button',name='Use sample',exact=True).click()
   expect(page.get_by_role('alert')).to_have_count(0)
   page.get_by_role('button',name='Clear',exact=True).click()
   for j,label in enumerate(given):
    field=page.get_by_role('textbox',name=label,exact=True)
    expect(field).to_have_value('')
    if j==0 and i%2==0:
     page.get_by_label('Load '+label.lower()+' file',exact=True).set_input_files({'name':marker+'.'+ext.lower(),'mimeType':'text/plain','buffer':c['files'][j].encode()})
    else: field.fill(c['files'][j])
    expect(field).to_have_value(c['files'][j])
   if mobile: run.tap()
   else: run.press('Enter')
   label='Output' if c['download'] else 'Conflict paths'
   expect(page.get_by_role('textbox',name=label,exact=True)).to_have_value(c['output'])
   if c['download']:
    with page.expect_download() as d: page.get_by_role('button',name='Download '+ext,exact=True).click()
    f=Path(d.value.path())
    assert f.read_bytes()==c['output'].encode()
   else: expect(page.get_by_role('button',name=re.compile('^Download'))).to_have_count(0)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if not os.environ.get('DATA_B32_STANDALONE'):
    expect(page.locator('a[href="/utilities/guides/'+c['slug']+'"]').first).to_be_visible()
   page.get_by_role('textbox',name=given[0],exact=True).fill(chr(34)+marker)
   expect(page.get_by_role('region',name='Result')).to_have_count(0)
   run.click()
   expect(page.get_by_role('alert')).to_be_visible()
   page.get_by_role('button',name='Clear',exact=True).click()
   expect(page.get_by_role('alert')).to_have_count(0)
   for method,url,body,headers in seen:
    assert all(marker not in x and 'https://example.test/' not in x for x in (url,body,headers)),(method,url)
    if not url.startswith(origin+'/'):
     assert method=='GET' and not body and re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js(?:\?client=ca-pub-\d+)?',url),(method,url)
   print('PASS',width,c['slug'],flush=True)
  ctx.close()
 b.close()
