"""Test six real guide links and exact results against BASE/BASE_URL using CHROMIUM/CHROMIUM_PATH."""
import json, os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
base=(os.getenv('BASE') or os.getenv('BASE_URL') or 'http://127.0.0.1:8787').rstrip('/')
chrome=os.getenv('CHROMIUM') or os.getenv('CHROMIUM_PATH')
l='css-container-query-builder'
f='significant-figures-rounding'
s='line-segment-intersection'
coords=('A x','A y','B x','B y','C x','C y','D x','D y')
def points(*v):return dict(zip(coords,map(str,v)))
cases=[
 (l,'keep-a-sidebar-card-narrow-on-wide-screens','Build layout',{'Starting columns':'1','First breakpoint (px)':'480','Columns at first breakpoint':'2','Gap (px)':'12'},[(479,1),(480,2)]),
 (l,'fit-a-gallery-across-two-container-breakpoints','Build layout',{'Starting columns':'2','First breakpoint (px)':'360','Columns at first breakpoint':'3','Second breakpoint (px, optional)':'720','Columns at second breakpoint (optional)':'4','Gap (px)':'16'},[(359,2),(360,3),(719,3),(720,4)]),
 (f,'preserve-three-figures-when-rounding-crosses-a-power-of-ten','Round number',{'Decimal number':'0.009995','Significant figures':'3'},'1.00e-2'),
 (f,'round-a-negative-measurement-at-an-even-tie','Round number',{'Decimal number':'-12.450','Significant figures':'3'},'-1.24e+1'),
 (s,'locate-the-exact-fractional-crossing-of-two-segments','Check intersection',points(0,0,4,4,0,3,5,0),{'point':{'x':'15/8','y':'15/8'}}),
 (s,'find-a-shared-run-between-collinear-segments','Check intersection',points(0,0,6,0,4,0,9,0),{'overlap':[{'x':'4','y':'0'},{'x':'6','y':'0'}]}),
]
def verify_downloaded_css(context, css, vector, gap):
 oracle=context.new_page()
 try:
  oracle.set_content('<div class="cq-shell"><div class="cq-grid"><span>proof</span></div></div>')
  oracle.add_style_tag(content=css)
  for width,col in vector:
   oracle.locator('.cq-shell').evaluate('(e,w)=>e.style.width=w+"px"',width)
   assert oracle.locator('.cq-grid').evaluate('e=>getComputedStyle(e).gridTemplateColumns.split(" ").length')==col
  assert oracle.locator('.cq-grid').evaluate('e=>getComputedStyle(e).gap')==gap+'px'
 finally:
  oracle.close()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
 for viewport in (1366,360):
  context=browser.new_context(viewport={'width':viewport,'height':840},has_touch=viewport==360,is_mobile=viewport==360,accept_downloads=True,service_workers='block')
  seen=[]
  context.on('request',lambda r:seen.append((r.url,r.post_data or '',r.headers)))
  context.route('**/*',lambda route:route.continue_() if urlsplit(route.request.url).netloc==urlsplit(base).netloc else route.abort())
  tab=context.new_page()
  tab.set_default_timeout(9000)
  for slug,guide,submit,inputs,wanted in cases:
   toolpath='/utilities/'+slug
   guidepath='/utilities/guides/'+guide
   assert tab.goto(base+guidepath,wait_until='domcontentloaded').ok
   tab.locator(f'a[href="{toolpath}"],a[href="{base+toolpath}"]').first.click()
   expect(tab).to_have_url(base+toolpath)
   tab.wait_for_load_state('networkidle')
   tool=tab.locator('.practical-b31')
   expect(tool.get_by_role('heading',level=1)).to_be_visible()
   expect(tab.locator(f'a[href="{guidepath}"],a[href="{base+guidepath}"]').first).to_be_attached()
   label=next(iter(inputs))
   marker='B31P'+str(viewport)
   tool.get_by_label(label,exact=True).fill(marker)
   expect(tool.get_by_label(label,exact=True)).to_have_value(marker)
   tool.get_by_role('button',name=submit,exact=True).click()
   expect(tool.get_by_role('alert')).to_be_visible()
   for key,v in inputs.items():tool.get_by_label(key,exact=True).fill(v)
   tool.get_by_role('button',name=submit,exact=True).click()
   expect(tool.get_by_role('alert')).to_have_count(0)
   if slug==l:
    for width,col in wanted:
     tool.get_by_label('Preview container width',exact=False).fill(str(width))
     expect(tool.get_by_role('status')).to_have_text(f'{width}px container: {col} '+('column' if col==1 else 'columns'))
     assert tool.locator('.p31-preview-grid').evaluate('el=>getComputedStyle(el).gridTemplateColumns.split(" ").length')==col
   with tab.expect_download() as dl:
    tool.get_by_role('button',name='Download CSS' if slug==l else 'Download JSON',exact=True).click()
   assert dl.value.suggested_filename.startswith('pdf-studio-')
   with open(dl.value.path(),encoding='utf8') as output:
    if slug==l:
     css=output.read()
     assert css==tool.get_by_label('Generated CSS',exact=True).input_value()
     assert '@container card-layout' in css
     verify_downloaded_css(context,css,wanted,inputs['Gap (px)'])
    elif slug==f:assert json.load(output)['rounded']==wanted
    else:
     decoded=json.load(output)
     assert all(decoded[k]==v for k,v in wanted.items())
     expect(tool.get_by_role('img',name='Approximate plot of the two line segments')).to_be_visible()
   assert tab.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   tool.get_by_role('button',name='Clear',exact=True).click()
   expect(tool.get_by_role('status')).to_have_count(0)
   expect(tool.get_by_label(label,exact=True)).to_have_value('')
   assert all(marker not in url+body+json.dumps(headers) for url,body,headers in seen)
   print(f'B31 {viewport} {guide} passed',flush=True)
  context.close()
 browser.close()
