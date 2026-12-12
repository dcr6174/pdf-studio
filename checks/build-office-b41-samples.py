"""Build original, synthetic sources for the six Office B41 guides."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
from xml.etree import ElementTree as E
from docx import Document
from openpyxl import Workbook
from pptx import Presentation

out=Path(__file__).resolve().parents[1]/'public/samples/office-b41'
out.mkdir(parents=True,exist_ok=True)
def word(name,review):
 d=Document()
 d.add_heading('Series notes' if review else 'Conference abstract',0)
 d.add_paragraph('Draft flow spans more than one line on a narrow page.')
 d.add_table(1,1).cell(0,0).text='Keep the appendix table.'
 d.add_paragraph('Continue with the closing example.')
 if review:d.paragraphs[1].paragraph_format.widow_control=False
 d.paragraphs[1].paragraph_format.space_after=76200
 d.sections[0].header.paragraphs[0].text='Editorial fixture'
 d.save(out/name)
def excel(name,show):
 b=Workbook();b.active.title='Archive';b.active['A1']='Keep'
 sheet=b.create_sheet('Working view');sheet.sheet_view.showZeros=show
 sheet.sheet_view.showGridLines=False;sheet.freeze_panes='B2'
 sheet['A1']='Open items';sheet['B2']=0;sheet['C2']='=B2+2';sheet['D2']='0'
 b.create_sheet('Private').sheet_state='hidden';b.save(out/name)
def slides(name,existing):
 p=Presentation()
 for title in ('Welcome','Field map','Findings','Appendix'):
  slide=p.slides.add_slide(p.slide_layouts[1]);slide.shapes.title.text=title
  slide.notes_slide.notes_text_frame.text='Keep this note for '+title+'.'
 ns='http://schemas.openxmlformats.org/presentationml/2006/main';E.register_namespace('p',ns)
 tag=lambda n:'{'+ns+'}'+n
 if not existing:p.save(out/name);return
 with TemporaryDirectory() as d:
  raw=Path(d)/'slides.pptx';p.save(raw)
  with ZipFile(raw) as z,ZipFile(out/name,'w',compression=ZIP_DEFLATED) as dst:
   for part in z.infolist():
    data=z.read(part)
    if part.filename=='ppt/presProps.xml':
     root=E.fromstring(data);show=E.Element(tag('showPr'),{'loop':'1','useTimings':'0'})
     E.SubElement(show,tag('present'));E.SubElement(show,tag('sldRg'),{'st':'2','end':'3'})
     root.insert(0,show);data=E.tostring(root,encoding='utf-8')
    dst.writestr(part,data)
word('abstract.docx',False);word('series.docx',True)
excel('dashboard.xlsx',True);excel('reconciliation.xlsx',False)
slides('briefing.pptx',False);slides('workshop.pptx',True)
