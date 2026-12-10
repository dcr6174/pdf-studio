"""Reproduce the synthetic, non-identifying guide files with pypdf."""
from pathlib import Path
from pypdf import PdfWriter
from pypdf.generic import FloatObject, NameObject, NumberObject, RectangleObject

samples = Path(__file__).resolve().parent.parent / "public" / "samples"

def write(name, geometries):
    doc = PdfWriter()
    doc.pdf_header = "%PDF-1.7"
    for media, crop, trim, bleed, scale in geometries:
        page = doc.add_blank_page(360, 504)
        for key, box in [("Media", media), ("Crop", crop), ("Trim", trim), ("Bleed", bleed)]:
            if box is not None:
                page[NameObject("/" + key + "Box")] = RectangleObject(box)
        if scale != 1:
            page[NameObject("/UserUnit")] = FloatObject(scale)
            page[NameObject("/Rotate")] = NumberObject(90)
    with (samples / name).open("wb") as file:
        doc.write(file)

write("print-bleed-two-card-sides.pdf", [
    ([0, 0, 360, 504], [20, 20, 340, 484], [24, 24, 336, 480], [12, 12, 348, 492], 1),
    ([0, 0, 360, 504], None, [24, 24, 336, 480], [19, 12, 348, 492], 1),
])
write("print-bleed-missing-and-outside.pdf", [
    ([-10, -10, 350, 494], None, [8, 8, 330, 474], None, 1),
    ([-10, -10, 350, 494], None, [2, 2, 338, 482], [-12, -8, 348, 492], 2),
])
