import io,os,sys,csv,json,re
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as X
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1].rstrip('/')
assets=Path(__file__).resolve().parents[1]/'public/samples/office-b31'
w='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
cases=[
 ('csv-to-word-table','make-an-editable-stock-table-in-word','stock-codes.csv','Create Word table','Download Word table'),
 ('csv-to-word-table','preserve-a-multiline-copy-cell-in-word','editor-copy.csv','Create Word table','Download Word table'),
 ('xlsx-visible-sheets-zip','export-visible-shift-workbook-sheets-together','shift-report.xlsx','Export visible sheets','Download CSV ZIP'),
 ('xlsx-visible-sheets-zip','keep-empty-sheets-in-a-numbered-csv-handoff','meeting-workbook.xlsx','Export visible sheets','Download CSV ZIP'),
 ('pptx-clear-speaker-note-text','clear-draft-speaker-text-but-keep-the-slides','speaker-draft.pptx','Clear speaker notes','Download PowerPoint'),
 ('pptx-clear-speaker-note-text','clear-hidden-slide-notes-and-keep-pictures','media-and-hidden-notes.pptx','Clear speaker notes','Download PowerPoint')]
def verify(name,out,source):
 with ZipFile(io.BytesIO(out)) as z:
  assert z.testzip() is None
  if name.endswith('.csv'):
   d=X.fromstring(z.read('word/document.xml'));rows=d.findall('.//'+w+'tr')
   def val(c): return [''.join(t.text or '' for t in p.iter(w+'t')) for p in c.findall(w+'p')]
   grid=[[val(c) for c in row.findall(w+'tc')] for row in rows]
   assert len(grid)==3 and rows[0].find(w+'trPr/'+w+'tblHeader') is not None
   assert grid==([[['SKU'],['Count']],[['0012'],['5']],[['0034'],['9']]] if name.startswith('stock') else [[['Language'],['Copy']],[['日本語'],['Line one','Line two']],[['Test'],['=1+2']]])
   assert not any(d.iter(w+'instrText'))
  elif name.endswith('.xlsx'):
   m=json.loads(z.read('sheets.json'));a=list(csv.reader(io.StringIO(z.read('sheet-01.csv').decode())))
   if name.startswith('shift'):
    assert a==[['Total','Stocked'],['28','TRUE']] and [s['sheet'] for s in m['sheets']]==['Totals','Breakdown'] and m['hiddenSheetsOmitted']==1
    assert z.read('sheet-02.csv')==b',,\r\n,,7.5\r\n'
   else:
    assert a==[['City','Quote'],['東京','Test, "quoted"']] and m['sheets'][0]['sheet']=='Résumé' and m['sheets'][1]['empty'] and not z.read('sheet-02.csv')
  else:
   with ZipFile(io.BytesIO(source)) as src:
    assert set(z.namelist())==set(src.namelist());notes=[]
    for n in src.namelist():
     if re.fullmatch(r'ppt/notesSlides/notesSlide\d+\.xml',n):
      t=z.read(n).decode();assert not re.search(r'Presenter draft|Private-style example|Hidden slide instruction',t);X.fromstring(t);notes.append(n)
     else: assert z.read(n)==src.read(n),n
    assert len(notes)==(1 if name.startswith('speaker') else 2)
    if len(notes)==2: assert X.fromstring(z.read('ppt/slides/slide2.xml')).attrib.get('show')=='0' and any(n.startswith('ppt/media/') for n in src.namelist())
with sync_playwright() as pp:
 b=pp.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or os.environ.get('CHROMIUM'),headless=True,args=['--no-sandbox'])
 for width in [1366,360]:
  c=b.new_context(viewport={'width':width,'height':830},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
  c.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else route.abort())
  for tool,guide,name,run,download in cases:
   pa=c.new_page();observed=[];pa.on('request',lambda r:observed.append((r.url,r.post_data_buffer,r.all_headers())))
   pa.goto(base+'/utilities/guides/'+guide,wait_until='networkidle');pa.locator('a[href="/utilities/'+tool+'"]').first.click();pa.wait_for_url('**/utilities/'+tool)
   assert pa.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
   pick=pa.locator('input[type=file]').first;source=(assets/name).read_bytes();sentinel='private-b31-office-sentinel'
   def choose(data):pick.set_input_files({'name':sentinel+'.'+name.split('.')[-1],'mimeType':'application/octet-stream','buffer':data})
   go=pa.get_by_role('button',name=run,exact=True);dl=pa.get_by_role('button',name=download,exact=True)
   choose(source);expect(go).to_be_enabled();go.click();expect(dl).to_be_enabled(timeout=20000)
   with pa.expect_download() as d:dl.click()
   verify(name,Path(d.value.path()).read_bytes(),source)
   choose(b'dup,dup\nX,Y' if name.endswith('.csv') else sentinel.encode());go.click()
   expect(pa.get_by_role('alert').first).to_be_visible();expect(pa.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
   choose(source);go.click();expect(dl).to_be_enabled(timeout=20000)
   assert all(sentinel not in u+str(h)+str(x) for u,x,h in observed)
   pa.close();print('Office',width,name,'pass',flush=True)
  c.close()
 b.close()
