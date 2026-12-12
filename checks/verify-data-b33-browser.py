import os, re, sys
from pathlib import Path
from playwright.sync_api import expect,sync_playwright
cases=[
 ('csv-promote-record-to-header','lift-the-header-from-a-stock-export','Promote header','Stock snapshot\nGenerated,fictional\nCode,Quantity,Notes\n0012,7,"blue, tall"\n',[('Header record number','3')],'Code,Quantity,Notes\n0012,7,"blue, tall"\n'),
 ('csv-promote-record-to-header','count-a-multiline-note-as-one-csv-record','Promote header','"Quarterly\nnotes"\r\n\r\nCode,Caption\r\n0005,"line a\nline b"\r\n',[('Header record number','2')],'Code,Caption\n0005,"line a\nline b"\n'),
 ('markdown-heading-inventory-csv','export-an-editorial-heading-inventory','Export headings','# Handbook\nIntro\n## Set up\n### Access, credentials\n## Publish\n',[],'Line,Level,Heading,Parent lines\n1,1,Handbook,""\n3,2,Set up,1\n4,3,"Access, credentials",1 > 3\n5,2,Publish,1\n'),
 ('markdown-heading-inventory-csv','skip-comment-and-fenced-example-headings','Export headings','---\ntitle: Draft\n---\n# 旅程\n<!--\n## Ignore this\n-->\n```md\n### Also ignore\n```\n### 東京 ###\n',[],'Line,Level,Heading,Parent lines\n4,1,旅程,""\n11,3,東京,4\n'),
 ('csv-weighted-mean-by-group','roll-up-service-scores-with-ticket-weights','Calculate weighted means','Team,Score,Tickets\nCity,70,1\nCity,100,3\nRemote,80,0\nRemote,90,0\n',[('Group header','Team'),('Value header','Score'),('Weight header','Tickets')],'Group,Records,Total weight,Weighted mean\nCity,2,4.000000,92.500000\nRemote,2,0.000000,""\n'),
 ('csv-weighted-mean-by-group','combine-signed-readings-with-fractional-weights','Calculate weighted means','Station,Change,Duration\n北,-1,0.1\n北,0,0.2\nSouth,-0.000001,1\nSouth,0,1\n',[('Group header','Station'),('Value header','Change'),('Weight header','Duration')],'Group,Records,Total weight,Weighted mean\n北,2,0.300000,-0.333333\nSouth,2,2.000000,-0.000001\n'),
]
origin=sys.argv[1]
marker='PVTB33-78599'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (1366,360):
  mobile=width==360
  ctx=b.new_context(viewport={'width':width,'height':820},is_mobile=mobile,has_touch=mobile,accept_downloads=True)
  reqs=[]
  def route(r):
   q=r.request
   reqs.append((q.url,q.method,q.post_data or '',str(q.headers)))
   return r.continue_() if q.url.startswith(origin+'/') else r.abort()
  ctx.route(re.compile(r'^https?://'),route)
  p=ctx.new_page()
  for i,(tool,guide,action,src,fields,out) in enumerate(cases):
   md=tool.startswith('markdown')
   assert p.goto(origin+'/utilities/guides/'+guide).ok
   link=p.locator('a[href="/utilities/'+tool+'"]').first
   expect(link).to_be_visible()
   link.tap() if mobile else link.click()
   p.wait_for_url(origin+'/utilities/'+tool)
   p.wait_for_load_state('networkidle')
   expect(p.get_by_role('button',name='Clear',exact=True)).to_be_enabled()
   field=p.get_by_label('Source Markdown' if md else 'Source CSV',exact=True)
   for label,value in fields:p.get_by_label(label,exact=True).fill(value)
   field.fill(marker)
   run=p.get_by_role('button',name=action,exact=True)
   run.tap() if mobile else run.click()
   expect(p.get_by_role('alert')).to_be_visible()
   assert p.get_by_role('button',name='Download CSV').count()==0
   if i%2:
    name='Load Markdown file' if md else 'Load CSV file'
    p.get_by_label(name,exact=True).set_input_files({'name':marker+('.md' if md else '.csv'),'mimeType':'text/plain','buffer':src.encode()})
    expect(field).to_have_value(src.replace('\r\n','\n'))
   else:field.fill(src)
   run.tap() if mobile else run.click()
   expect(p.get_by_label('Output',exact=True)).to_have_value(out)
   with p.expect_download() as d:
    l=p.get_by_role('button',name='Download CSV',exact=True)
    l.tap() if mobile else l.click()
   assert Path(d.value.path()).read_bytes()==out.encode()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   expect(p.locator('a[href="/utilities/guides/'+guide+'"]').first).to_be_visible()
   p.get_by_role('button',name='Clear',exact=True).click()
   expect(field).to_have_value('')
   assert not any(marker in str(q) for q in reqs)
   print('PASS',width,tool,guide,flush=True)
  ctx.close()
 b.close()
