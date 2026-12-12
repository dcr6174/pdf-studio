"""Reopen native files and compare all other OOXML structures and ZIP parts."""
from io import BytesIO
from pathlib import Path
from sys import argv
from zipfile import ZipFile
from xml.etree import ElementTree as E
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from openpyxl import load_workbook
from pptx import Presentation

W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
X='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'

def tree(node):
    return node.tag,dict(node.attrib),node.text or '',node.tail or '',tuple(tree(c) for c in node)

def verify(name,output,source):
    ext=Path(name).suffix
    part={'.docx':'word/document.xml','.xlsx':'xl/worksheets/sheet2.xml','.pptx':'ppt/slides/slide2.xml'}[ext]
    with ZipFile(BytesIO(source)) as src, ZipFile(BytesIO(output)) as dst:
        a={p:src.read(p) for p in src.namelist()}
        b={p:dst.read(p) for p in dst.namelist()}
    assert a.keys()==b.keys() and all(a[p]==b[p] for p in a if p!=part)
    left,right=E.fromstring(a[part]),E.fromstring(b[part])
    if ext=='.docx':
        orig,edit=Document(BytesIO(source)),Document(BytesIO(output))
        selected=edit.paragraphs[2]
        assert selected.text=='మా ఊరి కార్యక్రమం' and edit.paragraphs[1].text==''
        assert [p.text for p in orig.paragraphs]==[p.text for p in edit.paragraphs]
        assert selected.style.name=='Subtitle'
        assert selected.style.paragraph_format.alignment==WD_ALIGN_PARAGRAPH.RIGHT
        assert selected.paragraph_format.keep_together is True
        assert selected.alignment==(WD_ALIGN_PARAGRAPH.CENTER if name=='program.docx' else None)
        for root in (left,right):
            props=root.find(W+'body').findall(W+'p')[2].find(W+'pPr')
            for node in props.findall(W+'jc'):
                props.remove(node)
    elif ext=='.xlsx':
        book=load_workbook(BytesIO(output))
        sheet=book['To print']
        assert book['Template'].sheet_state=='hidden' and book['Original']['A1'].value==9
        assert sheet.sheet_view.showGridLines is False and sheet.page_setup.scale==82
        assert sheet['C2'].value=='=B2*2' and sheet['C2'].border.bottom.style=='thin'
        wanted=name=='checklist.xlsx'
        assert sheet.print_options.gridLines is wanted and sheet.print_options.gridLinesSet is True
        assert sheet.print_options.horizontalCentered is (None if wanted else True)
        options=right.find(X+'printOptions')
        assert list(right).index(options)<list(right).index(right.find(X+'pageMargins'))
        for root in (left,right):
            opts=root.find(X+'printOptions')
            if opts is not None:
                opts.attrib.pop('gridLines',None)
                opts.attrib.pop('gridLinesSet',None)
                if wanted:
                    assert not opts.attrib
                    root.remove(opts)
    else:
        deck=Presentation(BytesIO(output))
        first,slide,last=deck.slides
        wizard=name=='rebrand.pptx'
        title='Appendix divider' if wizard else 'Full-bleed illustration'
        assert [s.shapes.title.text for s in (first,slide,last)]==['Intro',title,'Credits']
        assert slide.notes_slide.notes_text_frame.text=='Keep the presenter note for '+title+'.'
        assert str(slide.background.fill.fore_color.rgb)=='E8F2F9'
        assert any(s.name=='Workshop identity band' and s.text=='Master band' for s in deck.slide_master.shapes)
        assert right.get('showMasterSp')==('1' if wizard else '0')
        assert right.get('show')==('0' if wizard else None)
        assert last._element.get('showMasterSp')=='0'
        left.attrib.pop('showMasterSp',None)
        right.attrib.pop('showMasterSp')
    assert tree(left)==tree(right),part

if __name__=='__main__':
    out=Path(argv[1])
    for sample in (Path(__file__).resolve().parents[1]/'public/samples/office-b43').iterdir():
        verify(sample.name,(out/sample.name).read_bytes(),sample.read_bytes())
    print('PASS B43 Office: native readers, original ZIP parts and narrowly scoped XML edits')
