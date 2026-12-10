"""Test offline pseudonymization against real file inputs and downloaded CSV."""
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base = sys.argv[1].rstrip("/")
url = "/utilities/csv-pseudonymizer"
source = b'sender,receiver,amount\r\n"A,East",B,12.50\r\nB,"A,East",-2\r\nB,,8'
result = b"sender,receiver,amount\r\nPS-000001,PS-000002,12.50\r\nPS-000002,PS-000001,-2\r\nPS-000002,,8"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1280):
        page = browser.new_page(viewport={"width": width, "height": 870}, has_touch=width == 360)
        assert page.goto(base + url, wait_until="networkidle").status == 200
        writes = []
        page.on("request", lambda req: writes.append(req.url) if req.method not in ("GET", "HEAD", "OPTIONS") else None)
        columns = page.get_by_label("Columns to replace (comma-separated)", exact=True)
        columns.fill("sender,receiver")
        file = page.locator('input[type="file"]')
        file.set_input_files({"name": "sample.csv", "mimeType": "text/csv", "buffer": source})
        run = page.get_by_role("button", name="Replace selected IDs")
        expect(run).to_be_enabled()
        run.click()
        expect(page.locator("#everyday-output")).to_have_value(result.decode().replace("\r\n", "\n"))
        download = page.get_by_role("button", name="Download CSV", exact=True)
        with page.expect_download() as downloaded:
            download.click()
        assert downloaded.value.suggested_filename.startswith("pdf-studio-")
        assert Path(downloaded.value.path()).read_bytes() == result
        file.set_input_files({"name": "bad.csv", "mimeType": "text/csv", "buffer": b"malformed\xff"})
        expect(page.get_by_role("alert")).to_contain_text("not UTF-8 CSV")
        expect(download).to_be_disabled()
        file.set_input_files({"name": "formula.csv", "mimeType": "text/csv", "buffer": b"sender,receiver,amount\nA,B,=1+1"})
        expect(run).to_be_enabled()
        run.click()
        expect(page.get_by_role("alert")).to_contain_text("possible formula")
        assert not writes, writes
        nav = page.get_by_role("navigation", name="Worked guides")
        expect(nav.get_by_role("link")).to_have_count(2)
        nav.get_by_role("link", name="Preserve matching sender and receiver IDs in a transfer CSV", exact=False).click()
        expect(page.locator('.utility-guide a[href="' + url + '"]')).to_be_visible()
        expect(page.locator('.utility-guide pre').last).to_contain_text("PS-000001,PS-000002,12.50")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
    browser.close()
print("PASS: local CSV IDs, real branded export, invalid UTF-8/formula handling and two guides on wide and narrow.")
