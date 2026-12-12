"""Create six synthetic, deterministic Office archive vectors."""
from pathlib import Path
from xml.sax.saxutils import escape
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1] / 'public/samples/office-b26'
ROOT.mkdir(parents=True, exist_ok=True)
TRANS = 'http://schemas.openxmlformats.org/'
R = TRANS + 'officeDocument/2006/relationships'
P = TRANS + 'presentationml/2006/main'
A = TRANS + 'drawingml/2006/main'
W = TRANS + 'wordprocessingml/2006/main'
X = TRANS + 'spreadsheetml/2006/main'
C = 'application/vnd.openxmlformats-officedocument.'
T = TRANS + 'package/2006/content-types'

def rels(items):
    return '<Relationships xmlns="' + TRANS + 'package/2006/relationships">' + ''.join(
        f'<Relationship Id="{id}" Type="{R}/{kind}" Target="{path}"/>' for id, kind, path in items
    ) + '</Relationships>'

def file(name, main, extra, parts):
    def override(path, mime):
        return f'<Override PartName="/{path}" ContentType="{C}{mime}+xml"/>'
    base = {'[Content_Types].xml': f'<Types xmlns="{T}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>{override(*main)}' +
        ''.join(override(*row) for row in extra) + '</Types>', '_rels/.rels': rels([('rId1', 'officeDocument', main[0])])}
    with ZipFile(ROOT/name, 'w') as out:
        for path, data in (base | parts).items():
            out.writestr(ZipInfo(path, (2026, 1, 1, 0, 0, 0)), data.encode('utf-8'), ZIP_DEFLATED)

def docx(name, refs, definitions):
    def paragraph(t):
        return f'<w:p><w:r><w:t xml:space="preserve">{escape(t)}</w:t></w:r></w:p>'
    notes = '<w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>'
    notes += ''.join(f'<w:footnote w:id="{id}">'+ ''.join(map(paragraph, texts))+'</w:footnote>' for id, texts in definitions)
    body = paragraph('Review extract PRIVATE_B26_BODY_NOT_EXPORTED') + ''.join(
        f'<w:p><w:r><w:footnoteReference w:id="{i}"/></w:r></w:p>' for i in refs)
    file(name, ('word/document.xml', 'wordprocessingml.document.main'), [('word/footnotes.xml','wordprocessingml.footnotes')], {
      'word/document.xml': f'<w:document xmlns:w="{W}"><w:body>{body}<w:sectPr/></w:body></w:document>',
      'word/footnotes.xml': f'<w:footnotes xmlns:w="{W}">{notes}</w:footnotes>',
      'word/_rels/document.xml.rels': rels([('rId1', 'footnotes', 'footnotes.xml')])})
docx('editor-source-note-order.docx', [7, 4, 7], [(4, ['Follow-up interview, 2026.']), (7, ['Archive folder A2.']), (9,['PRIVATE_B26_UNUSED'])])
docx('handoff-note-paragraphs.docx', [2], [(2,['Café archive: revisão.', 'Keep original spelling.']), (8,['PRIVATE_B26_UNUSED'])])

def pptx(name, tables):
    def table(groups,j):
        cols='<a:gridCol w="300000"/>'*len(groups[0])
        rows=''.join('<a:tr h="150000">'+''.join(
           f'<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>{escape(value)}</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc>'
           for value in cells)+'</a:tr>' for cells in groups)
        return f'<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="{j}" name="Table {j}"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="0" y="0"/><a:ext cx="900000" cy="600000"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr/><a:tblGrid>{cols}</a:tblGrid>{rows}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>'
    tree = ''.join(table(t, j+2) for j,t in enumerate(tables))
    def slide(content):
        return f'<p:sld xmlns:p="{P}" xmlns:a="{A}"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>{content}</p:spTree></p:cSld></p:sld>'
    file(name, ('ppt/presentation.xml', 'presentationml.presentation.main'), [(f'ppt/slides/slide{i}.xml','presentationml.slide') for i in [1,2]], {
      'ppt/presentation.xml': f'<p:presentation xmlns:p="{P}" xmlns:r="{R}"><p:sldIdLst><p:sldId id="256" r:id="rId1"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst></p:presentation>',
      'ppt/_rels/presentation.xml.rels': rels([(f'rId{i}','slide',f'slides/slide{i}.xml') for i in [1,2]]),
      'ppt/slides/slide1.xml': slide(tree),
      'ppt/slides/slide2.xml': slide('')})
pptx('status-slide-tables.pptx', [[['Unused','Table'],['PRIVATE_B26_OTHER','Unused']], [['Owner','State'],['Ana','Ready'],['Ivo','Review']]])
pptx('special-markup-table.pptx', [[['Text','Markup'],['A | B','<img> & *stars*']]])

def xlsx(name, rows_by_sheet):
    extra = [(f'xl/worksheets/sheet{i}.xml','spreadsheetml.worksheet') for i in [1,2]]
    parts = {
      'xl/workbook.xml': f'<workbook xmlns="{X}" xmlns:r="{R}"><sheets><sheet name="Pilot" sheetId="1" r:id="rId1"/><sheet name="Review" sheetId="2" r:id="rId2"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': rels([(f'rId{i}','worksheet',f'worksheets/sheet{i}.xml') for i in [1,2]])}
    for i, rows in enumerate(rows_by_sheet, 1):
        parts[f'xl/worksheets/sheet{i}.xml'] = f'<worksheet xmlns="{X}"><sheetData>{rows}</sheetData></worksheet>'
    file(name, ('xl/workbook.xml','spreadsheetml.sheet.main'), extra, parts)
xlsx('check-model-formulas.xlsx', ['<row r="2"><c r="A2" t="inlineStr"><is><t>PRIVATE_B26_VALUE</t></is></c><c r="B2"><f>A2*2</f><v>19026</v></c><c r="D2"><f>SUM(B2:C2)</f></c></row>',''])
xlsx('check-shared-and-ordinary-formulas.xlsx', ['', '<row r="1"><c r="B1"><f t="shared" ref="B1:B2" si="0">A1*2</f><v>2</v></c></row><row r="2"><c r="B2"><f t="shared" si="0"/><v>4</v></c><c r="C2"><f>IF(A2&lt;0,0,A2)</f></c></row>'])
