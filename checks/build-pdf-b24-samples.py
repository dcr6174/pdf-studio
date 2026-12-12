"""Rebuild six small, wholly synthetic classic-table PDF examples."""
from pathlib import Path

OUT = Path("public/samples/pdf-b24")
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
write("reader-spread-and-bookmarks",[
    catalog("/PageLayout /TwoPageLeft /PageMode /UseOutlines /ViewerPreferences << /FitWindow false /CenterWindow true /DisplayDocTitle true >> /OpenAction [3 0 R /Fit]"),pages1,page()
])
write("reader-full-screen-with-undeclared-layout",[
    catalog("/PageMode /FullScreen /ViewerPreferences 4 0 R"),pages1,page(),"<< /FitWindow true /DisplayDocTitle false >>"
])
write("cover-and-body-transparency-declarations",[
    catalog(),pages2,page("/Group << /S /Transparency /CS /DeviceRGB /I true /K false >>"),page()
])
write("check-two-page-blending-spaces",[
    catalog(),pages2,page("/Group 5 0 R"),page("/Group << /S /Transparency /CS /DeviceCMYK /I false /K true >>"),
    "<< /S /Transparency /CS /DeviceGray >>"
])
def link(entry):
    return f"<< /Type /Annot /Subtype /Link /Rect [10 10 90 20] {entry} >>"
write("internal-menu-and-web-link",[
    catalog(),pages1,page("/Annots [4 0 R 5 0 R 6 0 R]"),
    link("/Dest [3 0 R /Fit]"),link("/A << /S /URI /URI (https://example.invalid/PRIVATE_B24) >>"),
    "<< /Type /Annot /Subtype /Text /Rect [10 25 30 45] /Contents (PRIVATE_B24_COMMENT) >>"
])
write("external-manual-and-incomplete-link",[
    catalog(),pages1,page("/Annots [4 0 R 5 0 R 6 0 R]"),
    link("/A << /S /GoToR /F (PRIVATE_B24_MANUAL.pdf) /D [0 /Fit] >>"),
    link(""), link("/Dest /PRIVATE_B24_INTERNAL /A << /S /GoTo /D [3 0 R /Fit] >>")
])
