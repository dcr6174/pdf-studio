"""Validate native B37 outputs independently with Office object readers."""
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from lxml import etree
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation
fixtures=Path(__file__).resolve().parents[1]/'public/samples/office-b37'
def verify(name,data):
    ext=Path(name).suffix
    if ext=='.pptx':
        deck=Presentation(BytesIO(data))
        first,second=deck.slides
        old=Presentation(fixtures/name)
        if name=='relabel.pptx':
            assert first.shapes[0].text=='FINAL: training handout\nDRAFT: split formatting'
            assert first.shapes[0].text_frame.paragraphs[0].runs[0].font.bold
            assert second.shapes[0].text==old.slides[1].shapes[0].text
        else:
            assert first.shapes[0].text=='Module 7 then Module 7'
            assert second.shapes[0].text=='Topic B then Topic B'
            assert second.shapes[0].text_frame.paragraphs[0].runs[0].font.italic
            assert second.notes_slide.notes_text_frame.text=='Module 7 speaker note'
        with ZipFile(BytesIO(data)) as z, ZipFile(fixtures/name) as original:
            edited='ppt/slides/slide'+('1' if name=='relabel.pptx' else '2')+'.xml'
            assert {n for n in original.namelist() if original.read(n)!=z.read(n)}=={edited}
    elif ext=='.docx':
        doc=Document(BytesIO(data));original=Document(fixtures/name)
        assert [p.text for p in doc.paragraphs]==[p.text for p in original.paragraphs]
        assert doc.paragraphs[1].runs[0].bold and doc.core_properties.title=='Review copy'
        assert list(doc.comments)==[]
        if name=='committee.docx':
            assert doc.paragraphs[1].text=='తెలుగు సమాచారం'
            assert doc.tables[0].cell(0,0).text=='Fixed table text'
        with ZipFile(BytesIO(data)) as z, ZipFile(fixtures/name) as prior:
            assert set(prior.namelist())-set(z.namelist())=={'word/comments.xml'}
            for part in z.namelist():
                if part not in ('word/document.xml','word/_rels/document.xml.rels','[Content_Types].xml'):
                    assert z.read(part)==prior.read(part),part
            assert not etree.fromstring(z.read('word/document.xml')).xpath('//*[local-name()="commentReference" or local-name()="commentRangeStart" or local-name()="commentRangeEnd"]')
    else:
        book=load_workbook(BytesIO(data));assert book.sheetnames==['Selection']
        s=book.active
        if name=='warehouse.xlsx':
            assert (s['A1'].value,s['B1'].value,s['A2'].value,s['B2'].value)==('0017',14,True,None)
            assert [s[cell].data_type for cell in ('A1','B1','A2')]==['s','n','b']
        else:
            assert (s['A1'].value,s['B1'].value,s['C1'].value,s['A2'].value)==('తెలుగు',None,'=literal not a formula',False)
            assert s['C1'].data_type=='s' and s['A2'].data_type=='b'
        with ZipFile(BytesIO(data)) as z:
            assert not any(b'NOT IN EXPORT' in z.read(n) or b'Private hidden tab' in z.read(n) for n in z.namelist())
if __name__=='__main__':
    from sys import argv
    for f in Path(argv[1]).iterdir():
        verify(f.name,f.read_bytes());print('B37 independent output PASS',f.name)
