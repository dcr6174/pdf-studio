"""Open two independent PDFs from the converter and reopen the reviewed Excel outputs."""
import io
import os
import sys
from pathlib import Path

from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright
from reportlab.pdfgen import canvas

origin = sys.argv[1].rstrip("/")
destination = origin + "/utilities/pdf-table-region-review"


def fixture(name, code, quantity):
    stream = io.BytesIO()
    pdf = canvas.Canvas(stream, pagesize=(400, 400))
    pdf.setFont("Helvetica", 12)
    for y, columns in [(310, ("Code", "Qty")), (285, (code, quantity))]:
        pdf.drawString(44, y, columns[0])
        pdf.drawString(240, y, columns[1])
    pdf.save()
    # A genuine PDF may have a generic name and MIME type supplied by the OS.
    return dict(name=name, mimeType="application/octet-stream", buffer=stream.getvalue())


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1366):
        context = browser.new_context(
            viewport={"width": width, "height": 900},
            has_touch=width == 360,
            is_mobile=width == 360,
            accept_downloads=True,
            service_workers="block",
        )
        writes = []

        def guard(route):
            request = route.request
            safe = request.method in ("GET", "HEAD") and not request.post_data_buffer
            if not safe:
                writes.append(request.url)
            if safe and request.url.startswith(origin + "/"):
                route.continue_()
            else:
                route.abort()

        context.route("**/*", guard)
        page = context.new_page()
        assert page.goto(origin + "/convert").ok
        files = [("March inventory.pdf", "007", "4"), ("April scan.bin", "008", "3")]
        page.locator('main input[type="file"]').set_input_files([fixture(*entry) for entry in files])
        children = []
        for filename, _, _ in files:
            with context.expect_page(timeout=10000) as popup:
                page.get_by_role("button", name=f"Review {filename} for Excel", exact=True).click()
            children.append(popup.value)
        # No change to the queue, and no fake PDF → XLSX output selector.
        assert page.url == origin + "/convert"
        expect(page.get_by_text("2 files", exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        for child, (filename, code, qty) in reversed(list(zip(children, files))):
            child.wait_for_url(destination, timeout=25000)
            expect(child.get_by_text(filename + " · 1 page", exact=True)).to_be_visible(timeout=25000)
            child.get_by_role("button", name="Read table rows", exact=True).click()
            expect(child.get_by_role("textbox", name="Row 2, column 1")).to_have_value(code)
            child.get_by_text("Spreadsheet options", exact=True).click()
            child.get_by_role("checkbox", name="Use first included row as column names").check()
            child.get_by_role("checkbox", name="Column 2 as numbers").check()
            with child.expect_download() as download:
                child.get_by_role("button", name="Download XLSX", exact=True).click()
            with Path(download.value.path()).open("rb") as result:
                book = load_workbook(result)
                sheet = book["Reviewed PDF rows"]
                assert list(sheet.values) == [("Source page", "Code", "Qty"), (1, code, int(qty))]
                assert sheet["B2"].data_type == "s" and sheet["C2"].data_type == "n"
            assert child.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert not writes, writes
        context.close()
        print(f"PASS {width}px: each PDF opened in its own tab and produced a verified XLSX", flush=True)
    browser.close()
