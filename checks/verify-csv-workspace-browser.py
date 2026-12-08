"""Verify the table tools against a running local build of PDF Studio."""
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    desktop = browser.new_context(accept_downloads=True, permissions=["clipboard-read", "clipboard-write"])
    page = desktop.new_page()
    page.goto(origin + "/utilities")
    page.wait_for_load_state("networkidle")
    page.get_by_role("button", name="Data & spreadsheets", exact=True).click()
    expect(page.locator(".everyday-result-count")).to_contain_text("26 results")
    page.get_by_role("link", name="Build a CSV count pivot table").click()
    page.wait_for_load_state("networkidle")
    page.get_by_role("button", name="Try sample").click()
    expect(page.get_by_label("Row group column")).to_have_value("team")
    expect(page.get_by_label("Column group column")).to_have_value("shift")
    result = page.get_by_role("textbox", name="Result")
    expect(result).to_have_value("team,Count: Day,Count: Night\nOps,2,0\nSales,0,1")
    data = b"team,shift\r\nOps,Day\r\nOps,Day\r\n"
    with page.expect_file_chooser() as chooser:
        page.get_by_role("button", name="Open CSV file").click()
    chooser.value.set_files({"name": "values.csv", "mimeType": "text/csv", "buffer": data})
    expect(page.get_by_role("textbox", name="CSV with headers")).to_have_value("team,shift\nOps,Day\nOps,Day\n")
    expect(result).to_have_value("")
    page.get_by_role("button", name="Run tool").click()
    expect(result).to_have_value("team,Count: Day\nOps,2")
    with page.expect_download() as download:
        page.get_by_role("button", name="Download CSV").click()
    assert download.value.suggested_filename == "pdf-studio-csv-pivot-count.csv"
    assert Path(download.value.path()).read_bytes() == b"team,Count: Day\r\nOps,2"
    page.get_by_role("button", name="Copy result").click()
    expect(page.get_by_role("status")).to_have_text("Result copied.")
    page.get_by_label("Column group column").fill("missing")
    expect(result).to_have_value("")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("alert")).to_have_text("No column named “missing”. Check the header spelling and case.")
    expect(page.get_by_role("button", name="Download CSV")).to_be_disabled()
    mobile = browser.new_context(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
    phone = mobile.new_page()
    phone.goto(origin + "/utilities/csv-to-markdown-table")
    phone.wait_for_load_state("networkidle")
    phone.get_by_role("button", name="Try sample").click()
    expect(phone.get_by_role("textbox", name="Result")).to_have_value("| name | notes |\n| --- | --- |\n| Asha | Uses A \\| B |\n| Devi | A note, with commas |")
    expect(phone.get_by_role("button", name="Download Markdown")).to_be_enabled()
    assert phone.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    browser.close()
print("PASS: category, sample, settings, file import, exact CSV download, copy, invalid input and 360px Markdown workspace.")
