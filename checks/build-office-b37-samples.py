"""Generate fictitious native Office samples for the six checked guides."""
from pathlib import Path
from base64 import b64encode
from json import dumps
from docx import Document
from openpyxl import Workbook
from pptx import Presentation
from pptx.util import Inches
root=Path(__file__).resolve().parents[1]
assets=root/'public/samples/office-b37'
assets.mkdir(parents=True,exist_ok=True)
def deck(name,sample):
    deck=Presentation()
    for i in range(2):
        slide=deck.slides.add_slide(deck.slide_layouts[6])
        if sample:
            shape=slide.shapes.add_textbox(Inches(1),Inches(1),Inches(7),Inches(3))
            para=shape.text_frame.paragraphs[0]
            run=para.add_run();run.text='DRAFT: training handout' if i==0 else 'DRAFT: control slide';run.font.bold=True
            other=shape.text_frame.add_paragraph()
            other.add_run().text='DR';other.add_run().text='AFT: split formatting'
        else:
            shape=slide.shapes.add_textbox(Inches(1),Inches(1),Inches(7),Inches(3))
            para=shape.text_frame.paragraphs[0]
            run=para.add_run();run.text='Module 7 then Module 7';run.font.italic=True
            slide.notes_slide.notes_text_frame.text='Module 7 speaker note'
    deck.save(assets/(name+'.pptx'))
def word(name,sample):
    doc=Document()
    doc.core_properties.title='Review copy'
    heading=doc.add_heading('Project review',level=1)
    para=doc.add_paragraph()
    r=para.add_run('Approved launch copy' if sample else 'తెలుగు సమాచారం')
    r.bold=True
    doc.add_comment(r,'Internal reviewer note','Reviewer','R')
    if not sample:
        rr=doc.add_table(rows=1,cols=1).cell(0,0).paragraphs[0].add_run('Fixed table text')
        doc.add_comment(rr,'Other internal note','Another reviewer','A')
    doc.save(assets/(name+'.docx'))
def sheet(name,sample):
    book=Workbook(); first=book.active; first.title='Warehouse'
    if sample:
        first['A1']='NOT IN EXPORT';first['B2']='0017';first['C2']=14;first['B3']=True
        control=book.create_sheet('Private hidden tab');control.sheet_state='hidden';control['A1']='HIDDEN'
    else:
        first['A1']='NOT IN EXPORT';other=book.create_sheet('Lab detail')
        other['C3']='తెలుగు';other['E3']='=literal not a formula';other['E3'].data_type='s';other['C4']=False
    book.save(assets/(name+'.xlsx'))
deck('relabel',True);deck('module',False)
word('review',True);word('committee',False)
sheet('warehouse',True);sheet('lab',False)
samples={ft:[fn,b64encode((assets/fn).read_bytes()).decode()] for ft,fn in [('pptx','relabel.pptx'),('docx','review.docx'),('xlsx','warehouse.xlsx')]}
(root/'lib/office-b37-samples.ts').write_text('const samples='+dumps(samples,separators=(',',':'))+' as const;\nexport const officeB37Sample=(id:keyof typeof samples)=>[new File([Uint8Array.from(atob(samples[id][1]),c=>c.charCodeAt(0))],samples[id][0])];\n')
