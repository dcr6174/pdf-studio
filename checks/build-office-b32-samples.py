from pathlib import Path
from docx import Document
from openpyxl import Workbook
from pptx import Presentation
from pptx.util import Inches
import base64,io
from zipfile import ZipFile,ZIP_DEFLATED
P=Path('public/samples/office-b32'); P.mkdir(parents=True,exist_ok=True)
d=Document();d.add_heading('Workshop schedule',0);d.add_paragraph('Room Alpha opens. Room Alpha closes.').runs[0].bold=True
d.sections[0].header.paragraphs[0].text='Room Alpha in the header';d.save(P/'room-handout.docx')
d=Document();d.add_paragraph('配送 <draft> & 編集').runs[0].italic=True
d.add_table(rows=1,cols=1).cell(0,0).text='<draft> inside a table';d.save(P/'editor-copy.docx')
w=Workbook();s=w.active;s.title='Stock';s.append(['Desk','Count']);s.append(['A12',4]);s['C2']='=B2+1';w.create_sheet('History').append(['Keep me']);w.save(P/'stock-header.xlsx')
w=Workbook();w.active.title='Index';h=w.create_sheet('Internal');h.sheet_state='hidden'
s=w.create_sheet('Visit list');s['A1']='Site';s['C3']='South';s.freeze_panes='B2';w.save(P/'visit-review.xlsx')
for name,flag in [('appendix.pptx','1'),('review-deck.pptx','0')]:
 deck=Presentation()
 for title in ('Welcome','Detailed appendix','Finish'):
  slide=deck.slides.add_slide(deck.slide_layouts[6])
  slide.shapes.add_textbox(Inches(1),Inches(1),Inches(5),Inches(0.5)).text=title
 deck.slides[1]._element.set('show',flag)
 deck.slides[1].notes_slide.notes_text_frame.text='Presenter note retained'
 deck.save(P/name)
# Built-in Word demo uses only its three defined parts; workbook and slide
# demos reuse already shipped ZIP samples instead of duplicating client bytes.
office='http://schemas.openxmlformats.org'
buf=io.BytesIO()
with ZipFile(buf,'w',ZIP_DEFLATED) as zip:
 zip.writestr('[Content_Types].xml','<Types xmlns="'+office+'/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
 zip.writestr('_rels/.rels','<Relationships xmlns="'+office+'/package/2006/relationships"><Relationship Id="rId1" Type="'+office+'/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
 zip.writestr('word/document.xml','<w:document xmlns:w="'+office+'/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Room Alpha opens. Room Alpha closes.</w:t></w:r></w:p><w:sectPr/></w:body></w:document>')
blob=base64.b64encode(buf.getvalue()).decode()
Path('lib/office-b32-samples.ts').write_text(f"export const officeB32Docx=()=>[new File([Uint8Array.from(atob('{blob}'),c=>c.charCodeAt(0))],'room-example.docx',{{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}})];\n")
