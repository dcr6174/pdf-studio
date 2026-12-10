"""Real route/download check. Requires Chromium, Pillow and system libzbar."""
import base64
import ctypes as c
import ctypes.util
import io
import os
import re
import shutil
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

base = os.environ.get("BASE_URL", "http://127.0.0.1:4341")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"), args=["--no-sandbox"],
    )
    for width, height in ((1366, 900), (360, 760)):
        page = browser.new_page(viewport={"width": width, "height": height})
        writes = []
        page.on("request", lambda req: writes.append(req.url)
                if req.method not in {"GET", "HEAD", "OPTIONS"} else None)
        page.goto(base + "/utilities/barcode-generator", wait_until="networkidle", timeout=120000)
        expect(page.get_by_role("heading", name="EAN-13 and UPC-A Barcode Generator")).to_be_visible()
        for fmt, label, good, bad, expected_type in (
            ("ean13", "EAN-13", "4006381333931", "4006381333932", 13),
            ("upca", "UPC-A", "036000291452", "036000291453", 12),
        ):
            page.get_by_label("Format", exact=True).select_option(fmt)
            digits = page.get_by_label("Barcode digits")
            digits.fill(bad)
            expect(page.get_by_role("alert")).to_contain_text("check digit should be " + good[-1])
            page.get_by_role("button", name="Try " + label + " sample").click()
            expect(page.get_by_role("img", name=label + " barcode " + good)).to_be_visible()
            digits.fill(good)
            expect(page.get_by_text(good + " · Check digit verified")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            for kind in ("svg", "png"):
                with page.expect_download() as pending:
                    page.get_by_role("button", name="Download " + kind.upper()).click()
                assert pending.value.suggested_filename == "pdf-studio-" + fmt + "-barcode." + kind
                output = Path(pending.value.path()).read_bytes()
                if kind == "svg":
                    assert b'width="37.29mm"' in output
                    raster = browser.new_page(viewport={"width": 740, "height": 520})
                    uri = "data:image/svg+xml;base64," + base64.b64encode(output).decode("ascii")
                    raster.set_content(f'<img alt="" src="{uri}" width="678" height="486">')
                    raster.wait_for_function("document.images[0].complete && document.images[0].naturalWidth > 0")
                    output = raster.locator("img").screenshot()
                    raster.close()
                assert decode(output, expected_type) == good
        assert not writes, writes
        page.get_by_role("link", name="Make an EAN-13 proof from 12 digits").click()
        expect(page).to_have_url(re.compile(r"/guides/make-an-ean-13-proof$"), timeout=60000)
        expect(page.get_by_role("link", name="Open Barcode Generator")).to_be_visible()
        page.get_by_role("link", name="Verify a UPC-A number before designing a label").click()
        expect(page.get_by_role("heading", name="Verify a UPC-A number before designing a label")).to_be_visible()
        page.close()
    browser.close()
print("PASS: wide and 360px real routes; independently decoded SVG and PNG for both formats, validated inputs and guides, no writes.")
