"""Generate six small synthetic Office fixtures for the worked guides."""
from copy import deepcopy
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from lxml import etree
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from openpyxl import Workbook
from openpyxl.styles import Border, Side
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches

out = Path(__file__).resolve().parents[1] / 'public/samples/office-b43'
out.mkdir(parents=True, exist_ok=True)
for name, restore in [('program.docx', False), ('template.docx', True)]:
    doc = Document()
    doc.add_paragraph('Community stage program')
    doc.add_paragraph('')
    p = doc.add_paragraph('మా ఊరి కార్యక్రమం', style='Subtitle')
    p.paragraph_format.keep_together = True
    doc.styles['Subtitle'].paragraph_format.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if restore:
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    doc.add_paragraph('The doors open at six.')
    doc.add_table(1, 1).cell(0, 0).text = 'Do not change this table.'
    doc.sections[0].header.paragraphs[0].text = 'Original program header'
    doc.save(out/name)

for name, remove in [('checklist.xlsx', True), ('invoice.xlsx', False)]:
    book = Workbook()
    book.active.title = 'Original'
    book.active['A1'] = 9
    sheet = book.create_sheet('To print')
    sheet.sheet_view.showGridLines = False
    sheet['A1'] = 'Item'
    sheet['B2'] = 7
    sheet['C2'] = '=B2*2'
    sheet['C2'].border = Border(bottom=Side(style='thin'))
    sheet.page_setup.scale = 82
    if not remove:
        sheet.print_options.horizontalCentered = True
        sheet.print_options.gridLinesSet = True
        sheet.print_options.gridLines = True
    book.create_sheet('Template').sheet_state = 'hidden'
    fh = BytesIO()
    book.save(fh)
    with ZipFile(fh) as src, ZipFile(out/name, 'w') as dst:
        for info in src.infolist():
            data = src.read(info.filename)
            if remove and info.filename == 'xl/worksheets/sheet2.xml':
                root = etree.fromstring(data)
                ns='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
                for node in root.findall(ns+'printOptions'):
                    root.remove(node)
                data=etree.tostring(root)
            dst.writestr(info, data)

for name, restore in [('photo.pptx',False), ('rebrand.pptx',True)]:
    deck=Presentation()
    illustration='Appendix divider' if restore else 'Full-bleed illustration'
    for title in ('Intro',illustration,'Credits'):
        slide=deck.slides.add_slide(deck.slide_layouts[1])
        slide.shapes.title.text=title
        slide.notes_slide.notes_text_frame.text='Keep the presenter note for '+title+'.'
    lead, selected, untouched = deck.slides
    selected.background.fill.solid()
    selected.background.fill.fore_color.rgb=RGBColor(232,242,249)
    artwork=lead.shapes.add_textbox(Inches(0.25),Inches(6.7),Inches(2),Inches(0.35))
    artwork.text='Master band'
    artwork_el=deepcopy(artwork._element)
    marker=artwork_el.xpath('.//p:cNvPr')[0]
    marker.set('id','800')
    marker.set('name','Workshop identity band')
    deck.slide_master.shapes._spTree.insert_element_before(artwork_el,'p:extLst')
    artwork._element.getparent().remove(artwork._element)
    untouched._element.set('showMasterSp','0')
    if restore:
        selected._element.set('showMasterSp','0')
        selected._element.set('show','0')
    deck.save(out/name)
