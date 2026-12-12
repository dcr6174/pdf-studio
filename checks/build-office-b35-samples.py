"""Build the six fictional and deterministic Office conversion fixtures."""
from base64 import b64encode
import json
from pathlib import Path
from xml.sax.saxutils import escape
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

root=Path(__file__).resolve().parents[1]
samples=root/'public/samples/office-b35'
samples.mkdir(parents=True,exist_ok=True)
office='urn:oasis:names:tc:opendocument:xmlns:office:1.0'
t='urn:oasis:names:tc:opendocument:xmlns:text:1.0'
r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
pkg='http://schemas.openxmlformats.org/package/2006/relationships'
ct='http://schemas.openxmlformats.org/package/2006/content-types'
w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
p='http://schemas.openxmlformats.org/presentationml/2006/main'
a='http://schemas.openxmlformats.org/drawingml/2006/main'
mime='application/vnd.oasis.opendocument.text'

def zipfile(name,parts):
 with ZipFile(samples/name,'w') as z:
  for path,value in parts.items():
   z.writestr(ZipInfo(path,(2026,1,1,0,0,0)),value.encode(),ZIP_STORED if path=='mimetype' else ZIP_DEFLATED)

def odt(name,body):
 zipfile(name,{'mimetype':mime,'content.xml':f'<office:document-content xmlns:office="{office}" xmlns:text="{t}" office:version="1.3"><office:body><office:text><text:sequence-decls><text:sequence-decl text:name="Illustration" text:display-outline-level="0"/></text:sequence-decls>{body}</office:text></office:body></office:document-content>',
 'META-INF/manifest.xml': f'<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="{mime}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>'})

def rels(data):
 return f'<Relationships xmlns="{pkg}">'+''.join(f'<Relationship Id="{i}" Type="{r}/{kind}" Target="{dest}"/>' for i,kind,dest in data)+'</Relationships>'

def ooxml(name,main,types,parts):
 allparts={'[Content_Types].xml':f'<Types xmlns="{ct}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
 ''.join(f'<Override PartName="/{part}" ContentType="application/vnd.openxmlformats-officedocument.{kind}+xml"/>' for part,kind in types.items())+'</Types>',
 '_rels/.rels':rels([('rId1','officeDocument',main)]),**parts}
 zipfile(name,allparts)

def docx(name,rows):
 def paragraph(style,value,italic):
  prop=f'<w:pPr><w:pStyle w:val="{style}"/></w:pPr>' if style else ''
  run='<w:rPr><w:i/></w:rPr>' if italic else ''
  return f'<w:p>{prop}<w:r>{run}<w:t xml:space="preserve">{escape(value)}</w:t></w:r></w:p>'
 path='word/document.xml'
 ooxml(name,path,{path:'wordprocessingml.document.main','word/styles.xml':'wordprocessingml.styles'},{
  path:f'<w:document xmlns:w="{w}"><w:body>'+''.join(paragraph(*row) for row in rows)+'</w:body></w:document>',
  'word/styles.xml':f'<w:styles xmlns:w="{w}">'+''.join(f'<w:style w:type="paragraph" w:styleId="Heading{i}"><w:name w:val="heading {i}"/></w:style>' for i in [1,2])+'</w:styles>',
  'word/_rels/document.xml.rels':rels([('rId1','styles','styles.xml')])})

def shape(i,kind,text):
 ph=f'<p:ph type="{kind}"/>' if kind else ''
 return f'<p:sp><p:nvSpPr><p:cNvPr id="{i}" name="Text {i}"/><p:cNvSpPr/><p:nvPr>{ph}</p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>{escape(text)}</a:t></a:r></a:p></p:txBody></p:sp>'

def slide_xml(kind,shapes,show=''):
 return (f'<p:{kind} xmlns:p="{p}" xmlns:a="{a}"{show}><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'+
 ''.join(shape(i+2,*val) for i,val in enumerate(shapes))+f'</p:spTree></p:cSld></p:{kind}>')

def pptx(name,order,slides):
 main='ppt/presentation.xml'
 types={main:'presentationml.presentation.main'}
 parts={main:f'<p:presentation xmlns:p="{p}" xmlns:r="{r}"><p:sldIdLst>'+
 ''.join(f'<p:sldId id="{256+i}" r:id="rId{n}"/>' for i,n in enumerate(order))+'</p:sldIdLst></p:presentation>',
 'ppt/_rels/presentation.xml.rels':rels([(f'rId{n}','slide',f'slides/slide{n}.xml') for n in order])}
 for n,(title,body,hidden,note) in enumerate(slides,1):
  path=f'ppt/slides/slide{n}.xml';types[path]='presentationml.slide'
  parts[path]=slide_xml('sld',[('title',title),(None,body)],' show="0"' if hidden else '')
  if note:
   number=n+18;pname=f'notesSlide{number}.xml';nt='ppt/notesSlides/'+pname
   parts['ppt/slides/_rels/'+path.split('/')[-1]+'.rels']=rels([('rId1','notesSlide','../notesSlides/'+pname)])
   types[nt]='presentationml.notesSlide'
   parts[nt]=slide_xml('notes',[('sldNum','PRIVATE_PLACEHOLDER'),('body',note)])
 ooxml(name,main,types,parts)

odt('rehearsal.odt','<text:h text:outline-level="1">Open rehearsal</text:h><text:p>Chairs &amp; music stands go by the door.</text:p><text:h text:outline-level="2">Check-in</text:h><text:p>Label the blue folder.</text:p>')
odt('cartons.odt','<text:h text:outline-level="1">Packing checklist</text:h><text:list><text:list-item><text:p>Verify labels</text:p></text:list-item><text:list-item><text:p>Count cartons</text:p></text:list-item></text:list><text:p>'+'Record the door number next to each stack before loading. '*32+'</text:p>')
docx('volunteer.docx',[('Heading1','Volunteer Briefing',False),(None,'Wear your blue badge.',False),('Heading1','Check-in',False),(None,'Open the desk at eight.',False)])
docx('bilingual.docx',[('Heading1','Notes & cues',False),('Heading2','తెలుగు notes',False),(None,'మళ్ళీ చదవండి',True),(None,'Literal text: <script>not a program</script>',False)])
pptx('audience.pptx',[2,1,3],[('Parking','Use Gate A.',False,'PRIVATE_PARKING'),('Welcome','Pick up the agenda.',False,'PRIVATE_WELCOME'),('Staff budget','PRIVATE_HIDDEN',True,'PRIVATE_HIDDEN_NOTE')])
pptx('trainer.pptx',[1,2],[('Practice round','Work in pairs.',False,'Set timer to 5 minutes'),('Debrief','Ask for one observation.',False,None)])
names={'odt':'rehearsal.odt','docx':'volunteer.docx','pptx':'audience.pptx'}
values={k:[n,b64encode((samples/n).read_bytes()).decode()] for k,n in names.items()}
(root/'lib/office-b35-samples.ts').write_text('const samples='+json.dumps(values,separators=(',',':'))+" as const;\nexport const officeB35Sample=(id:keyof typeof samples)=>[new File([Uint8Array.from(atob(samples[id][1]),c=>c.charCodeAt(0))],samples[id][0])];\n")
