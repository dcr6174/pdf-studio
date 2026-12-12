"""Rebuild six small, wholly synthetic classic-table PDF examples."""
from pathlib import Path

OUT = Path("public/samples/pdf-b22")
OUT.mkdir(parents=True, exist_ok=True)

def write(name, objects):
    pdf = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n"
    offsets = []
    for i, data in enumerate(objects, 1):
        offsets.append(len(pdf))
        pdf += f"{i} 0 obj\n{data}\nendobj\n".encode("ascii")
    start = len(pdf)
    pdf += f"xref\n0 {len(objects)+1}\n0000000000 65535 f \n".encode()
    pdf += b"".join(f"{offset:010d} 00000 n \n".encode() for offset in offsets)
    pdf += f"trailer\n<< /Root 1 0 R /Size {len(objects)+1} >>\nstartxref\n{start}\n%%EOF\n".encode()
    (OUT / f"{name}.pdf").write_bytes(pdf)

def stream(data, declarations):
    return f"<< /Length {len(data)} {declarations} >>\nstream\n{data}\nendstream"

def catalog(extra=""):
    return f"<< /Type /Catalog /Pages 2 0 R {extra} >>"

def page(extra=""):
    return f"<< /Type /Page /Parent 2 0 R /Resources << >> {extra} >>"

pages1 = "<< /Type /Pages /Count 1 /Kids [3 0 R] /MediaBox [0 0 320 240] >>"
pages2 = "<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /MediaBox [0 0 320 240] /CropBox [10 10 310 230] >>"
attachment = stream("PRIVATE_B22_SAMPLE_BYTES", "/Type /EmbeddedFile /Subtype /text#2Fplain")
file_spec = "<< /Type /Filespec /F (PRIVATE_B22_FILE.txt) /EF << /F 5 0 R /UF 5 0 R >> >>"
write("one-stream-two-entry-points", [
    catalog("/Names << /EmbeddedFiles << /Kids [7 0 R] >> >>"), pages1,
    page("/Annots [6 0 R]"), file_spec, attachment,
    "<< /Type /Annot /Subtype /FileAttachment /Rect [20 20 38 38] /FS 4 0 R >>",
    "<< /Limits [(PRIVATE_B22_FILE.txt) (PRIVATE_B22_FILE.txt)] /Names [(PRIVATE_B22_FILE.txt) 4 0 R] >>",
])
write("associated-files-without-panel", [
    catalog("/AF [4 0 R]"), pages1, page("/AF [6 0 R]"),
    file_spec.replace("/EF", "/AFRelationship /Data /EF"), attachment,
    "<< /Type /Filespec /FS /URL /F (https://example.invalid/PRIVATE_B22_EXTERNAL) /AFRelationship /Data >>",
])
write("artboard-within-and-outside-crop", [
    catalog(), pages2, page("/ArtBox [20 20 300 220]"), page("/ArtBox [0 20 300 220] /Rotate 90"),
])
write("undeclared-art-and-media-fallback", [
    catalog(), pages2.replace(" /CropBox [10 10 310 230]", ""),
    page("/TrimBox [10 10 310 230]"), page("/ArtBox [20 20 290 210] /UserUnit 2"),
])
def widget(y, extra=""):
    return f"<< /Type /Annot /Subtype /Widget /FT /Btn /Rect [20 {y} 40 {y+20}] /T (PRIVATE_B22_FIELD) /V /PRIVATE_B22_VALUE {extra} >>"
appearance = stream("q 0 0 20 20 re S Q", "/Type /XObject /Subtype /Form /BBox [0 0 20 20] /Resources << >>")
write("one-widget-without-normal-drawing", [
    catalog("/AcroForm << /Fields [4 0 R 5 0 R] >>"), pages1,
    page("/Annots [4 0 R 5 0 R 7 0 R]"), widget(20, "/AP << /N 6 0 R >>"), widget(50), appearance,
    "<< /Type /Annot /Subtype /Text /Rect [60 60 80 80] /Contents (PRIVATE_B22_NOTE) >>",
])
write("widget-selected-state-missing", [
    catalog("/AcroForm << /Fields [4 0 R 5 0 R] >>"), pages1,
    page("/Annots [4 0 R 5 0 R]"),
    widget(20, "/AP << /N << /Off 6 0 R /PRIVATE_B22_ON 7 0 R >> >> /AS /PRIVATE_B22_ON"),
    widget(50, "/AP << /N << /Off 6 0 R /PRIVATE_B22_ON 7 0 R >> >> /AS /PRIVATE_B22_MISSING"),
    appearance, appearance,
])
