"""Exercise two checked XLSX guide artifacts and local intake on a served build."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
base = origin + "/utilities/xlsx-sheet-inventory"
root = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    desktop = browser.new_page(viewport={"width": 1366, "height": 820}, accept_downloads=True)
    outbound = []
    desktop.on("request", lambda request: outbound.append(request.post_data or ""))
    desktop.goto(origin + "/utilities")
    desktop.wait_for_load_state("networkidle")
    desktop.get_by_role("searchbox", name="Search utilities").fill("xlsx sheet inventory")
    desktop.get_by_role("link", name="XLSX Sheet Inventory").first.click()
    desktop.wait_for_load_state("networkidle")
    desktop.get_by_label("XLSX workbook", exact=True).set_input_files(root / "public/samples/xlsx-inventory-hidden.xlsx")
    expect(desktop.get_by_text("3 tabs · 2 hidden or very hidden")).to_be_visible()
    expect(desktop.get_by_text("Internal · Very hidden")).to_be_visible()
    with desktop.expect_download() as waiting:
        desktop.get_by_role("button", name="Download report").click()
    download = waiting.value
    assert download.suggested_filename == "pdf-studio-xlsx-inventory.json"
    report = Path(download.path()).read_text()
    sheets = json.loads(report)["sheets"]
    assert [(sheet["name"], sheet["visibility"]) for sheet in sheets] == [
        ("Overview", "visible"), ("Draft", "hidden"), ("Internal", "veryHidden")
    ]
    assert sum(sheet["grid"]["formulaCells"] for sheet in sheets) == 0
    assert "SAMPLE_LABEL_NOT_IN_REPORT" not in report
    assert not any("SAMPLE_LABEL_NOT_IN_REPORT" in data for data in outbound)
    desktop.get_by_label("XLSX workbook", exact=True).set_input_files({"name": "bad.xlsx", "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "buffer": b"not a zip"})
    expect(desktop.get_by_role("alert")).to_contain_text("ZIP")
    expect(desktop.get_by_role("button", name="Download report")).to_have_count(0)
    for slug in ("hidden-tabs-before-sharing", "formula-and-extent-review"):
        assert desktop.goto(base + "/guides/" + slug).ok
        expect(desktop.get_by_role("link", name="Download the example workbook")).to_be_visible()
    phone = browser.new_page(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True, accept_downloads=True)
    phone.goto(base)
    phone.wait_for_load_state("networkidle")
    phone.get_by_role("button", name="Try example 2: Formula counts").click()
    expect(phone.get_by_text("3 stored cells · 2 formula cells · Bounds: row 8, column C")).to_be_visible()
    expect(phone.get_by_text("1 stored cells · 0 formula cells · Bounds: row 40, column J")).to_be_visible()
    with phone.expect_download() as waiting:
        phone.get_by_role("button", name="Download report").click()
    mobile_report = Path(waiting.value.path()).read_text()
    assert "987654321" not in mobile_report and "1+2" not in mobile_report and "123456789" not in mobile_report
    assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    browser.close()
print("PASS: desktop private XLSX intake/inventory/download and corrupt handling, both guide artifacts, mobile formula counts and sparse limits.")
