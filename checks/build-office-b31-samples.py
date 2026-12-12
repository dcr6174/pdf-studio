from pathlib import Path
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
from openpyxl import Workbook
from pptx import Presentation
from pptx.util import Inches
from PIL import Image

out=Path(__file__).resolve().parents[1]/'public/samples/office-b31'
out.mkdir(parents=True,exist_ok=True)
(out/'stock-codes.csv').write_bytes(b'SKU,Count\r\n0012,5\r\n0034,9\r\n')
(out/'editor-copy.csv').write_text('Language,Copy\n日本語,"Line one\nLine two"\nTest,=1+2\n',encoding='utf-8')
def fixzip(buf,path,patch={}):
 with ZipFile(buf) as src,ZipFile(path,'w',ZIP_DEFLATED) as dst:
  for n in src.namelist():
   i=ZipInfo(n,(2026,1,1,0,0,0));i.compress_type=ZIP_DEFLATED
   b=src.read(n)
   if n in patch:b=patch[n](b)
   dst.writestr(i,b)
def book(mode):
 w=Workbook();a=w.active
 if mode==0:
  a.title='Totals';a.append(['Total','Stocked']);a.append(['=4*7',True])
  b=w.create_sheet('Breakdown');b['C2']=7.5
  h=w.create_sheet('Internal');h.sheet_state='veryHidden';h['A1']='HiddenMarker'
 else:
  a.title='Résumé';a.append(['City','Quote']);a.append(['東京','Test, "quoted"'])
  w.create_sheet('Empty')
 w.properties.created=w.properties.modified=__import__('datetime').datetime(2026,1,1)
 b=BytesIO();w.save(b)
 fixzip(b,out/('shift-report.xlsx' if mode==0 else 'meeting-workbook.xlsx'),
        {'xl/worksheets/sheet1.xml':lambda data:data.replace(b'<f>4*7</f><v></v>',b'<f>4*7</f><v>28</v>')} if mode==0 else {})
def deck(mode):
 p=Presentation()
 first=p.slides.add_slide(p.slide_layouts[6])
 first.shapes.add_textbox(Inches(1),Inches(1),Inches(5),Inches(1)).text='Public slide title'
 tf=first.notes_slide.notes_text_frame
 tf.text='Presenter draft\nPrivate-style example'
 if mode:
  first.shapes.add_picture(BytesIO(picture()),Inches(1),Inches(2))
  second=p.slides.add_slide(p.slide_layouts[6]);second._element.set('show','0')
  second.notes_slide.notes_text_frame.text='Hidden slide instruction'
  extra=second.notes_slide.shapes.add_textbox if hasattr(second.notes_slide.shapes,'add_textbox') else None
  if extra:extra(Inches(1),Inches(2),Inches(2),Inches(1)).text='Non-body shape retained'
 else:
  p.slides.add_slide(p.slide_layouts[6])
 p.core_properties.title='Example title retained'
 b=BytesIO();p.save(b)
 fixzip(b,out/('media-and-hidden-notes.pptx' if mode else 'speaker-draft.pptx'))
def picture():
 b=BytesIO();Image.new('RGB',(3,2),(110,65,175)).save(b,'PNG');return b.getvalue()
book(0);book(1);deck(0);deck(1)
