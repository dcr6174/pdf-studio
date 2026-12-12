"""Generate original synthetic Office specimens for the six worked examples."""
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZIP_DEFLATED
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from openpyxl import Workbook
from pptx import Presentation

out=Path(__file__).resolve().parents[1]/'public/samples/office-b40'
out.mkdir(parents=True,exist_ok=True)

def word(name,clear=False):
 d=Document()
 d.add_heading('Climate field notebook' if not clear else 'పుస్తక సమీక్ష',0)
 d.add_paragraph('Log sampling elevations before midday.')
 d.add_section()
 d.add_paragraph('Explain how the station readings were normalized.')
 d.sections[0].header.paragraphs[0].text='Field notes'
 for i,section in enumerate(d.sections):
  if clear or i==1:
   number=OxmlElement('w:lnNumType')
   number.set(qn('w:countBy'),'2' if i==0 else '4')
   number.set(qn('w:distance'),'240')
   number.set(qn('w:start'),'1')
   number.set(qn('w:restart'),'newPage')
   section._sectPr.insert_element_before(number,'w:cols')
 d.save(out/name)

def excel(name,show):
 book=Workbook(); book.active.title='Intake'
 book.active['A1']='Archive this worksheet unchanged'
 sheet=book.create_sheet('Report')
 sheet.sheet_view.showGridLines=show
 sheet.sheet_view.showRowColHeaders=False
 sheet.sheet_view.zoomScale=90
 sheet.print_options.gridLines=True
 sheet.freeze_panes='B2'
 sheet['A1']='Service capacity'
 sheet['B2']=12
 sheet['C2']='=B2*2'
 book.create_sheet('Internal').sheet_state='hidden'
 book.save(out/name)

def ppt(name,existing):
 p=Presentation()
 for title in ('Atrium welcome','Local exhibits'):
  s=p.slides.add_slide(p.slide_layouts[1]);s.shapes.title.text=title
  s.notes_slide.notes_text_frame.text='Keep this speaker reminder.'
 ns={'p':'http://schemas.openxmlformats.org/presentationml/2006/main'}
 ET.register_namespace('p',ns['p']);ET.register_namespace('a','http://schemas.openxmlformats.org/drawingml/2006/main')
 with TemporaryDirectory() as d:
  src=Path(d)/'input.pptx'; p.save(src)
  with ZipFile(src) as a,ZipFile(out/name,'w',compression=ZIP_DEFLATED) as z:
   for item in a.infolist():
    data=a.read(item)
    if existing and item.filename=='ppt/presProps.xml':
     root=ET.fromstring(data)
     show=ET.Element('{'+ns['p']+'}showPr',{'loop':'1','useTimings':'0','showNarration':'0'})
     ET.SubElement(show,'{'+ns['p']+'}present')
     ET.SubElement(show,'{'+ns['p']+'}sldAll')
     root.insert(0,show);data=ET.tostring(root,encoding='utf-8')
    z.writestr(item,data)

word('manuscript.docx');word('review-copy.docx',True)
excel('dashboard.xlsx',True);excel('audit-workbook.xlsx',False)
ppt('open-day.pptx',False);ppt('speaker-deck.pptx',True)
