"""Validate independent ODF ZIP/XML, and optionally LibreOffice round-trip exports."""
import io
import sys
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZIP_STORED

ns={}
for key,short in [('office','office'),('text','text'),('draw','drawing'),('table','table'),('manifest','manifest')]:
 ns[key]=f'urn:oasis:names:tc:opendocument:xmlns:{short}:1.0'
def q(nskey,tag):
 return '{'+ns[nskey]+'}'+tag
def flatten(node):
 txt=node.text or ''
 for child in node:
  if child.tag==q('text','s'):v=' '*int(child.get(q('text','c'),'1'))
  elif child.tag==q('text','tab'):v='\t'
  elif child.tag==q('text','line-break'):v='\n'
  else:v=flatten(child)
  txt+=v+(child.tail or '')
 return txt
def sheet_values(table):
 values={}
 rowno=1
 for row in table.findall('table:table-row',ns):
  col=1
  for cell in row.findall('table:table-cell',ns):
   assert q('table','formula') not in cell.attrib
   tag=cell.get(q('office','value-type'))
   if tag=='float':values[rowno,col]=float(cell.get(q('office','value')))
   if tag=='boolean':values[rowno,col]=cell.get(q('office','boolean-value'))=='true'
   if tag=='string':values[rowno,col]=flatten(cell.find('text:p',ns))
   col+=int(cell.get(q('table','number-columns-repeated'),'1'))
  rowno+=int(row.get(q('table','number-rows-repeated'),'1'))
 return values
def verify(name,bytes,source=None):
 extension=Path(name).suffix
 kind={'.docx':'text','.xlsx':'spreadsheet','.pptx':'presentation'}[extension]
 mime='application/vnd.oasis.opendocument.'+kind
 with ZipFile(io.BytesIO(bytes)) as z:
  fs=z.infolist();assert fs[0].filename=='mimetype' and fs[0].header_offset==0 and fs[0].compress_type==ZIP_STORED and not fs[0].extra and bytes[28:30]==b'\x00\x00'
  assert z.testzip() is None and z.read('mimetype').decode()==mime
  root=ET.fromstring(z.read('META-INF/manifest.xml'))
  entries={e.get(q('manifest','full-path')):e.get(q('manifest','media-type')) for e in root}
  assert len(entries)==len(root) and entries['/']==mime and all(entries[f]=='text/xml' for f in set(z.namelist())-{'mimetype','META-INF/manifest.xml'})
  doc=ET.fromstring(z.read('content.xml')).find('office:body/office:'+kind,ns)
  assert doc is not None
 if name=='handoff.docx':
  assert [flatten(x) for x in doc.findall('text:h',ns)]==['Workshop handoff','పరికరాల జాబితా']
  assert [x.get(q('text','outline-level')) for x in doc.findall('text:h',ns)]==['1','2']
  assert [flatten(x) for x in doc.findall('text:list/text:list-item/text:p',ns)]==['Count the spare parts','Lock the equipment box']
 if name=='catalogue.docx':
  assert [flatten(x) for x in doc]==['Café catalogue','Café  notes\tAisle 3\nKeep prices editable.','A literal <tag> & quote.']
 if kind=='spreadsheet':
  tables=doc.findall('table:table',ns)
  if name=='intake.xlsx':
   assert [x.get(q('table','name')) for x in tables]==['Intake','Archive']
   values,archive=map(sheet_values,tables)
   assert values=={(1,1):'Item ID',(1,3):'Checked',(3,1):'007',(3,2):12.5,(3,3):True}
   assert isinstance(values[3,3],bool) and archive=={(1,1):'సిద్ధంగా ఉంది'}
  else:
   assert [x.get(q('table','name')) for x in tables]==['Team & rooms']
   vals=sheet_values(tables[0]);assert vals=={(1,1):'=not an active formula',(4,4):False,(5,1):-2.75}
   assert isinstance(vals[4,4],bool)
 if kind=='presentation':
  pages=doc.findall('draw:page',ns)
  shapes=lambda slide:[flatten(x) for x in slide.findall('draw:frame/draw:text-box/text:p',ns)]
  if name=='meeting.pptx':
   assert [x.get(q('draw','name')) for x in pages]==['Slide 1','Slide 3']
   assert list(map(shapes,pages))==[['Agenda','Room setup','Check speakers'],['Wrap-up','Collect notebooks']]
  else:
   assert list(map(shapes,pages))==[['Café training','Guide: తెలుగు','Use <labels> & examples'],['Quick recap','Write one idea']]
if __name__=='__main__':
 out,reopened=map(Path,sys.argv[1:])
 for name in ('handoff.docx','catalogue.docx','intake.xlsx','rooms.xlsx','meeting.pptx','training.pptx'):
  file=Path(name)
  verify(name,(out/(file.stem+{'.docx':'.odt','.xlsx':'.ods','.pptx':'.odp'}[file.suffix])).read_bytes())
 from docx import Document
 from openpyxl import load_workbook
 from pptx import Presentation
 handoff=Document(reopened/'handoff.docx')
 assert [p.text for p in handoff.paragraphs]==['Workshop handoff','Check the workshop inventory & closeout.','పరికరాల జాబితా','Count the spare parts','Lock the equipment box']
 assert handoff.paragraphs[0].style.name.startswith('Heading 1') and handoff.paragraphs[2].style.name.startswith('Heading 2')
 assert all(p._p.pPr.numPr is not None for p in handoff.paragraphs[-2:])
 assert [p.text for p in Document(reopened/'catalogue.docx').paragraphs]==['Café catalogue','Café  notes\tAisle 3\nKeep prices editable.','A literal <tag> & quote.']
 read=load_workbook(reopened/'intake.xlsx')
 assert read.sheetnames==['Intake','Archive'] and [read['Intake'][k].value for k in ('A3','B3','C3')]==['007',12.5,True]
 assert read['Archive']['A1'].value=='సిద్ధంగా ఉంది'
 rooms=load_workbook(reopened/'rooms.xlsx').active
 assert rooms['A1'].value=='=not an active formula' and rooms['A1'].data_type=='s'
 assert rooms['D4'].value is False and rooms['A5'].value==-2.75
 text=lambda file:[[shape.text for shape in slide.shapes if shape.has_text_frame] for slide in Presentation(reopened/file).slides]
 assert text('meeting.pptx')==[['Agenda','Room setup\nCheck speakers'],['Wrap-up','Collect notebooks']]
 assert text('training.pptx')==[['Café training','Guide: తెలుగు\nUse <labels> & examples'],['Quick recap','Write one idea']]
 print('PASS B44 Office: independent ODF packaging and all six LibreOffice Writer, Calc and Impress editable round-trips.')
