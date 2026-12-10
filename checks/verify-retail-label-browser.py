"""Test actual tool downloads with Poppler, Pillow, Playwright and system libzbar."""
import ctypes as c
import ctypes.util
import io
import os
import sys
import subprocess
from tempfile import TemporaryDirectory
from pypdf import PdfReader
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

library = ctypes.util.find_library("zbar")
assert library, "Install system libzbar to decode the rendered exports."
zbar = c.CDLL(library)

def signature(name, restype, *args):
    call = getattr(zbar, name)
    call.argtypes, call.restype = args, restype
    return call

ptr, uns = c.c_void_p, c.c_uint
scanner_create = signature("zbar_image_scanner_create", ptr)
scanner_destroy = signature("zbar_image_scanner_destroy", None, ptr)
configure = signature("zbar_image_scanner_set_config", c.c_int, ptr, c.c_int, c.c_int, c.c_int)
image_create = signature("zbar_image_create", ptr)
image_destroy = signature("zbar_image_destroy", None, ptr)
image_size = signature("zbar_image_set_size", None, ptr, uns, uns)
image_format = signature("zbar_image_set_format", None, ptr, c.c_ulong)
image_data = signature("zbar_image_set_data", None, ptr, ptr, c.c_ulong, ptr)
scan = signature("zbar_scan_image", c.c_int, ptr, ptr)
first = signature("zbar_image_first_symbol", ptr, ptr)
symbol_type = signature("zbar_symbol_get_type", c.c_int, ptr)
symbol_data = signature("zbar_symbol_get_data", c.c_char_p, ptr)

def decode(png, expected_type):
    pixels = Image.open(io.BytesIO(png)).convert("L")
    data = c.create_string_buffer(pixels.tobytes())
    scanner, image = scanner_create(), image_create()
    try:
        assert configure(scanner, 0, 0, 0) == 0
        assert configure(scanner, expected_type, 0, 1) == 0
        # ZBar needs the EAN-13 decoder enabled to report its zero-prefix UPC-A variant.
        assert configure(scanner, 13, 0, 1) == 0
        image_format(image, int.from_bytes(b"Y800", "little"))
        image_size(image, pixels.width, pixels.height)
        image_data(image, data, len(data) - 1, None)
        assert scan(scanner, image) == 1, (expected_type, pixels.size)
        symbol = first(image)
        assert symbol_type(symbol) == expected_type, (expected_type, symbol_type(symbol))
        return symbol_data(symbol).decode("ascii")
    finally:
        image_destroy(image)
        scanner_destroy(scanner)

def verify_print(pdf_file, paper, pages):
    width, height = paper
    density = 300 / 25.4
    x0, y0 = (width - 184) / 2, (height - 256) / 2
    reader = PdfReader(pdf_file)
    assert len(reader.pages) == len(pages)
    for i, (page, expected) in enumerate(zip(reader.pages, pages, strict=True), 1):
        assert abs(float(page.mediabox.width) - width * 72 / 25.4) < 0.001
        assert abs(float(page.mediabox.height) - height * 72 / 25.4) < 0.001
        with TemporaryDirectory() as temp:
            prefix = Path(temp) / "proof"
            subprocess.run(["pdftoppm", "-r", "300", "-png", "-f", str(i), "-l", str(i),
                            "-singlefile", str(pdf_file), str(prefix)], check=True, capture_output=True)
            raster = Image.open(prefix.with_suffix(".png")).convert("L")
            factor = density
            for slot, (kind, digits) in enumerate(expected):
                left = x0 + (slot % 3) * 62.5 + (59 - 37.29) / 2
                top = y0 + (slot // 3) * 37 + (34 - 26.73) / 2
                # Blank quiet zones must remain inside the full 37.29mm symbol crop.
                symbol = raster.crop(tuple(round(z * factor) for z in (left, top, left + 37.29, top + 26.73)))
                row = [symbol.getpixel((x, symbol.height // 2)) for x in range(symbol.width)]
                ink = [x for x, pixel in enumerate(row) if pixel < 128]
                expected_left = (11 if kind == 13 else 9) * 0.33 * factor
                expected_right = (7 if kind == 13 else 9) * 0.33 * factor
                assert abs(ink[0] - expected_left) < 2, (kind, ink[0], expected_left)
                assert abs(symbol.width - 1 - ink[-1] - expected_right) < 2
                output = io.BytesIO()
                symbol.save(output, "PNG")
                assert decode(output.getvalue(), kind) == digits

base = sys.argv[1].rstrip("/")
path = base + "/utilities/retail-barcode-label-sheet"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for narrow in (False, True):
        viewport = {"width": 365, "height": 800} if narrow else {"width": 1366, "height": 900}
        page = browser.new_page(viewport=viewport, is_mobile=narrow, has_touch=narrow, accept_downloads=True)
        if not narrow:
            page.goto(base + "/utilities", wait_until="networkidle")
            page.get_by_role("searchbox", name="Search utilities").fill("retail barcode label sheet")
            page.get_by_role("link", name="Retail Barcode Label Sheet").first.click()
            page.wait_for_load_state("networkidle")
        else:
            page.goto(path, wait_until="networkidle")
        expect(page.get_by_role("heading", name="Retail Barcode Label Sheet")).to_be_visible()
        lines = page.get_by_label("Barcodes and copies")
        lines.fill("UPCA 036000291453")
        page.get_by_role("button", name="Preview labels").click()
        expect(page.get_by_role("alert")).to_contain_text("check digit should be 2")
        expect(page.get_by_role("button", name="Download label PDF")).to_have_count(0)
        page.get_by_role("button", name=f"Try example {2 if narrow else 1}").click()
        expect(page.get_by_text("23 labels · 2 pages · US Letter" if narrow else "5 labels · 1 page · A4")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download label PDF").click()
        download = pending.value
        assert download.suggested_filename == f"pdf-studio-retail-label-sheet-{'letter' if narrow else 'a4'}.pdf"
        upc = (12, "036000291452")
        if narrow:
            verify_print(Path(download.path()), (215.9, 279.4), [[upc] * 21, [upc] * 2])
        else:
            verify_print(Path(download.path()), (210, 297), [[(13, "4006381333931")] * 3 + [upc] * 2])
        for slug in ("mix-two-retail-codes-on-a4", "continue-upc-labels-on-letter"):
            assert page.goto(path + "/guides/" + slug).ok
            expect(page.get_by_role("heading", name="Check the PDF")).to_be_visible()
        page.close()
    browser.close()
print("PASS: wide A4 and narrow Letter workflow, both guide routes, 28 decoded PDF labels across 3 pages, PDF paper size and measured quiet zones.")
