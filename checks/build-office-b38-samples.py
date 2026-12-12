"""Generate synthetic Office B38 inputs; no user document data."""
from pathlib import Path
import io
import zipfile
from xml.sax.saxutils import escape
from openpyxl import Workbook
from pptx import Presentation
from pptx.util import Inches

root=Path(__file__).resolve().parents[1]
dst=root/'public/samples/office-b38'
dst.mkdir(parents=True,exist_ok=True)
w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
def archive(path,records):
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=8) as f:
        for name,data in records.items():
            z=zipfile.ZipInfo(name,date_time=(2026,12,12,0,0,0));z.compress_type=zipfile.ZIP_DEFLATED
            f.writestr(z,data)
def doc(rows):
    body=''.join('<w:p>'+('<w:pPr><w:pStyle w:val="Heading2"/></w:pPr>' if ishead else '')+'<w:r><w:t>'+escape(s)+'</w:t></w:r></w:p>' for ishead,s in rows)
    out=io.BytesIO()
    archive(out,{'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      'word/document.xml':f'<w:document xmlns:w="{w}"><w:body>{body}<w:sectPr/></w:body></w:document>'})
    return out.getvalue()

archive(dst/'handover.zip',{'01-day.docx':doc([(True,'Day inventory'),(False,'Four sealed trays.')]),'02-night.docx':doc([(True,'Night checks'),(False,'Verify west cabinet.')])})
archive(dst/'club.zip',{'01-notice.docx':doc([(True,'సమావేశం'),(False,'Bring one notebook.')]),'02-room.docx':doc([(False,'Meet in Room B.')]),'03-wrap.docx':doc([(True,'Wrap-up'),(False,'Return the key at 17:00.')])})
for name,groups,label in [('enrolment','horizontal','Morning, lab'),('supplies','vertical','@Items')]:
 b=Workbook();s=b.active;s.title='Local table';b.create_sheet('Excluded')['A1']='NOT IN OUTPUT'
 if groups=='horizontal':
    s['B2']=label;s.merge_cells('B2:C2');s['D2']='Room'
    s['B3']='Adults';s['C3']='Children';s['D3']=True
    s['B4']=15;s['C4']=4;s['D4']='Hall 1'
 else:
    s['A1']=label;s.merge_cells('A1:A2');s['B1']=-4;s['C1']='సభ్యత్వం';s['B2']=5;s['C2']=False
 s['H8']='OFF RANGE'
 b.save(dst/(name+'.xlsx'))
for name in ('orientation','briefing'):
 p=Presentation()
 for n in range(1,4):
    slide=p.slides.add_slide(p.slide_layouts[6]);shape=slide.shapes.add_textbox(Inches(.5), Inches(.5), Inches(6), Inches(1))
    shape.text_frame.text=f'Visible slide text {n}'
    slide.notes_slide.notes_text_frame.text=f'Old speaker prompt {n}'
 p.core_properties.title=name.title()
 p.save(dst/(name+'.pptx'))
