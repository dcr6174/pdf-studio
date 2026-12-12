"""Generate deliberately small source packages for independent Office tests."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from zipfile import ZipFile,ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]/'public/samples/office-b30'
root.mkdir(parents=True,exist_ok=True)
rels='http://schemas.openxmlformats.org/package/2006/relationships'
r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
ct='http://schemas.openxmlformats.org/package/2006/content-types'
x='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
a='http://schemas.openxmlformats.org/drawingml/2006/main'
wp='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
pic='http://schemas.openxmlformats.org/drawingml/2006/picture'
def pack(name,main,typ,parts,overrides='',defaults=''):
    content=f'<Types xmlns="{ct}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>{defaults}<Override PartName="/{main}" ContentType="application/vnd.openxmlformats-officedocument.{typ}+xml"/>{overrides}</Types>'
    rootrels=f'<Relationships xmlns="{rels}"><Relationship Id="r1" Type="{r}/officeDocument" Target="{main}"/></Relationships>'
    with ZipFile(root/name,'w',ZIP_DEFLATED) as z:
        for key,value in {'[Content_Types].xml':content,'_rels/.rels':rootrels,**parts}.items(): z.writestr(key,value)
def book(name,spec):
    sheets=''.join(f'<sheet name="{label}" sheetId="{i}" r:id="r{i}"{state}/>' for i,(label,state,_) in enumerate(spec,1))
    links=''.join(f'<Relationship Id="r{i}" Type="{r}/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1,len(spec)+1))
    parts={f'xl/worksheets/sheet{i}.xml':f'<worksheet xmlns="{x}"><sheetData>{cells}</sheetData></worksheet>' for i,(_,_,cells) in enumerate(spec,1)}
    overrides=''.join(f'<Override PartName="/{key}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for key in parts)
    parts.update({'xl/workbook.xml':f'<workbook xmlns="{x}" xmlns:r="{r}"><sheets>{sheets}</sheets></workbook>','xl/_rels/workbook.xml.rels':f'<Relationships xmlns="{rels}">{links}</Relationships>'})
    pack(name,'xl/workbook.xml','spreadsheetml.sheet.main',parts,overrides)
book('cached-totals.xlsx',[
 ('Totals','', '<row r="1"><c r="A1" t="n"><f>6*7</f><v>42</v></c><c r="B1" t="b"><v>1</v></c></row>'),
 ('Range','', '<row r="2"><c r="C2" t="n"><v>12.5</v></c></row>'),
 ('Internal',' state="hidden"','<row r="1"><c r="A1" t="inlineStr"><is><t>omit this sheet</t></is></c></row>')])
book('literal-review.xlsx',[
 ('Review','', '<row r="1"><c r="A1" t="inlineStr"><is><t>=1+2</t></is></c><c r="B1" t="str"><f>&quot;=SUM(A9)&quot;</f><v>=SUM(A9)</v></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>東京</t></is></c></row>')])
def generated(fmt,color,size):
    buffer=BytesIO();Image.new('RGB',size,color).save(buffer,fmt);return buffer.getvalue()
png=generated('PNG',(128,42,10),(5,4));jpg=generated('JPEG',(10,149,204),(8,3))
def draw(i,attribute):
    return f'<w:p><w:r><w:drawing><wp:inline><wp:extent cx="45720" cy="36576"/><wp:docPr id="{i}" name="Picture {i}"/><a:graphic><a:graphicData uri="{pic}"><pic:pic><pic:nvPicPr><pic:cNvPr id="{i}" name="Fixture"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip {attribute}/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="45720" cy="36576"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
def document(name,seq,items):
    parts={'word/document.xml':f'<w:document xmlns:w="{w}" xmlns:a="{a}" xmlns:r="{r}" xmlns:wp="{wp}" xmlns:pic="{pic}"><w:body>'+''.join(draw(i,j) for i,j in enumerate(seq,1))+'</w:body></w:document>',
           'word/_rels/document.xml.rels':f'<Relationships xmlns="{rels}">'+''.join(f'<Relationship Id="{i}" Type="{r}/image" Target="{target}" {mode}/>' for i,target,mode,_ in items)+'</Relationships>'}
    parts.update({'word/'+target:data for _,target,mode,data in items if not mode})
    pack(name,'word/document.xml','wordprocessingml.document.main',parts,defaults='<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>')
pics=[('rFirst','media/maroon.png','',png),('rSecond','media/blue.jpg','',jpg)]
document('manual-originals.docx',['r:embed="rSecond"','r:embed="rFirst"','r:embed="rSecond"'],pics)
document('editor-linked.docx',['r:link="remote"','r:embed="rFirst"'],[pics[0],('remote','https://example.invalid/private-photo.png','TargetMode="External"',None)])
(root/'training-slides.md').write_text('## Trail briefing\nMeet at north gate.\n- Bring water\n- Check the map\n\n## Return plan\nUse west exit.\n',encoding='utf-8')
(root/'review-slides.md').write_text('## Révision d’été\n<a href="https://example.invalid/">literal link</a>\n- **Stay editable**\n',encoding='utf-8')
