import io,os,sys
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as E
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
assets=Path(__file__).resolve().parents[1]/'public/samples'
cases=[
 ('docx-set-paragraph-page-break','start-the-room-details-on-a-separate-word-page','office-b32/room-handout.docx','Update paragraph','Download Word',{'Paragraph number':'2','Page break before':'on'},'word/document.xml'),
 ('docx-set-paragraph-page-break','explicitly-switch-off-a-word-paragraph-break','office-b32/editor-copy.docx','Update paragraph','Download Word',{'Paragraph number':'1','Page break before':'off'},'word/document.xml'),
 ('xlsx-set-worksheet-tab-color','color-code-a-stock-worksheet-tab','office-b32/stock-header.xlsx','Update tab color','Download Excel',{'Worksheet number':'1','Tab color (#RRGGBB or default)':'#287A49'},'xl/worksheets/sheet1.xml'),
 ('xlsx-set-worksheet-tab-color','reset-the-tab-color-of-a-visit-sheet','office-b33/colored-visit-tab.xlsx','Update tab color','Download Excel',{'Worksheet number':'3','Tab color (#RRGGBB or default)':'default'},'xl/worksheets/sheet3.xml'),
 ('pptx-reorder-slides','put-the-finish-slide-first-in-a-review-deck','office-b32/appendix.pptx','Reorder slides','Download PowerPoint',{'New order (original slide numbers)':'3, 1, 2'},'ppt/presentation.xml'),
 ('pptx-reorder-slides','move-a-hidden-appendix-to-the-end-of-powerpoint','office-b32/review-deck.pptx','Reorder slides','Download PowerPoint',{'New order (original slide numbers)':'1, 3, 2'},'ppt/presentation.xml')
]
def verify(name,out,source,edited):
 name=Path(name).name
 with ZipFile(io.BytesIO(out)) as z,ZipFile(io.BytesIO(source)) as src:
  assert z.testzip() is None and sorted(z.namelist())==sorted(src.namelist())
  for n in src.namelist():
   if n!=edited: assert z.read(n)==src.read(n),n
  part=E.fromstring(z.read(edited))
  if name.endswith('.docx'):
   d=Document(io.BytesIO(out));w='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
   assert part.findall('.//'+w+'pageBreakBefore')[0].get(w+'val')==('1' if name.startswith('room') else '0')
   if name.startswith('room'):
    assert d.paragraphs[1].text=='Room Alpha opens. Room Alpha closes.' and d.paragraphs[1].runs[0].bold is True
    assert d.sections[0].header.paragraphs[0].text=='Room Alpha in the header'
   else:
    assert d.paragraphs[0].text=='配送 <draft> & 編集' and d.paragraphs[0].runs[0].italic is True
    assert d.tables[0].cell(0,0).text=='<draft> inside a table'
  elif name.endswith('.xlsx'):
   wb=load_workbook(io.BytesIO(out))
   if name.startswith('stock'): assert wb['Stock'].sheet_properties.tabColor.rgb=='FF287A49' and wb['Stock']['C2'].value=='=B2+1'
   else: assert wb['Visit list'].sheet_properties.tabColor is None and wb['Internal'].sheet_state=='hidden'
  else:
   p=Presentation(io.BytesIO(out))
   actual=[slide.shapes[0].text for slide in p.slides]
   assert actual==(['Finish','Welcome','Detailed appendix'] if name.startswith('appendix') else ['Welcome','Finish','Detailed appendix'])
   assert p.slides[2].notes_slide.notes_text_frame.text=='Presenter note retained'
   assert p.slides[2]._element.get('show')==('1' if name.startswith('appendix') else '0')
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
   pick=pa.locator('input[type=file]').first;source=(assets/name).read_bytes();sentinel='private-b33-office-sentinel'
   def choose(data): pick.set_input_files({'name':sentinel+'.'+name.split('.')[-1],'mimeType':'application/octet-stream','buffer':data})
   go=pa.get_by_role('button',name=run,exact=True);dl=pa.get_by_role('button',name=download,exact=True)
   choose(source)
   for label,v in options.items():
    field=pa.get_by_label(label,exact=True)
    if label=='Page break before':field.select_option(v)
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
