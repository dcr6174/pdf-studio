#!/usr/bin/env python3
"""Write public/test-fixtures/compress-text-heavy.pdf: 23 pages of text, content
streams stored uncompressed so a lossless repack has real work to do, and a size
close to a megabyte so a compressor has something to win.

Standard library only, deterministic: the same bytes come out every run.
"""
import os
import zlib

PAGES = 23
TARGET_BYTES = 1_008_980
OPENING = "PDF Studio compress fixture alpha."
FILLER = (
    "The compression fixture repeats ordinary sentences so the content stream is "
    "large enough to be worth repacking. A lossless pass can drop the redundant "
    "spacing and rebuild the stream with a flate filter, while a raster pass would "
    "lose the selectable text this fixture exists to protect."
)


def content_stream(page: int, padding: int) -> bytes:
    lines = ["BT", "/F1 11 Tf", "14 TL", "56 780 Td"]
    if page == 1:
        lines.append("(%s) Tj T*" % OPENING)
    lines.append("(Page %d of %d - PDF Studio compress fixture) Tj T*" % (page, PAGES))
    for index in range(28):
        # A different but deterministic sentence order on every page.
        offset = (page * 7 + index * 3) % 5
        words = FILLER.split()
        sentence = " ".join(words[offset:] + words[:offset])
        lines.append("(%s) Tj T*" % sentence)
    lines.append("ET")
    body = "\n".join(lines)
    return body.encode("ascii") + b" " * padding


def build() -> bytes:
    """Object 1 is the catalogue, 2 the page tree, 3 the font, then two objects
    per page: the page dictionary and its uncompressed content stream."""
    def assemble(padding: int) -> bytes:
        streams = [content_stream(page + 1, padding if page == PAGES - 1 else 0) for page in range(PAGES)]
        kids = " ".join("%d 0 R" % (4 + index * 2) for index in range(PAGES))
        out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets: list[int] = []
        def write(number: int, body: bytes) -> None:
            offsets.append(len(out))
            out.extend(b"%d 0 obj\n" % number)
            out.extend(body)
            out.extend(b"\nendobj\n")
        write(1, b"<< /Type /Catalog /Pages 2 0 R >>")
        write(2, ("<< /Type /Pages /Count %d /Kids [%s] >>" % (PAGES, kids)).encode("ascii"))
        write(3, b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
        for index in range(PAGES):
            page_no = index + 1
            page_object = 4 + index * 2
            content_object = page_object + 1
            write(page_object, (
                "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
                "/Resources << /Font << /F1 3 0 R >> >> /Contents %d 0 R >>" % content_object
            ).encode("ascii"))
            stream = streams[index]
            write(content_object, b"<< /Length %d >>\nstream\n" % len(stream) + stream + b"\nendstream")
        xref = len(out)
        out.extend(b"xref\n0 %d\n0000000000 65535 f \n" % (len(offsets) + 1))
        for offset in offsets:
            out.extend(b"%010d 00000 n \n" % offset)
        out.extend(b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(offsets) + 1, xref))
        return bytes(out)

    result = assemble(0)
    padding = TARGET_BYTES - len(result)
    result = assemble(padding)
    # The xref offsets shift with the padding, so repeat until the size lands.
    for _ in range(4):
        difference = TARGET_BYTES - len(result)
        if difference == 0:
            break
        padding += difference
        result = assemble(padding)
    return result


def main() -> int:
    target = os.path.join("public", "test-fixtures", "compress-text-heavy.pdf")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    data = build()
    with open(target, "wb") as handle:
        handle.write(data)
    print("wrote %s (%d bytes, %d pages)" % (target, len(data), PAGES))
    return 0 if len(data) == TARGET_BYTES else 1


if __name__ == "__main__":
    raise SystemExit(main())
