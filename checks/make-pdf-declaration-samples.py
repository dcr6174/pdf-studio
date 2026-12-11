"""Deterministic original PDF 1.7 catalog fixtures (not print standards samples)."""
from pathlib import Path

folder = Path(__file__).resolve().parents[1] / "public/samples/pdf-declarations"
folder.mkdir(parents=True, exist_ok=True)


def make(name, count, catalog):
    start = count + 3
    pointers = " ".join(f"{i} 0 R" for i in range(3, start))
    addition, extras = catalog(start)
    objects = [
        f"<< /Type /Catalog /Pages 2 0 R {addition} >>",
        f"<< /Type /Pages /Count {count} /Kids [{pointers}] >>",
        *["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 360 240] >>"] * count,
        *extras,
    ]
    data = bytearray(b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n")
    offsets = []
    for i, value in enumerate(objects, 1):
        offsets.append(len(data))
        data.extend(f"{i} 0 obj\n{value}\nendobj\n".encode("latin1"))
    xref = len(data)
    data.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
    data.extend("".join(f"{p:010d} 00000 n \n" for p in offsets).encode())
    data.extend(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    (folder / (name + ".pdf")).write_bytes(data)


make("proposal-front-matter", 5, lambda n: (
    f"/PageLabels << /Kids [{n} 0 R {n+1} 0 R] >>",
    ["<< /Limits [0 0] /Nums [0 << /S /r >>] >>",
     "<< /Limits [2 2] /Nums [2 << /S /D /P (Main-) /St 1 >>] >>"],
))
make("appendix-label-collision", 4, lambda _: (
    "/PageLabels << /Nums [0 << /S /A /P (Appendix-) /St 26 >> 2 << /S /A /P (Appendix-) /St 26 >>] >>", [],
))
make("draft-layer-switches", 1, lambda n: (
    f"/OCProperties << /OCGs [{n} 0 R {n+1} 0 R {n+2} 0 R] /D << /BaseState /ON /OFF [{n+1} 0 R] /Locked [{n} 0 R] >> >>",
    ["<< /Type /OCG /Name (Artwork) >>", "<< /Type /OCG /Name (Draft comments) >>", "<< /Type /OCG /Name (Page furniture) >>"],
))
make("production-layer-configs", 1, lambda n: (
    f"/OCProperties << /OCGs [{n} 0 R {n+1} 0 R] /D << /BaseState /OFF /ON [{n} 0 R] /AS [<< /Event /Print /OCGs [{n+1} 0 R] /Category [/Print] >>] >> /Configs [<< /Name (Review) /BaseState /ON >>] >>",
    ["<< /Type /OCG /Name (Customer artwork) >>", "<< /Type /OCG /Name (Internal guide) /Usage << /Print << /PrintState /ON >> >> >>"],
))
make("named-print-condition", 1, lambda _: (
    "/OutputIntents [<< /Type /OutputIntent /S /GTS_PDFX /OutputConditionIdentifier (Proof target) >>]", [],
))
make("embedded-profile-marker", 1, lambda n: (
    f"/OutputIntents [<< /Type /OutputIntent /S /GTS_PDFX /OutputConditionIdentifier (Fixture CMYK) /DestOutputProfile {n} 0 R >>]",
    ["<< /N 4 /Length 24 >>\nstream\nnot-a-colour-profile-xyz\nendstream"],
))
