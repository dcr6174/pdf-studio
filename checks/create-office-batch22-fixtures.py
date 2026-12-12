"""Recreate the six synthetic Office batch 22 guide assets."""
import io
from pathlib import Path
from zipfile import ZipFile
from pptx import Presentation
from pptx.util import Inches
from openpyxl import Workbook
from docx import Document

OUT = Path(__file__).resolve().parents[1] / 'public' / 'samples' / 'office-b22'
OUT.mkdir(parents=True, exist_ok=True)

def table(slide, rows, cols):
    t=slide.shapes.add_table(rows,cols, Inches(1), Inches(1), Inches(4), Inches(1)).table
    t.cell(0,0).text="PRIVATE_B22 Table label"
    return t

p=Presentation()
s=p.slides.add_slide(p.slide_layouts[6])
t=table(s,2,3)
t.cell(0,0).merge(t.cell(0,1))
p.save(OUT/'wide-label.pptx')
p=Presentation()
s=p.slides.add_slide(p.slide_layouts[6])
table(s,2,2)
s=p.slides.add_slide(p.slide_layouts[6])
t=table(s,3,3)
t.cell(0,0).merge(t.cell(1,1))
p.save(OUT/'two-slide-table.pptx')

def workbook(name,fn):
    b=Workbook()
    b.active.title='PRIVATE_B22 Main sheet'
    fn(b)
    b.save(OUT/name)

def shipping(b):
    b.active['A1']='QR labels'
    b.active['B4']='#REF!'
    b.active['C4']='#N/A'
    b.active['D4']='PRIVATE_B22 Note'
workbook('shipping-cells.xlsx',shipping)

b=Workbook()
b.active['A1']='PRIVATE_B22 Visible'
s=b.create_sheet('PRIVATE_B22 Checks')
s.sheet_state='veryHidden'
s['D9']='=1/0'
s['E9']='#N/A'
buf=io.BytesIO()
b.save(buf)
with ZipFile(buf) as source, ZipFile(OUT/'hidden-checks.xlsx','w') as dest:
    for entry in source.infolist():
        data=source.read(entry)
        if entry.filename=='xl/worksheets/sheet2.xml':
            old=b'<c r="D9"><f>1/0</f><v></v></c>'
            assert old in data
            data=data.replace(old,b'<c r="D9" t="e"><f>1/0</f><v>#DIV/0!</v></c>')
        dest.writestr(entry,data)

d=Document()
p=d.add_paragraph('Spare parts heading')
a=p.add_run('PRIVATE_B22 List')
d.add_comment(a,text='PRIVATE_B22 Review',author='PRIVATE_B22 Analyst')
d.add_paragraph('Shipment size')
d.save(OUT/'section-review.docx')
d=Document()
p=d.add_paragraph('Start of PRIVATE_B22 handoff')
q=d.add_paragraph('End of PRIVATE_B22 handoff')
r=d.add_paragraph('PRIVATE_B22 Follow-up')
d.add_comment([p.runs[0],q.runs[0]],text='PRIVATE_B22 Spanning comment',author='PRIVATE_B22 Analyst')
d.add_comment(r.runs[0],text='PRIVATE_B22 Local comment',author='PRIVATE_B22 Analyst')
d.save(OUT/'handoff-review.docx')
