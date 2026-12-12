"""Build six native, synthetic Office fixtures."""
from pathlib import Path
from docx import Document
from openpyxl import Workbook
from pptx import Presentation
from pptx.oxml.xmlchemy import OxmlElement
out=Path(__file__).resolve().parents[1]/'public/samples/office-b42'
out.mkdir(parents=True,exist_ok=True)
for name,keep in [('heading.docx',False),('outline.docx',True)]:
 d=Document()
 d.add_paragraph('Workshop handout')
 p=d.add_paragraph('Bring these materials')
 p.paragraph_format.keep_with_next=keep
 p.paragraph_format.keep_together=True
 d.add_paragraph('A notebook and a pencil.')
 d.add_table(1,1).cell(0,0).text='Keep the appendix table.'
 d.sections[0].header.paragraphs[0].text='Original header'
 d.save(out/name)
for name,zoom in [('closeup.xlsx',100),('overview.xlsx',175)]:
 b=Workbook();b.active.title='Archive';b.active['A1']='Keep'
 s=b.create_sheet('Working view')
 s.sheet_view.zoomScale=zoom;s.sheet_view.zoomScaleNormal=zoom
 s.sheet_view.showGridLines=False;s.freeze_panes='B2';s.page_setup.scale=85
 s['A1']='Item count';s['B2']=0;s['C2']='=B2+2';s['D2']='0'
 b.create_sheet('Private').sheet_state='hidden';b.save(out/name)
for name,start in [('chapter.pptx',1),('appendix.pptx',18)]:
 p=Presentation()
 p.part._element.set('firstSlideNum',str(start))
 for title in ('Welcome','Field map','Appendix'):
  s=p.slides.add_slide(p.slide_layouts[1]);s.shapes.title.text=title
  s.notes_slide.notes_text_frame.text='Keep this note for '+title+'.'
  p_node=s.placeholders[1].text_frame.paragraphs[0]._p
  fld=OxmlElement('a:fld')
  fld.set('id','{EF042014-CC64-4B00-8AFF-FA02B8B5C170}');fld.set('type','slidenum')
  tx=OxmlElement('a:t');tx.text=str(start);fld.append(tx);p_node.append(fld)
 p.save(out/name)
