"""Generate the six fictional examples plus lazy offline sample bytes."""
from base64 import b64encode
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
from docx import Document
from docx.oxml import OxmlElement
from openpyxl import Workbook
from openpyxl.worksheet.page import PageMargins
from pptx import Presentation
from pptx.util import Inches
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
dest = root / 'public/samples/office-b34'
dest.mkdir(parents=True, exist_ok=True)
def pack(name, obj):
    temp = BytesIO()
    obj.save(temp)
    with ZipFile(temp) as z, ZipFile(dest/name,'w',ZIP_DEFLATED) as out:
        for k in sorted(z.namelist()):
            out.writestr(ZipInfo(k,(2026,12,12,0,0,0)),z.read(k),ZIP_DEFLATED)
def word(name, rows, second, count):
    d=Document()
    d.add_paragraph('Fictional worksheet')
    for values,flags in [(rows,count),(second,2)]:
        t=d.add_table(rows=len(values),cols=2)
        for i,pair in enumerate(values):
            for c,label in zip(t.rows[i].cells,pair):
                c.text=label
            if i<flags:
                t.rows[i]._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
            if i==len(values)-1:
                t.rows[i]._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))
    d.sections[0].header.paragraphs[0].text='Example materials only'
    pack(name,d)
def excel(name, packing):
    wb=Workbook()
    ws=wb.active
    ws.title='Monthly'
    ws['A1']='=1+2'
    ws.page_margins=PageMargins(left=.7,right=.7,top=.75,bottom=.75,header=.3,footer=.3)
    ws.print_area='A1:D9'
    ws=wb.create_sheet('Packing')
    ws['A1']='00102'
    ws.page_margins=PageMargins(left=.7,right=.7,top=.5,bottom=.5,header=.25,footer=.25)
    if packing:
        wb.create_sheet('Never edit').sheet_state='hidden'
    pack(name,wb)
def deck(name, first):
    p=Presentation()
    for i in range(2):
        slide=p.slides.add_slide(p.slide_layouts[6])
        for j in range(2):
            im=Image.new('RGB',(28,16),'white')
            draw=ImageDraw.Draw(im)
            draw.rectangle((1,15-(i+j+2)*2,11,15),fill=(30+20*i,80,180))
            draw.rectangle((14,5+j*i,26,15),fill=(50,150-25*j,100))
            file=BytesIO()
            im.save(file,'PNG')
            file.seek(0)
            shape=slide.shapes.add_picture(file,Inches(.8+j*3),Inches(1+j),width=Inches(2.25))
            props=shape._pic.nvPicPr.cNvPr
            props.set('title',f'Chart {i+1}-{j+1}')
            if (i,j)!=(0,0) or not first:
                props.set('descr',f'Old caption {i+1}-{j+1}')
        slide.notes_slide.notes_text_frame.text=f'Unchanged presenter note {i+1}'
    pack(name,p)
word('training-handout.docx',[('Session','Owner'),('Time','Room'),('Welcome','Mira')],[('Meals','Time'),('Vegetarian','12:30')],0)
word('supplier-ledger.docx',[('Vendor','Status'),('Region','Code'),('Oak','Active')],[('Review','Cycle'),('Green','Weekly')],2)
excel('monthly-report.xlsx',False)
excel('packing-review.xlsx',True)
deck('reservoir-proof.pptx',True)
deck('quarterly-proof.pptx',False)
samples={name.split('.')[-1]:[name,b64encode((dest/name).read_bytes()).decode()] for name in ('training-handout.docx','monthly-report.xlsx','reservoir-proof.pptx')}
(root/'lib/office-b34-samples.ts').write_text(
    '// Complete fictional native fixtures; imported only when Try sample is chosen.\nconst samples='+json.dumps(samples,separators=(',',':'))+' as const;\n'+
    'export const officeB34Sample=(id:keyof typeof samples)=>[new File([Uint8Array.from(atob(samples[id][1]),c=>c.charCodeAt(0))],samples[id][0])];\n'
)
