"""Independent PDF, EPUB, and Word assertions reused by the browser verifier."""
import io
import re
import sys
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile, ZIP_STORED

from docx import Document
import fitz

NS={'c':'urn:oasis:names:tc:opendocument:xmlns:container','o':'http://www.idpf.org/2007/opf','dc':'http://purl.org/dc/elements/1.1/','h':'http://www.w3.org/1999/xhtml'}
EPUB='http://www.idpf.org/2007/ops'
DOCX_EXPECTED={
 'audience':[('Heading 1','Slide 1: Welcome'),('Normal','Pick up the agenda.'),('Heading 1','Slide 2: Parking'),('Normal','Use Gate A.')],
 'trainer':[('Heading 1','Slide 1: Practice round'),('Normal','Work in pairs.'),('Heading 2','Speaker notes'),('Normal','Set timer to 5 minutes'),('Heading 1','Slide 2: Debrief'),('Normal','Ask for one observation.')]}

def verify(name,raw):
 if name in ('rehearsal','cartons','real-pandoc'):
  portrait=name!='cartons'
  with fitz.open(stream=raw,filetype='pdf') as pdf:
   assert len(pdf)==1
   page=pdf[0]
   w,h=(595.27559,841.88976) if portrait else (792,612)
   assert abs(page.rect.width-w)<.02 and abs(page.rect.height-h)<.02
   text=page.get_text()
   if portrait:
    assert text.index('Open rehearsal')<text.index('Chairs & music stands go by the door.')<text.index('Check-in')
   else:
    assert text.index('1. Verify labels')<text.index('2. Count cartons')
    assert ' '.join(text.split()).count('before loading.')==32
    for words in page.get_text('words'):
     x0,y0,x1,y1=words[:4]
     assert x0>=63.9 and x1<=w-63.9 and y0>=55 and y1<=h-55,words
 elif name in DOCX_EXPECTED:
  doc=Document(io.BytesIO(raw))
  assert [(x.style.name,x.text) for x in doc.paragraphs]==DOCX_EXPECTED[name]
  assert not doc.inline_shapes and not doc.tables
  with ZipFile(io.BytesIO(raw)) as z:
   assert z.testzip() is None and b'PRIVATE' not in z.read('word/document.xml')
 else:
  with ZipFile(io.BytesIO(raw)) as z:
   assert z.testzip() is None
   assert z.infolist()[0].filename=='mimetype' and z.infolist()[0].compress_type==ZIP_STORED and not z.infolist()[0].extra
   assert z.read('mimetype')==b'application/epub+zip'
   parser=lambda n:ET.fromstring(z.read(n))
   assert parser('META-INF/container.xml').find('.//c:rootfile',NS).get('full-path')=='EPUB/book.opf'
   opf=parser('EPUB/book.opf')
   nav=parser('EPUB/nav.xhtml').find('.//h:nav',NS);assert nav.get('{'+EPUB+'}type')=='toc'
   links=nav.findall('.//h:a',NS);expected=['Volunteer Briefing','Check-in'] if name=='volunteer' else ['Notes & cues']
   assert [link.text for link in links]==expected
   spine=[x.get('idref') for x in opf.findall('.//o:spine/o:itemref',NS)]
   manifest={x.get('id'):x.get('href') for x in opf.findall('.//o:manifest/o:item',NS)}
   hrefs=[manifest[key] for key in spine];assert [x.get('href') for x in links]==hrefs
   assert all(re.fullmatch(r'chapter-\d+\.xhtml',x) for x in hrefs)
   for path,chap in zip(hrefs,expected):
    chapter=parser('EPUB/'+path)
    assert chapter.find('.//h:h1',NS).text==chap
    assert not chapter.findall('.//h:script',NS) and not chapter.findall('.//h:a',NS)
   if name=='bilingual':
    assert opf.find('.//dc:title',NS).text=='Reading & cues'
    assert opf.find('.//dc:language',NS).text=='te-IN'
    assert chapter.find('.//h:h2',NS).text=='తెలుగు notes'
    assert chapter.find('.//h:em',NS).text=='మళ్ళీ చదవండి'
    assert chapter.findall('.//h:p',NS)[-1].text=='Literal text: <script>not a program</script>'

if __name__=='__main__':
 for file in Path(sys.argv[1]).iterdir():
  verify(file.stem,file.read_bytes())
  print('OFFICE ORACLE',file.name)
