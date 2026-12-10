"""Generate original non-sensitive layout audit samples; no Office dependency."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

dest = Path(__file__).resolve().parents[1] / "public/samples"
types = """<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
</Types>"""
ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
def relationship(kind, target):
    return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/'+kind+'" Target="'+target+'"/></Relationships>'
def document(body):
    return f'<w:document xmlns:w="{ns}"><w:body>{body}</w:body></w:document>'
def p(label, props="", marker=""):
    return f'<w:p>{props}<w:r>{marker}<w:t>{label}</w:t></w:r></w:p>'
def section(width, height, orient, top, right, bottom, left, gutter, columns, start="nextPage"):
    return (f'<w:sectPr><w:type w:val="{start}"/><w:pgSz w:w="{width}" w:h="{height}" w:orient="{orient}"/>'
        f'<w:pgMar w:top="{top}" w:right="{right}" w:bottom="{bottom}" w:left="{left}" w:header="720" w:footer="720" w:gutter="{gutter}"/><w:cols w:num="{columns}" w:space="720"/></w:sectPr>')
def save(name, body, setting=""):
    payloads = {"[Content_Types].xml": types, "_rels/.rels": relationship("officeDocument","word/document.xml"),
        "word/document.xml": document(body),
        "word/_rels/document.xml.rels": relationship("settings","settings.xml"),
        "word/settings.xml": f'<w:settings xmlns:w="{ns}">{setting}</w:settings>'}
    with ZipFile(dest / name, "w") as file:
        for path, contents in payloads.items():
            entry=ZipInfo(path)
            entry.compress_type=ZIP_DEFLATED
            file.writestr(entry, contents)
save("word-mixed-page-shapes-v1.docx",
     p("Fictional onboarding notes")+
     p("End portrait front matter","<w:pPr>"+section(11906,16838,"portrait",1440,1440,1440,1440,0,1)+"</w:pPr>")+
     p("Fictional landscape rota", marker='<w:br w:type="page"/>')+
     section(15840,12240,"landscape",720,1440,720,1440,0,1))
save("word-booklet-margins-v1.docx",
     p("Fictional clubhouse booklet")+
     p("Fictional next chapter",'<w:pPr><w:pageBreakBefore/></w:pPr>')+
     p("A disabled setting is not a break",'<w:pPr><w:pageBreakBefore w:val="0"/></w:pPr>')+
     section(8391,11906,"portrait",1134,850,1134,1417,283,2),
     "<w:mirrorMargins/>")
