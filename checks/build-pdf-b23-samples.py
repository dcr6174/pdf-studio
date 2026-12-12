"""Rebuild six small, wholly synthetic classic-table PDF examples."""
from pathlib import Path

OUT = Path("public/samples/pdf-b23")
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
def image(w, h):
    return stream("." * (w*h),
                  f"/Type /XObject /Subtype /Image /Width {w} /Height {h} /ColorSpace /DeviceGray /BitsPerComponent 8")
def anno(kind, rect, q):
    return f"<< /Type /Annot /Subtype /{kind} /Rect [{rect}] {q} /Contents (PRIVATE_B23_ANNOT_TEXT) >>"
write("check-preview-coverage", [
    catalog(), "<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /MediaBox [0 0 320 240] >>",
    page("/Thumb 5 0 R"), page(), image(4, 3),
])
write("check-unusable-preview-reference", [
    catalog(), pages1, page("/Thumb 4 0 R"),
    stream("q Q", "/Type /XObject /Subtype /Form /BBox [0 0 10 10]"),
])
write("reused-header-image", [
    catalog(), "<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /MediaBox [0 0 320 240] /Resources << /XObject << /PRIVATE_B23_LOGO 5 0 R >> >> >>",
    "<< /Type /Page /Parent 2 0 R >>", "<< /Type /Page /Parent 2 0 R >>", image(4, 2),
])
write("compare-image-resource-sizes", [
    catalog(), pages1, "<< /Type /Page /Parent 2 0 R /Resources << /XObject << /PRIVATE_B23_FIRST 4 0 R /PRIVATE_B23_SECOND 5 0 R /PRIVATE_B23_FORM 6 0 R >> >> >>",
    image(2, 2), image(6, 2), stream("q Q", "/Type /XObject /Subtype /Form /BBox [0 0 10 10]"),
])
write("review-highlight-beyond-click-box", [
    catalog(), pages1, page("/Annots [4 0 R 5 0 R]"),
    anno("Highlight", "10 20 55 30", "/QuadPoints [10 20 50 20 50 28 10 28]"),
    anno("Highlight", "10 20 40 30", "/QuadPoints [10 20 50 20 50 28 10 28]"),
])
write("review-missing-and-flat-review-marks", [
    catalog(), pages1, page("/Annots [4 0 R 5 0 R 6 0 R]"),
    anno("Text", "10 10 15 15", ""),
    anno("Underline", "10 20 40 30", ""),
    anno("StrikeOut", "10 20 40 30", "/QuadPoints [10 20 20 20 30 20 40 20]"),
])
