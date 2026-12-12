"""Independent native reopens and exact unchanged package parts."""
import sys
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from xml.etree import ElementTree as E
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
X='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
A='http://schemas.openxmlformats.org/drawingml/2006/main'
def tag(ns,key):return '{'+ns+'}'+key
def tree(node):
 return node.tag,dict(node.attrib),node.text or '',node.tail or '',tuple(tree(c) for c in node)

def verify(name,output,source):
 ext=Path(name).suffix
 part={'.docx':'word/document.xml','.xlsx':'xl/worksheets/sheet2.xml','.pptx':'ppt/presentation.xml'}[ext]
 with ZipFile(BytesIO(source)) as src,ZipFile(BytesIO(output)) as dst:
  a={p:src.read(p) for p in src.namelist()};b={p:dst.read(p) for p in dst.namelist()}
 assert a.keys()==b.keys() and all(a[p]==b[p] for p in a if p!=part)
 left,right=E.fromstring(a[part]),E.fromstring(b[part])
 if ext=='.docx':
  orig,edit=Document(BytesIO(source)),Document(BytesIO(output))
  assert [p.text for p in orig.paragraphs]==[p.text for p in edit.paragraphs]
  assert edit.tables[0].cell(0,0).text=='Keep the appendix table.'
  assert edit.paragraphs[1].paragraph_format.keep_together is True
  assert edit.paragraphs[1].paragraph_format.keep_with_next is (True if name=='heading.docx' else None)
  for root in (left,right):
   props=root.find(tag(W,'body')).findall(tag(W,'p'))[1].find(tag(W,'pPr'))
   for node in props.findall(tag(W,'keepNext')):props.remove(node)
 elif ext=='.xlsx':
  book=load_workbook(BytesIO(output));view=book['Working view'];wanted=150 if name=='closeup.xlsx' else 75
  assert view.sheet_view.zoomScale==view.sheet_view.zoomScaleNormal==wanted
  assert view.sheet_view.showGridLines is False and view.freeze_panes=='B2'
  assert view.page_setup.scale==85 and book['Private'].sheet_state=='hidden'
  assert (view['B2'].value,view['C2'].value,view['D2'].value)==(0,'=B2+2','0')
  for root in (left,right):
   v=root.find(tag(X,'sheetViews')).find(tag(X,'sheetView'))
   for attribute in ('zoomScale','zoomScaleNormal'):v.attrib.pop(attribute)
 else:
  deck=Presentation(BytesIO(output)); slides=deck.slides
  assert [s.shapes.title.text for s in slides]==['Welcome','Field map','Appendix']
  assert slides[-1].notes_slide.notes_text_frame.text=='Keep this note for Appendix.'
  assert all(any(f.get('type')=='slidenum' for f in s._element.iter(tag(A,'fld'))) for s in slides)
  assert right.get('firstSlideNum')==('12' if name=='chapter.pptx' else '1')
  left.attrib.pop('firstSlideNum');right.attrib.pop('firstSlideNum')
 assert tree(left)==tree(right),part

if __name__=='__main__':
 out=Path(sys.argv[1])
 for sample in (Path(__file__).resolve().parents[1]/'public/samples/office-b42').iterdir():
  verify(sample.name,(out/sample.name).read_bytes(),sample.read_bytes())
 print('PASS B42 Office: independent readers and exact unaffected ZIP/XML parts')
