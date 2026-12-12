"""Rebuild six small, wholly synthetic classic-table PDF examples."""
from pathlib import Path

OUT = Path("public/samples/pdf-b25")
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
pages2 = "<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /MediaBox [0 0 320 240] >>"
pages3 = "<< /Type /Pages /Count 3 /Kids [3 0 R 4 0 R 5 0 R] /MediaBox [0 0 320 240] >>"
write("form-navigation-with-two-orders",[
    catalog(),pages2,page("/Tabs /R /Annots [5 0 R 6 0 R]"),page("/Tabs /C /Annots [7 0 R]"),
    "<< /Type /Annot /Subtype /Widget /Rect [10 10 90 20] /T (PRIVATE_B25_FIELD) >>",
    "<< /Type /Annot /Subtype /Link /Rect [10 30 90 40] /Dest [4 0 R /Fit] >>",
    "<< /Type /Annot /Subtype /Widget /Rect [10 10 90 20] >>"
])
write("handout-with-one-undeclared-order",[
    catalog(),pages2,page("/Tabs /S"),page("/Annots [5 0 R]"),
    "<< /Type /Annot /Subtype /Link /Rect [10 10 90 20] /Dest [3 0 R /Fit] >>"
])
write("print-only-cover-and-answer-key",[
    catalog("/ViewerPreferences << /PrintPageRange [1 1 3 3] /NumCopies 2 /Duplex /DuplexFlipLongEdge /PickTrayByPDFSize true >>"),
    pages3,page(),page(),page()
])
write("print-range-exceeds-shortened-proof",[
    catalog("/ViewerPreferences 5 0 R"),pages2,page(),page(),
    "<< /PrintPageRange [1 3] /NumCopies 0 /Duplex /Simplex /PickTrayByPDFSize false >>"
])
write("timed-loop-with-manual-ending",[
    catalog(),pages2,page("/Dur 4.5 /Trans << /S /Fade /D 0.5 >>"),page()
])
write("transition-is-not-an-advance-time",[
    catalog(),pages2,page("/Trans 5 0 R"),page("/Dur -3 /Trans << /S /PRIVATE_B25_EFFECT /D -1 >>"),
    "<< /S /Wipe /D 1.25 >>"
])
