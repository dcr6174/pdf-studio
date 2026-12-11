"""Generate deterministic, synthetic Word examples independently read by python-docx."""
from pathlib import Path
from xml.sax.saxutils import escape
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root=Path(__file__).resolve().parents[1]
samples=root/"public/samples"
w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
ct='<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'
rels='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'

document_rels='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'
styles=(f'<w:styles xmlns:w="{w}"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'+
        ''.join(f'<w:style w:type="paragraph" w:styleId="{key}"><w:name w:val="{name}"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="{size*2}"/></w:rPr></w:style>'
                for key,name,size in (("Title","Title",23),("Heading1","heading 1",19),("Heading2","heading 2",16)))+
        '</w:styles>')

def run(text, prop=""):
    return f"<w:r>{prop}<w:t xml:space=\"preserve\">{escape(text)}</w:t></w:r>"

def p(text="", style="", extra="", more=""):
    props=(f'<w:pStyle w:val="{style}"/>' if style else "")+extra
    return "<w:p>"+(f"<w:pPr>{props}</w:pPr>" if props else "")+run(text)+more+"</w:p>"

def tbl(rows):
    grid='<w:tblGrid><w:gridCol w:w="4800"/><w:gridCol w:w="4800"/></w:tblGrid>'
    return "<w:tbl><w:tblPr><w:tblW w:w=\"9600\" w:type=\"dxa\"/></w:tblPr>"+grid+"".join("<w:tr>"+("<w:trPr><w:tblHeader/></w:trPr>" if idx==0 else "")+"".join("<w:tc><w:tcPr><w:tcW w:w=\"4800\" w:type=\"dxa\"/></w:tcPr>"+p(c)+"</w:tc>" for c in cols)+"</w:tr>" for idx,cols in enumerate(rows))+"</w:tbl>"

def save(name,body,width,height):
    dims=f'<w:sectPr><w:pgSz w:w="{width}" w:h="{height}"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:gutter="0"/><w:cols w:num="1"/></w:sectPr>'
    doc=f'<w:document xmlns:w="{w}"><w:body>{body}{dims}</w:body></w:document>'
    with ZipFile(samples/name,"w") as archive:
        for name,data in (("[Content_Types].xml",ct),("_rels/.rels",rels),("word/document.xml",doc),("word/_rels/document.xml.rels",document_rels),("word/styles.xml",styles)):
            entry=ZipInfo(name)
            entry.compress_type=ZIP_DEFLATED
            archive.writestr(entry,data)

save("word-shift-handover-v1.docx",
     p("Shift handover","Heading1")+p("Check supplies at ",more=run("08:30","<w:rPr><w:b/></w:rPr>"))+
     tbl([["Item","Count"],["Sealed kits","12"],["Spare tags","4"]])+p("Numbers confirmed.",extra='<w:jc w:val="right"/>'),
     12240,15840)
save("word-workshop-checklist-v1.docx",
     p("Workshop overview","Title",'<w:jc w:val="center"/>')+p("Print a copy for the facilitator.")+
     p("Room reset","Heading2","<w:pageBreakBefore/>")+p("Please ",more=run("return borrowed tools.","<w:rPr><w:i/></w:rPr>"))+
     p("Review the café area next."),
     15840,12240)
