"""Create deterministic synthetic fixtures and independent result vectors."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape, quoteattr
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import csv
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SAMPLES = ROOT/'public/samples/office-b27'
SAMPLES.mkdir(parents=True, exist_ok=True)
TRANS = 'http://schemas.openxmlformats.org/'
R = TRANS + 'officeDocument/2006/relationships'
P = TRANS + 'presentationml/2006/main'
A = TRANS + 'drawingml/2006/main'
W = TRANS + 'wordprocessingml/2006/main'
X = TRANS + 'spreadsheetml/2006/main'
C = 'application/vnd.openxmlformats-officedocument.'
T = TRANS + 'package/2006/content-types'
cases, guides = [], []

def rels(items):
    return '<Relationships xmlns="' + TRANS + 'package/2006/relationships">' + ''.join(
        f'<Relationship Id="{id}" Type="{R}/{kind}" Target={quoteattr(path)}' +
        (' TargetMode="External"' if external else '') + '/>'
        for id, kind, path, external in items
    ) + '</Relationships>'

def file(name, main, extra, parts):
    def override(path, mime):
        return f'<Override PartName="/{path}" ContentType="{C}{mime}+xml"/>'
    base = {'[Content_Types].xml': f'<Types xmlns="{T}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>{override(*main)}' +
        ''.join(override(*row) for row in extra) + '</Types>', '_rels/.rels': rels([('rId1', 'officeDocument', main[0], False)])}
    with ZipFile(SAMPLES/name, 'w') as out:
        for path, data in (base | parts).items():
            out.writestr(ZipInfo(path, (2026, 1, 1, 0, 0, 0)), data.encode('utf-8') if isinstance(data,str) else data, ZIP_DEFLATED)

def record(tool,slug,asset,title,settings,expected,how,why,files=None):
    case=dict(tool=tool,slug=slug,asset=asset,settings=settings,expected=expected)
    if files is not None:
        case['files']=files
    cases.append(case)
    guides.append(dict(tool=tool,slug=slug,title=title,sampleAsset='/samples/office-b27/'+asset,
                       sampleLabel='Download the Office example',input=how,expected=expected,interpretation=why))

def paragraph(text):
    return f'<w:p><w:r><w:t xml:space="preserve">{escape(text)}</w:t></w:r></w:p>'

def docx(name,tables):
    def table(rows):
        return '<w:tbl><w:tblPr/><w:tblGrid>'+ '<w:gridCol w="2400"/>'*len(rows[0])+'</w:tblGrid>'+''.join(
            '<w:tr>'+''.join('<w:tc>'+''.join(map(paragraph,value.split('\n')))+'</w:tc>' for value in row)+'</w:tr>' for row in rows)+'</w:tbl>'
    file(name,('word/document.xml','wordprocessingml.document.main'),[],{'word/document.xml':f'<w:document xmlns:w="{W}"><w:body>'+paragraph('PRIVATE_B27_BODY')+''.join(map(table,tables))+'<w:sectPr/></w:body></w:document>'})

def csv_text(rows):
    from io import StringIO
    f=StringIO(newline='')
    writer=csv.writer(f)
    writer.writerows(rows)
    assert list(csv.reader(StringIO(f.getvalue(),newline='')))==rows
    return f.getvalue()
export=[['Owner','Status'],['Catarina','Café, ready'],['Ana','Review "two"']]
docx('second-table-owners.docx',[[['Ignore','This'],['PRIVATE_B27_OTHER_TABLE','Omit']],export])
record('docx-table-to-csv','share-only-the-second-word-table','second-table-owners.docx','Share only the second Word table',{'Table number (in document order)':'2'},csv_text(export),'Choose table 2, then export CSV. Import the file in a spreadsheet as UTF-8 text, and check that the status label with a comma remains one cell.','The cover table and body paragraphs are not copied. CSV quoting protects cell boundaries; it does not preserve colors or Word styles.')
export=[['Region','Handoff'],['తెలుగు','Inventory checked\nConfirm by Friday'],['Zürich','']]
docx('keep-paragraphs-in-cell.docx',[export])
record('docx-table-to-csv','preserve-a-multiline-word-cell-in-a-csv-import','keep-paragraphs-in-cell.docx','Preserve a multiline Word cell in a CSV import',{'Table number (in document order)':'1'},csv_text(export),'Keep table 1. After downloading, import with comma delimiter and double-quote text handling. Verify that the Telugu row has two text lines within the same Handoff cell.','Line breaks between cell paragraphs are stored inside one quoted CSV field. The final empty cell remains empty rather than disappearing.')

def xlsx(name,links,byrels):
    extra=[(f'xl/worksheets/sheet{i}.xml','spreadsheetml.worksheet') for i in [1,2]]
    parts={'xl/workbook.xml':f'<workbook xmlns="{X}" xmlns:r="{R}"><sheets><sheet name="Draft" sheetId="1" r:id="rId1"/><sheet name="Published" sheetId="2" r:id="rId2"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':rels([(f'rId{i}','worksheet',f'worksheets/sheet{i}.xml',False) for i in [1,2]])}
    for i,(group,related) in enumerate(zip(links,byrels),1):
        markup=''.join(f'<hyperlink ref={quoteattr(cell)} display="PRIVATE_B27_DISPLAY"'+(' location='+quoteattr(location) if location else '')+(' r:id='+quoteattr(id) if id else '')+'/>' for cell,location,id in group)
        parts[f'xl/worksheets/sheet{i}.xml']=f'<worksheet xmlns="{X}" xmlns:r="{R}"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>PRIVATE_B27_VALUE</t></is></c></row></sheetData><hyperlinks>{markup}</hyperlinks></worksheet>'
        if related:
            parts[f'xl/worksheets/_rels/sheet{i}.xml.rels']=rels(related)
    file(name,('xl/workbook.xml','spreadsheetml.sheet.main'),extra,parts)

def link(cells,kind,target=None,location=None):
    return dict(cells=cells,kind=kind,target=target,location=location)
def js(value):
    return json.dumps(value,ensure_ascii=False,indent=2)
xlsx('external-and-internal-links.xlsx',[[],[('A2','', 'rGuide'),('B4:B5',"'Draft'!A1",'')]], [[],[('rGuide','hyperlink','https://example.invalid/manual?q=ready&v=1',True)]])
record('xlsx-cell-hyperlink-audit','review-two-kinds-of-spreadsheet-links','external-and-internal-links.xlsx','Review two kinds of spreadsheet links',{'Worksheet number (in workbook order)':'2'},js(dict(worksheet=2,links=[link('A2','external','https://example.invalid/manual?q=ready&v=1'),link('B4:B5','internal',location="'Draft'!A1")])), 'Choose worksheet 2, then export the JSON report. Compare A2 with the internal destination reported for the range B4:B5.','The tool classifies stored declarations without opening external sites, resolving names, or reporting link labels or cell data.')
xlsx('incomplete-link-review.xlsx',[[('C3','','rMissing'),('D5','Summary!B10','')],[]],[[],[]])
record('xlsx-cell-hyperlink-audit','separate-missing-sheet-destinations-from-local-references','incomplete-link-review.xlsx','Separate missing sheet destinations from local references',{'Worksheet number (in workbook order)':'1'},js(dict(worksheet=1,links=[link('C3','unresolved'),link('D5','internal',location='Summary!B10')])), 'Inspect worksheet 1 and download the JSON. Check which cell needs a link repaired and which has a stored internal target.','An internal target is a declaration, not proof that the named sheet or cell exists. This synthetic file intentionally has a missing relationship and may not open in every spreadsheet editor. An unresolved link is not an invitation to look for a similarly named entry.')

def image(fmt,color):
    out=BytesIO()
    Image.new('RGB',(8,6),color).save(out,format=fmt)
    return out.getvalue()
png=image('PNG',(22,110,205))
jpeg=image('JPEG',(182,90,32))
def pptx(name,slides,participating,pictures):
    def picture(j,id,external):
        key='link' if external else 'embed'
        return f'<p:pic><p:nvPicPr><p:cNvPr id="{j}" name="Illustration {j}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:{key}="{id}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="{200000*j}" y="200000"/><a:ext cx="160000" cy="120000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'
    parts={'ppt/presentation.xml':f'<p:presentation xmlns:p="{P}" xmlns:r="{R}"><p:sldIdLst>'+''.join(f'<p:sldId id="{255+i}" r:id="s{i}"/>' for i in range(1,len(slides)+1))+'</p:sldIdLst><p:sldSz cx="9144000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>',
      'ppt/_rels/presentation.xml.rels':rels([(f's{i}','slide',f'slides/slide{i}.xml',False) for i in range(1,len(slides)+1)])}
    for i,(slide,links) in enumerate(zip(slides,participating),1):
        parts[f'ppt/slides/slide{i}.xml']=f'<p:sld xmlns:p="{P}" xmlns:a="{A}" xmlns:r="{R}"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'+''.join(picture(j,id,ext) for j,(id,ext) in enumerate(slide,2))+'</p:spTree></p:cSld></p:sld>'
        parts[f'ppt/slides/_rels/slide{i}.xml.rels']=rels(links)
    parts.update({'ppt/media/'+name:blob for name,blob in pictures.items()})
    file(name,('ppt/presentation.xml','presentationml.presentation.main'),[(f'ppt/slides/slide{i}.xml','presentationml.slide') for i in range(1,len(slides)+1)],parts)

def picture_case(asset,slug,title,position,items,reused,skipped,how,why):
    records={f'picture-{i:02d}.{ext}':sha256(blob).hexdigest() for i,(ext,blob) in enumerate(items,1)}
    report=dict(slide=position,files=list(records),reusedPlacements=reused,skippedPlacements=skipped)
    record('pptx-slide-picture-export',slug,asset,title,{'Slide number (in presentation order)':str(position)},js(report),how,why,records)
pptx('reused-slides-artwork.pptx',[[('img',False),('img',False)]],[[('img','image','../media/image1.png',False)]],{'image1.png':png})
picture_case('reused-slides-artwork.pptx','collect-an-image-used-twice-on-one-slide','Collect an image used twice on one slide',1,[('png',png)],1,0,'Choose slide 1 and download the ZIP. The blue illustration appears twice on the slide but should only be archived once.','The archive contains one original picture file, not two screenshots. There is no attempt to reproduce cropping, rotation, scale or slide effects.')
pptx('selected-slide-only-pictures.pptx',[[('img',False)],[('embedded',False),('external',True)]],[[('img','image','../media/image1.png',False)],[('embedded','image','../media/image2.jpeg',False),('external','image','https://example.invalid/linked.png',True)]],{'image1.png':png,'image2.jpeg':jpeg})
picture_case('selected-slide-only-pictures.pptx','exclude-linked-pictures-from-a-selected-slide-handoff','Exclude linked pictures from a selected slide handoff',2,[('jpg',jpeg)],0,1,'Choose slide 2 and export its pictures. Verify the ZIP has one JPEG and no artwork from slide 1. Note the skipped linked item in the report.','The original embedded JPEG is copied exactly. It can contain its original metadata; export is not a privacy scrub. External linked images are never requested.')

(ROOT/'checks/office-b27-cases.json').write_text(json.dumps(cases,indent=2,ensure_ascii=False)+'\n')
(ROOT/'lib/office-b27-guides.ts').write_text('export const officeB27Guides='+json.dumps(guides,indent=2,ensure_ascii=False)+' as const;\n')
