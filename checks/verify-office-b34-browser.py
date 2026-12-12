import io,os,sys
from pathlib import Path
from zipfile import ZipFile
from docx import Document
from docx.oxml.ns import qn
from openpyxl import load_workbook
from pptx import Presentation
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
cases=[
 ('docx-set-table-repeat-header','repeat-the-two-label-rows-in-a-word-training-handout','training-handout.docx','Set header rows','Download Word',{'Table number':'1','Header rows':'2'},'word/document.xml'),
 ('docx-set-table-repeat-header','remove-repeat-flags-from-an-imported-word-ledger','supplier-ledger.docx','Set header rows','Download Word',{'Table number':'1','Header rows':'0'},'word/document.xml'),
 ('xlsx-set-print-margins','leave-binding-space-on-one-excel-monthly-report','monthly-report.xlsx','Update print margins','Download Excel',{'Worksheet number':'1','Left (inches or keep)':'1.25','Right (inches or keep)':'0.40'},'xl/worksheets/sheet1.xml'),
 ('xlsx-set-print-margins','make-header-and-footer-room-in-an-excel-packing-sheet','packing-review.xlsx','Update print margins','Download Excel',{'Worksheet number':'2','Left (inches or keep)':'keep','Right (inches or keep)':'keep','Top (inches or keep)':'0.55','Bottom (inches or keep)':'0.65','Header (inches or keep)':'0.20','Footer (inches or keep)':'0.25'},'xl/worksheets/sheet2.xml'),
 ('pptx-set-picture-alt-text','describe-a-reservoir-graphic-with-no-powerpoint-alt-text','reservoir-proof.pptx','Set picture description','Download PowerPoint',{'Slide number':'1','Direct picture number':'1','Picture description':'Reservoir rises from 40% to 65%.'},'ppt/slides/slide1.xml'),
 ('pptx-set-picture-alt-text','replace-a-generic-powerpoint-picture-caption-with-telugu','quarterly-proof.pptx','Set picture description','Download PowerPoint',{'Slide number':'2','Direct picture number':'2','Picture description':'Q2 & Q3 comparison: “తేడా”'},'ppt/slides/slide2.xml'),
]
def verify(name,out,source,edited):
 with ZipFile(io.BytesIO(out)) as z,ZipFile(io.BytesIO(source)) as src:
  assert z.testzip() is None and sorted(z.namelist())==sorted(src.namelist())
  for n in src.namelist():
   if n!=edited: assert z.read(n)==src.read(n),n
 if name.endswith('.docx'):
  original=Document(io.BytesIO(source))
  d=Document(io.BytesIO(out))
  assert [r._tr.get_or_add_trPr().find(qn('w:tblHeader')) is not None for r in d.tables[0].rows]==([True,True,False] if name.startswith('training') else [False,False,False])
  assert d.tables[0].rows[2]._tr.get_or_add_trPr().find(qn('w:cantSplit')) is not None
  rows=lambda t:[tuple(c.text for c in r.cells) for r in t.rows]
  assert all(rows(i)==rows(j) for i,j in zip(original.tables,d.tables))
  assert original.tables[1]._tbl.xml==d.tables[1]._tbl.xml
  assert d.sections[0].header.paragraphs[0].text=='Example materials only'
 elif name.endswith('.xlsx'):
  wb=load_workbook(io.BytesIO(out))
  if name.startswith('monthly'):
   sheet=wb['Monthly'];expected=[1.25,.4,.75,.75,.3,.3]
   assert sheet['A1'].value=='=1+2' and '$A$1:$D$9' in sheet.print_area
  else:
   sheet=wb['Packing'];expected=[.7,.7,.55,.65,.2,.25]
   assert sheet['A1'].value=='00102' and wb['Never edit'].sheet_state=='hidden'
  assert [getattr(sheet.page_margins,k) for k in ('left','right','top','bottom','header','footer')]==expected
 else:
  p=Presentation(io.BytesIO(out))
  slide,pic=(0,0) if name.startswith('reservoir') else (1,1)
  attrs=p.slides[slide].shapes[pic]._pic.nvPicPr.cNvPr
  assert attrs.get('descr')==('Reservoir rises from 40% to 65%.' if pic==0 else 'Q2 & Q3 comparison: “తేడా”')
  assert attrs.get('title')==f'Chart {slide+1}-{pic+1}'
  assert p.slides[slide].shapes[1-pic]._pic.nvPicPr.cNvPr.get('descr')==f'Old caption {slide+1}-{2-pic}'
  assert p.slides[slide].notes_slide.notes_text_frame.text==f'Unchanged presenter note {slide+1}'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox'])
 for width in [1366,360]:
  c=b.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  for i,(tool,guide,name,run,download,options,edited) in enumerate(cases):
   p=c.new_page();seen=[];p.on('request',lambda r:seen.append((r.url,r.post_data_buffer,r.all_headers())))
   p.goto(base+'/utilities/guides/'+guide,wait_until='networkidle')
   sample=p.locator('a[href="/samples/office-b34/'+name+'"]').first
   expect(sample).to_be_visible()
   response=c.request.get(base+sample.get_attribute('href'))
   assert response.ok
   source=response.body()
   p.locator('a[href="/utilities/'+tool+'"]').first.click()
   p.wait_for_url('**/utilities/'+tool);p.wait_for_load_state('networkidle')
   assert p.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
   assert p.locator('html').evaluate('(v)=>v.scrollWidth<=v.clientWidth+1')
   pick=p.locator('input[type=file]').first
   sentinel='private-b34-office-sentinel'
   def choose(data):pick.set_input_files({'name':sentinel+'.'+name.split('.')[-1],'mimeType':'application/octet-stream','buffer':data})
   go=p.get_by_role('button',name=run,exact=True);dl=p.get_by_role('button',name=download,exact=True)
   if i%2==0:
    p.get_by_role('button',name='Try sample',exact=True).click();expect(dl).to_be_enabled(timeout=20000)
    with p.expect_download() as demo:dl.click()
    verify(name,Path(demo.value.path()).read_bytes(),source,edited)
   choose(source)
   for label,value in options.items():p.get_by_label(label,exact=True).fill(value)
   go.click();expect(dl).to_be_enabled(timeout=20000)
   with p.expect_download() as result:dl.click()
   verify(name,Path(result.value.path()).read_bytes(),source,edited)
   choose(sentinel.encode());go.click()
   expect(p.get_by_role('alert').first).to_be_visible()
   expect(p.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   choose(source);go.click();expect(dl).to_be_enabled(timeout=20000)
   assert all(sentinel not in u+str(h)+str(x) and options.get('Picture description','absent-sentinel-string') not in u+str(h)+str(x) for u,x,h in seen)
   p.close();print('PASS',width,guide,flush=True)
  c.close()
 b.close()
