"""Produce fictional Office comparison and timer samples."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from docx import Document
from openpyxl import Workbook
from pptx import Presentation
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches

dst = Path(__file__).resolve().parents[1] / 'public/samples/office-b39'
dst.mkdir(parents=True, exist_ok=True)

def zipstable(file, entries):
    with ZipFile(file, 'w', ZIP_DEFLATED) as archive:
        for key, value in sorted(entries.items()):
            info = ZipInfo(key, date_time=(2026, 12, 12, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            archive.writestr(info, value)

def stable_office(doc):
    original = BytesIO()
    doc.save(original)
    out = BytesIO()
    with ZipFile(original) as z:
        entries = {key:z.read(key) for key in z.namelist()}
    # openpyxl stamps modification time each save.
    if 'docProps/core.xml' in entries:
        import re
        entries['docProps/core.xml'] = re.sub(rb'(<dcterms:modified[^>]*>)[^<]+',rb'\g<1>2026-12-12T00:00:00Z',entries['docProps/core.xml'])
    zipstable(out, entries)
    return out.getvalue()

def docx(values, styled=False):
    d = Document()
    for i, value in enumerate(values):
        p=d.add_paragraph()
        run=p.add_run(value)
        run.bold=styled and i==0
    return stable_office(d)

def xlsx(values):
    book=Workbook()
    sheet=book.active
    sheet.title='Local comparison'
    sheet['H8']='DO NOT EXPORT'
    book.create_sheet('Excluded')['A1']='SECOND SHEET SECRET'
    for cell, value in values.items():
        sheet[cell]=value
    return stable_office(book)

library=['Library opening','Doors open at 09:30.','Bring your library card.']
agenda=['సమావేశం','Bring the old schedule.','Bring one notebook.']
stock={'B2':'Boxes','C2':'Checked','B3':12,'C3':True,'B4':4,'C4':True}
ids={'A1':'Member ID','B1':'సభ్యత్వం','A2':'007','B2':'Active'}
for name,ext,a,b in [
    ('library','docx',docx(library),docx([library[0],'Doors open at 10:00.','Use the side door.',library[2]])),
    ('agenda','docx',docx(agenda),docx([agenda[0],agenda[2]],True)),
    ('stock','xlsx',xlsx(stock),xlsx({**stock,'B3':14,'C4':False})),
    ('membership','xlsx',xlsx(ids),xlsx({**ids,'A2':7,'B1':None})),
]:
    zipstable(dst/(name+'.zip'), {'01-earlier.'+ext:a,'02-revised.'+ext:b})

for name in ('exhibit','questions'):
    deck=Presentation()
    deck.core_properties.title=name
    for i in range(1,3):
        slide=deck.slides.add_slide(deck.slide_layouts[6])
        slide.shapes.add_textbox(Inches(1), Inches(1), Inches(6), Inches(1)).text=f'{name.capitalize()} slide {i}'
        slide.notes_slide.notes_text_frame.text=f'Original notes {i}'
        if name=='questions' and i==2:
            transition=OxmlElement('p:transition')
            transition.set('advTm','3000')
            transition.set('advClick','0')
            transition.append(OxmlElement('p:fade'))
            slide._element.append(transition)
    (dst/(name+'.pptx')).write_bytes(stable_office(deck))
