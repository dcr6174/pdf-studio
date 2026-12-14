"""Exercise both Word PDF modes using real DOCX and independently opened PDFs."""
import io
import os
import re
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import fitz
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
proxy = os.environ.get("HTTPS_PROXY") if origin.startswith("https://") else None
samples = Path(__file__).parents[1] / "public/samples"
handover = (samples / "word-shift-handover-v1.docx").read_bytes()
checklist = (samples / "word-workshop-checklist-v1.docx").read_bytes()
merged = io.BytesIO()
with ZipFile(io.BytesIO(handover)) as source, ZipFile(merged, "w", ZIP_DEFLATED) as target:
    for name in source.namelist():
        data = source.read(name)
        if name == "word/document.xml":
            assert b"<w:tcW" in data
            data = data.replace(b"<w:tcW", b'<w:gridSpan w:val="2"/><w:tcW', 1)
        target.writestr(name, data)


def set_structure(row, paper):
    expect(row.get_by_label("PDF layout")).to_have_value("text")
    row.get_by_label("PDF layout").select_option("structured")
    expect(row.get_by_label("Text size")).to_have_count(0)
    expect(row.get_by_text("unmerged tables", exact=False)).to_be_visible()
    row.get_by_label("Paper size").select_option(paper)


def download(page, row):
    with page.expect_download() as event:
        row.locator(".uc-download").click()
    assert event.value.suggested_filename.endswith(".pdf")
    return fitz.open(event.value.path())


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                args=["--no-sandbox", "--disable-dev-shm-usage"],
                                proxy={"server": proxy} if proxy else None)
    for width in (360, 1366):
        context = browser.new_context(
            viewport={"width": width, "height": 850}, has_touch=width < 500,
            is_mobile=width < 500, accept_downloads=True,
            service_workers="block", ignore_https_errors=bool(proxy),
        )
        writes = []

        def guard(route):
            request = route.request
            safe = request.method in ("GET", "HEAD") and not request.post_data_buffer
            if not safe and not request.url.startswith(origin + "/cdn-cgi/challenge-platform/"):
                writes.append(request.url)
            if safe and request.url.startswith(origin + "/"):
                route.continue_()
            else:
                route.abort()

        context.route("**/*", guard)
        page = context.new_page()
        assert page.goto(origin + "/convert").ok
        page.wait_for_selector("html[data-ready]")
        page.locator('.uc input[type="file"]').set_input_files([
            dict(name="Shift handover.docx", mimeType="application/octet-stream", buffer=handover),
            dict(name="Workshop checklist.docx", mimeType="application/octet-stream", buffer=checklist),
            dict(name="Merged table.docx", mimeType="application/octet-stream", buffer=merged.getvalue()),
        ])
        rows = [page.locator(".uc-row").filter(has_text=name) for name in (
            "Shift handover.docx", "Workshop checklist.docx", "Merged table.docx",
        )]
        for row in rows:
            row.get_by_role("button", name="PDF For printing").click()
            expect(row.get_by_label("Text size")).to_be_visible()
        set_structure(rows[0], "letter")
        set_structure(rows[1], "a4")
        set_structure(rows[2], "a4")
        page.get_by_role("button", name="Convert 3 files", exact=True).click()
        expect(rows[2].get_by_role("alert")).to_contain_text("merged cells", timeout=45000)
        expect(rows[2].locator(".uc-download")).to_have_count(0)
        with download(page, rows[0]) as pdf:
            assert pdf.page_count == 1 and pdf[0].rect.width == 612 and pdf[0].rect.height == 792
            assert "Shift handover" in pdf[0].get_text() and pdf[0].get_drawings()
            item = pdf[0].search_for("Sealed kits")[0]
            quantity = pdf[0].search_for("12")[0]
            assert abs(item.y0 - quantity.y0) < 1 and quantity.x0 - item.x0 > 150
        with download(page, rows[1]) as pdf:
            assert pdf.page_count == 2 and abs(pdf[0].rect.width - 841.89) < .1
            assert "Workshop overview" in pdf[0].get_text() and "Room reset" not in pdf[0].get_text()
            assert "Room reset" in pdf[1].get_text() and "café" in pdf[1].get_text()
        rows[2].get_by_label("PDF layout").select_option("text")
        expect(rows[2].get_by_label("Text size")).to_be_visible()
        page.get_by_role("button", name=re.compile(r"^Convert( to PDF)?$")).click()
        with download(page, rows[2]) as pdf:
            assert "Shift handover" in pdf[0].get_text() and not pdf[0].get_drawings()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert not writes, writes
        context.close()
        print(f"PASS {width}px: local Word table geometry, page breaks, rejection and text retry.", flush=True)
    browser.close()
