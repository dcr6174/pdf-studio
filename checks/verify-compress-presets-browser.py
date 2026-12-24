"""Compress every preset with one text-heavy real file, in a browser, on the built site.

Input: public/test-fixtures/compress-text-heavy.pdf (synthetic, ~1 MB, 23 pages,
uncompressed content streams so a lossless repack has real work to do).
Each preset must never enlarge the file, and the lossless preset must shrink it.
Page count and selectable text are checked on the download itself.
"""
import os
import re
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright
from pypdf import PdfReader

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8787").rstrip("/")
fixture = Path("public/test-fixtures/compress-text-heavy.pdf")
fixture_bytes = fixture.read_bytes()
presets = [("compact", "Keep quality", True), ("images", "Balanced", False), ("image-small", "Smaller file", False)]
only = set(sys.argv[2:]) if len(sys.argv) > 2 else None
if only:
    presets = [preset for preset in presets if preset[0] in only]
out_dir = Path(os.getenv("SCREENSHOT_DIR") or tempfile.mkdtemp(prefix="compress-presets-"))
out_dir.mkdir(parents=True, exist_ok=True)
failures = []


def select_preset(page, value):
    radio = page.locator(f'input[type=radio][value="{value}"]')
    if radio.count() and radio.first.is_visible():
        radio.first.check()
        return "radio"
    select = page.locator("select")
    for index in range(select.count()):
        if select.nth(index).locator(f'option[value="{value}"]').count():
            select.nth(index).select_option(value)
            return "select"
    raise AssertionError(f"no control for preset {value}")


def run(page, value):
    page.goto(origin + "/tools/compress-pdf", wait_until="load", timeout=60000)
    page.locator('input[type=file][accept*="pdf"]').first.set_input_files(str(fixture))
    page.wait_for_timeout(2500)
    control = select_preset(page, value)
    page.get_by_role("button", name="Compress PDF").last.click()
    page.wait_for_selector("text=/has been compressed|already compact|Your PDF is ready/i", timeout=120000)
    with page.expect_download(timeout=60000) as caught:
        page.get_by_role("button", name=re.compile(r"^Download (compressed|processed) PDF$")).first.click()
    download = caught.value
    saved = out_dir / f"compress-{value}.pdf"
    download.save_as(saved)
    data = saved.read_bytes()
    reader = PdfReader(saved)
    text = (reader.pages[0].extract_text() or "") if reader.pages else ""
    return control, data, len(reader.pages), text


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (1366, 390):
        context = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=width < 600,
                                      has_touch=width < 600, accept_downloads=True)
        page = context.new_page()
        for value, label, must_shrink in presets:
            if width == 390 and value != "compact":
                continue
            try:
                control, data, pages, text = run(page, value)
                problems = []
                if len(data) > len(fixture_bytes):
                    problems.append(f"output larger than input ({len(data)} > {len(fixture_bytes)})")
                if must_shrink and len(data) >= len(fixture_bytes):
                    problems.append("lossless preset did not shrink the file")
                if pages != 23:
                    problems.append(f"page count {pages}, expected 23")
                if value in ("compact", "images") and "compress fixture alpha" not in text.lower():
                    problems.append("selectable text lost")
                line = (f"{'PASS' if not problems else 'FAIL'} {width}px {value} ({control}): "
                        f"{len(fixture_bytes)} -> {len(data)} bytes ({100 * (1 - len(data) / len(fixture_bytes)):.1f}% smaller), "
                        f"{pages} pages, text {'kept' if 'compress fixture alpha' in text.lower() else 'gone'}")
                print(line + ("" if not problems else " :: " + "; ".join(problems)), flush=True)
                if problems:
                    failures.append(line)
            except Exception as error:
                message = f"FAIL {width}px {value}: {type(error).__name__}: {str(error)[:200]}"
                print(message, flush=True)
                failures.append(message)
        context.close()
    browser.close()

print(f"{len(failures)} failure(s) across {len(presets)} presets" + ("" if not failures else "\n" + "\n".join(failures)))
sys.exit(1 if failures else 0)
