"""Create synthetic fixtures; requires fontTools and ReportLab for the embedded font."""
from pathlib import Path
from tempfile import TemporaryDirectory
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics, ttfonts

P = Path(__file__).resolve().parents[1] / "public/samples/pdf-resource-audit"

def pdf(name, objects):
    output = bytearray(b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n")
    offsets = []
    for i, obj in enumerate(objects, 1):
        offsets.append(len(output))
        output.extend(f"{i} 0 obj\n".encode() + obj + b"\nendobj\n")
    start = len(output)
    output.extend(f"xref\n0 {len(objects)+1}\n0000000000 65535 f \n".encode())
    for offset in offsets:
        output.extend(f"{offset:010d} 00000 n \n".encode())
    output.extend(f"trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n".encode())
    (P / name).write_bytes(output)

def stream(data, **kwargs):
    d = " ".join(f"/{k} {v}" for k, v in kwargs.items()).encode()
    return b"<< /Length " + str(len(data)).encode() + b" " + d + b" >>\nstream\n" + data + b"\nendstream"

root = b"<< /Type /Catalog /Pages 2 0 R >>"
page = b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 360 240]"
pdf("shared-standard-faces.pdf", [
    root, b"<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /Resources << /Font << /Text 5 0 R >> >> >>",
    page + b" /Contents 8 0 R >>",
    page + b" /Resources << /Font << /Text 5 0 R >> /XObject << /Panel 6 0 R >> >> /Contents 9 0 R >>",
    b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    stream(b"BT /PanelFont 9 Tf 0 0 Td (Nested form) Tj ET", Type="/XObject", Subtype="/Form", BBox="[0 -2 110 20]", Resources="<< /Font << /PanelFont 7 0 R >> >>"),
    b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>",
    stream(b"BT /Text 12 Tf 40 120 Td (Page one) Tj ET"),
    stream(b"BT /Text 12 Tf 40 120 Td (Page two) Tj ET q 1 0 0 1 40 100 cm /Panel Do Q"),
])
with TemporaryDirectory() as temp:
    f = FontBuilder(1000, isTTF=True)
    order = [".notdef", "space", "A"]
    f.setupGlyphOrder(order)
    f.setupCharacterMap({32: "space", 65: "A"})
    glyphs = {}
    for name in order:
        pen = TTGlyphPen(None)
        if name == "A":
            pen.moveTo((35, 0)); pen.lineTo((275, 660)); pen.lineTo((360, 660)); pen.lineTo((600, 0))
            pen.lineTo((500, 0)); pen.lineTo((435, 185)); pen.lineTo((210, 185)); pen.lineTo((135, 0)); pen.closePath()
            pen.moveTo((240, 265)); pen.lineTo((405, 265)); pen.lineTo((323, 500)); pen.closePath()
        glyphs[name] = pen.glyph()
    f.setupGlyf(glyphs)
    f.setupHorizontalMetrics({key: (640, 0) for key in order})
    f.setupHorizontalHeader(ascent=800, descent=-200)
    f.setupNameTable({"familyName": "Fixture A", "styleName": "Regular", "uniqueFontIdentifier": "Fixture A v1", "fullName": "Fixture A", "psName": "FixtureA"})
    f.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
    f.setupPost()
    font = str(Path(temp) / "fixture.ttf")
    f.save(font)
    # Libre, generated fixture, deliberately just three glyphs.
    pdfmetrics.registerFont(ttfonts.TTFont("FixtureA", font, asciiReadable=False))
    out = canvas.Canvas(str(P / "embedded-fixture-face.pdf"), pagesize=(360,240), invariant=True, pageCompression=1)
    out.setFont("FixtureA", 32)
    out.drawString(35, 120, "A A")
    out.showPage()
    out.save()
scan_body = b"q 18 0 0 18 30 30 cm /Thumb Do Q"
pdf("shared-image-payload.pdf", [
    root, b"<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >>",
    page + b" /Resources << /XObject << /Thumb 5 0 R >> >> /Contents 6 0 R >>",
    page + b" /Resources << /XObject << /Thumb 5 0 R >> >> /Contents 6 0 R >>",
    stream(bytes([0,128,192,255]), Type="/XObject", Subtype="/Image", Width=2, Height=2, ColorSpace="/DeviceGray", BitsPerComponent=8),
    # Indirect Length is legal, and read without scanning binary for sentinels.
    stream(scan_body).replace(f"/Length {len(scan_body)}".encode(), b"/Length 7 0 R"),
    str(len(scan_body)).encode(),
])
attachment = b"proof checklist\n" * 80
pdf("delivery-attachment-payload.pdf", [
    b"<< /Type /Catalog /Pages 2 0 R /Names << /EmbeddedFiles << /Names [(proof-checklist.txt) 5 0 R] >> >> >>",
    b"<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    page + b" /Resources << >> /Contents 4 0 R >>",
    stream(b"q Q"),
    b"<< /Type /Filespec /F (proof-checklist.txt) /EF << /F 6 0 R >> >>",
    stream(attachment, Type="/EmbeddedFile"),
])
