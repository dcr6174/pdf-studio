import io,os,sys,re
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as E
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
assets=Path(__file__).resolve().parents[1]/'public/samples/office-b32'
cases=[
 ('docx-replace-literal-body-text','update-a-room-name-in-word-body-copy','room-handout.docx','Replace body text','Download Word',{'Find text':'Room Alpha','Replacement text':'Room Cedar'},'word/document.xml'),
 ('docx-replace-literal-body-text','replace-a-tag-literally-in-multilingual-word-copy','editor-copy.docx','Replace body text','Download Word',{'Find text':'<draft>','Replacement text':'Ready & approved'},'word/document.xml'),
 ('xlsx-freeze-worksheet-panes','keep-a-stock-header-visible-while-scrolling','stock-header.xlsx','Update worksheet view','Download Excel',{'Worksheet number':'1','Frozen rows':'1','Frozen columns':'0'},'xl/worksheets/sheet1.xml'),
 ('xlsx-freeze-worksheet-panes','freeze-heading-and-label-columns-on-a-visit-sheet','visit-review.xlsx','Update worksheet view','Download Excel',{'Worksheet number':'3','Frozen rows':'2','Frozen columns':'2'},'xl/worksheets/sheet3.xml'),
 ('pptx-set-slide-visibility','hide-an-appendix-without-removing-it-from-powerpoint','appendix.pptx','Update slide visibility','Download PowerPoint',{'Slide number':'2','Visibility':'hide'},'ppt/slides/slide2.xml'),
 ('pptx-set-slide-visibility','restore-a-hidden-slide-to-the-powerpoint-show-order','review-deck.pptx','Update slide visibility','Download PowerPoint',{'Slide number':'2','Visibility':'show'},'ppt/slides/slide2.xml')
]
def verify(name,out,source,edited):
 with ZipFile(io.BytesIO(out)) as z,ZipFile(io.BytesIO(source)) as src:
  assert z.testzip() is None and sorted(z.namelist())==sorted(src.namelist())
  for n in src.namelist():
   if n!=edited: assert z.read(n)==src.read(n),n
  part=E.fromstring(z.read(edited))
  if name.endswith('.docx'):
   d=Document(io.BytesIO(out))
   if name.startswith('room'):
    assert d.paragraphs[1].text=='Room Cedar opens. Room Cedar closes.' and d.paragraphs[1].runs[0].bold is True
    assert d.sections[0].header.paragraphs[0].text=='Room Alpha in the header'
   else:
    assert d.paragraphs[0].text=='配送 Ready & approved & 編集' and d.paragraphs[0].runs[0].italic is True
    assert d.tables[0].cell(0,0).text=='<draft> inside a table'
  elif name.endswith('.xlsx'):
   w=load_workbook(io.BytesIO(out))
   if name.startswith('stock'): assert w['Stock'].freeze_panes=='A2' and w['Stock']['C2'].value=='=B2+1'
   else: assert w['Visit list'].freeze_panes=='C3' and w['Internal'].sheet_state=='hidden' and w['Visit list']['C3'].value=='South'
  else:
   p=Presentation(io.BytesIO(out))
   assert len(p.slides)==3 and p.slides[1].shapes[0].text=='Detailed appendix'
   assert p.slides[1].notes_slide.notes_text_frame.text=='Presenter note retained'
   assert part.get('show')==('0' if name.startswith('appendix') else '1')
with sync_playwright() as pp:
 b=pp.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or os.environ.get('CHROMIUM'),headless=True,args=['--no-sandbox'])
 for width in [1366,360]:
  c=b.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else route.abort())
  for tool,guide,name,run,download,options,edited in cases:
   pa=c.new_page();observed=[];pa.on('request',lambda r:observed.append((r.url,r.post_data_buffer,r.all_headers())))
   pa.goto(base+'/utilities/guides/'+guide,wait_until='networkidle');pa.locator('a[href="/utilities/'+tool+'"]').first.click();pa.wait_for_url('**/utilities/'+tool)
   pa.wait_for_load_state('networkidle')
   assert pa.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
   pick=pa.locator('input[type=file]').first;source=(assets/name).read_bytes();sentinel='private-b32-office-sentinel'
   def choose(data): pick.set_input_files({'name':sentinel+'.'+name.split('.')[-1],'mimeType':'application/octet-stream','buffer':data})
   go=pa.get_by_role('button',name=run,exact=True);dl=pa.get_by_role('button',name=download,exact=True)
   choose(source)
   for label,v in options.items():
    field=pa.get_by_label(label,exact=True)
    if label=='Visibility':field.select_option(v)
    else: field.fill(v)
   go.click();expect(dl).to_be_enabled(timeout=20000)
   with pa.expect_download() as d:dl.click()
   verify(name,Path(d.value.path()).read_bytes(),source,edited)
   choose(sentinel.encode());go.click()
   expect(pa.get_by_role('alert').first).to_be_visible();expect(pa.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   choose(source);go.click();expect(dl).to_be_enabled(timeout=20000)
   assert all(sentinel not in u+str(h)+str(x) for u,x,h in observed)
   pa.close();print('Office',width,name,'pass',flush=True)
  c.close()
 b.close()
