"""Verify the CSV header workflow on the built public application."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
route = "/utilities/csv-header-compare"
guide_paths = [
    "/utilities/guides/check-csv-header-after-export-update",
    "/utilities/guides/verify-csv-vendor-header-before-import",
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (1366, 360):
        context = browser.new_context(viewport={"width": width, "height": 860}, is_mobile=width == 360,
                                      has_touch=width == 360, accept_downloads=True)
        page = context.new_page()
        writes = []
        page.on("request", lambda req: writes.append(req.url) if req.method not in ("GET", "HEAD", "OPTIONS") and not req.url.endswith("/api/analytics") else None)
        for path in guide_paths:
            assert page.goto(origin + path, wait_until="networkidle").status == 200
            first, second, output = page.locator("main article pre").all_text_contents()
            page.get_by_role("link", name="Open Compare CSV headers").click()
            page.wait_for_load_state("networkidle")
            assert page.url.endswith(route)
            expect(page.locator(f'a[href="{path}"]')).to_be_visible()
            control = page.locator('input[type="file"]')
            control.set_input_files([
                {"name":"reference.csv", "mimeType":"text/csv", "buffer":first.encode()},
                {"name":"candidate.csv", "mimeType":"text/csv", "buffer":second.encode()},
            ])
            page.get_by_role("button", name="Compare headers", exact=True).click()
            expect(page.get_by_role("textbox", name="Result")).to_contain_text(output)
            with page.expect_download() as download:
                page.get_by_role("button", name="Download file", exact=True).click()
            assert download.value.suggested_filename == "pdf-studio-csv-header-comparison.json"
            assert Path(download.value.path()).read_text() == output + "\n"
            expect(page.get_by_text("Reference: reference.csv")).to_be_visible()
            page.get_by_role("button", name="Swap reference and candidate").click()
            expect(page.get_by_text("Reference: candidate.csv")).to_be_visible()
            expect(page.get_by_text("Candidate: reference.csv")).to_be_visible()
            expect(page.get_by_role("textbox", name="Result")).to_have_value("")
            expect(page.get_by_role("button", name="Download report", exact=True)).to_be_disabled()
            page.get_by_role("button", name="Compare headers", exact=True).click()
            reversed_report = json.loads(output)
            reversed_report["added"], reversed_report["removed"] = reversed_report["removed"], reversed_report["added"]
            reversed_report["referenceColumns"], reversed_report["candidateColumns"] = reversed_report["candidateColumns"], reversed_report["referenceColumns"]
            with page.expect_download() as reversed_download:
                page.get_by_role("button", name="Download file", exact=True).click()
            assert json.loads(Path(reversed_download.value.path()).read_text()) == reversed_report
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
        control.set_input_files([
            {"name":"reference.csv", "mimeType":"text/csv", "buffer":b"id,team\n001,East"},
            {"name":"duplicate.csv", "mimeType":"text/csv", "buffer":b"id,id\n001,002"},
        ])
        page.get_by_role("button", name="Compare headers", exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("Candidate file: Use unique column names")
        expect(page.get_by_role("button", name="Download report", exact=True)).to_be_disabled()
        page.get_by_role("button", name="Swap reference and candidate").click()
        page.get_by_role("button", name="Compare headers", exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("Reference file: Use unique column names")
        assert not writes, writes
        print(f"PASS {width}: CSV header changes and match, real JSON, quoted Unicode, rejected duplicate headers and local processing.")
        context.close()
    browser.close()
