"""Open the results using independent Office readers and compare all package parts."""
import sys
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from xml.etree import ElementTree as E
from docx import Document
from docx.oxml.ns import qn
from openpyxl import load_workbook
from pptx import Presentation

fixture=Path(__file__).resolve().parents[1]/'public/samples/office-b40'
W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
X='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
P='http://schemas.openxmlformats.org/presentationml/2006/main'
T=lambda ns,tag:'{'+ns+'}'+tag

def tree(el):
 return (el.tag,dict(el.attrib),el.text or '',el.tail or '',[tree(c) for c in el])

def verify(name,output,source):
 if name.endswith('.docx'):
  part='word/document.xml'
 elif name.endswith('.xlsx'):
  part='xl/worksheets/sheet2.xml'
 else:
  part='ppt/presProps.xml'
 with ZipFile(BytesIO(source)) as zip_before,ZipFile(BytesIO(output)) as zip_after:
  before={p:zip_before.read(p) for p in zip_before.namelist()}
  after={p:zip_after.read(p) for p in zip_after.namelist()}
 assert set(before)==set(after)
 assert all(before[p]==after[p] for p in before if p!=part),part
 a,b=E.fromstring(before[part]),E.fromstring(after[part])
 if name.endswith('.docx'):
  d=Document(BytesIO(output)); assert len(d.sections)==2 and 'normalized' in d.paragraphs[-1].text
  first,second=[s._sectPr.find(qn('w:lnNumType')) for s in d.sections]
  if name=='manuscript.docx':
   assert first.get(qn('w:countBy'))=='5' and first.get(qn('w:restart'))=='newPage'
   assert second.get(qn('w:countBy'))=='4'
   chosen=0
  else:
   assert first.get(qn('w:countBy'))=='2' and second is None
   chosen=1
  for root in (a,b):
   section=root.findall('.//'+T(W,'sectPr'))[chosen]
   for node in section.findall(T(W,'lnNumType')): section.remove(node)
 elif name.endswith('.xlsx'):
  book=load_workbook(BytesIO(output))
  report=book['Report']
  assert report.sheet_view.showGridLines==(name=='audit-workbook.xlsx')
  assert report.sheet_view.showRowColHeaders is False and report.sheet_view.zoomScale==90
  assert report.print_options.gridLines and report.freeze_panes=='B2' and report['C2'].value=='=B2*2'
  assert book['Intake']['A1'].value=='Archive this worksheet unchanged' and book['Internal'].sheet_state=='hidden'
  for root in (a,b):
   node=root.find(T(X,'sheetViews')).find(T(X,'sheetView'))
   node.attrib.pop('showGridLines',None)
 else:
  slides=Presentation(BytesIO(output)).slides
  assert len(slides)==2 and slides[0].shapes.title.text=='Atrium welcome'
  assert slides[1].notes_slide.notes_text_frame.text=='Keep this speaker reminder.'
  node=b.find(T(P,'showPr'))
  assert node.get('loop')==('1' if name=='open-day.pptx' else '0')
  if name=='open-day.pptx':
   assert set(node.attrib)=={'loop'} and len(node)==0
   b.remove(node)
  else:
   assert node.get('useTimings')=='0' and node.get('showNarration')=='0'
   assert [c.tag for c in node]==[T(P,'present'),T(P,'sldAll')]
   for root in (a,b):root.find(T(P,'showPr')).attrib.pop('loop')
 assert tree(a)==tree(b),part

if __name__=='__main__':
 outputs=Path(sys.argv[1])
 for f in fixture.iterdir():verify(f.name,(outputs/f.name).read_bytes(),f.read_bytes())
 print('B40 independent Office readers opened six native files; untouched ZIP entries byte-identical and edited XML otherwise unchanged.')
