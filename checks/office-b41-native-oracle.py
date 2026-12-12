"""Check native reopen, exact edited semantics and untouched package parts."""
import sys
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from xml.etree import ElementTree as E
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation

fixture=Path(__file__).resolve().parents[1]/'public/samples/office-b41'
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
X='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
P='http://schemas.openxmlformats.org/presentationml/2006/main'
T=lambda ns,tag:'{'+ns+'}'+tag

def tree(node):
 return (node.tag,dict(node.attrib),node.text or '',node.tail or '',tuple(tree(c) for c in node))

def verify(name,output,source):
 ext=Path(name).suffix
 part={'.docx':'word/document.xml','.xlsx':'xl/worksheets/sheet2.xml','.pptx':'ppt/presProps.xml'}[ext]
 with ZipFile(BytesIO(source)) as src,ZipFile(BytesIO(output)) as dst:
  a={p:src.read(p) for p in src.namelist()}
  b={p:dst.read(p) for p in dst.namelist()}
 assert a.keys()==b.keys() and all(a[p]==b[p] for p in a if p!=part)
 left,right=E.fromstring(a[part]),E.fromstring(b[part])
 if ext=='.docx':
  original,updated=Document(BytesIO(source)),Document(BytesIO(output))
  assert [p.text for p in original.paragraphs]==[p.text for p in updated.paragraphs]
  assert updated.tables[0].cell(0,0).text=='Keep the appendix table.'
  value=updated.paragraphs[1].paragraph_format.widow_control
  assert value is (True if name=='abstract.docx' else None)
  for root in (left,right):
   target=root.find(T(W,'body')).findall(T(W,'p'))[1].find(T(W,'pPr'))
   for node in target.findall(T(W,'widowControl')):target.remove(node)
 elif ext=='.xlsx':
  book=load_workbook(BytesIO(output))
  view=book['Working view']
  assert view.sheet_view.showZeros is (name=='reconciliation.xlsx')
  assert view.sheet_view.showGridLines is False and view.freeze_panes=='B2'
  assert (view['B2'].value,view['C2'].value,view['D2'].value)==(0,'=B2+2','0')
  assert book['Private'].sheet_state=='hidden'
  for root in (left,right):
   v=root.find(T(X,'sheetViews')).find(T(X,'sheetView'))
   v.attrib.pop('showZeros')
 else:
  slides=Presentation(BytesIO(output)).slides
  assert [s.shapes.title.text for s in slides]==['Welcome','Field map','Findings','Appendix']
  assert slides[-1].notes_slide.notes_text_frame.text=='Keep this note for Appendix.'
  node=right.find(T(P,'showPr'))
  if name=='briefing.pptx':
   assert len(node)==1 and node[0].tag==T(P,'sldRg') and node[0].attrib=={'st':'2','end':'3'}
   right.remove(node)
  else:
   assert [c.tag for c in node]==[T(P,'present'),T(P,'sldAll')]
   assert node.get('loop')=='1' and node.get('useTimings')=='0'
   for root in (left,right):
    now=root.find(T(P,'showPr'));now.remove(now[1])
 assert tree(left)==tree(right),part

if __name__=='__main__':
 dest=Path(sys.argv[1])
 for f in fixture.iterdir():verify(f.name,(dest/f.name).read_bytes(),f.read_bytes())
 print('PASS B41 independent Office readers and exact package invariance')
