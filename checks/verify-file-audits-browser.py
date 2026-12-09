"""Verify local file audits against a served production build."""
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    context = browser.new_context(viewport={"width": 1366, "height": 768}, accept_downloads=True)
    page = context.new_page()
    page.goto(origin + "/utilities")
    page.wait_for_load_state("networkidle")
    page.get_by_role("searchbox", name="Search utilities").fill("photo requirements checker")
    page.get_by_role("link", name="Photo requirements checker").click()
    page.wait_for_load_state("networkidle")
    page.get_by_role("button", name="Try sample").click()
    result = page.get_by_role("textbox", name="Result")
    expect(result).to_have_value(re.compile("PNG · 1 × 1 px"))
    page.get_by_label("Required width (px; 0 to skip)").fill("2")
    expect(result).to_have_value("")
    expect(page.get_by_role("button", name="Download report")).to_be_disabled()
    page.get_by_role("button", name="Check photo").click()
    expect(result).to_have_value(re.compile("^Does not match the entered limits"))
    with page.expect_download() as dl:
        page.get_by_role("button", name="Download report").click()
    assert "Stored width does not match 2 px." in Path(dl.value.path()).read_text()
    page.locator('input[type="file"]').set_input_files({"name": "bad.png", "mimeType": "image/png", "buffer": b"not a png"})
    page.get_by_role("button", name="Check photo").click()
    expect(page.get_by_role("alert")).to_contain_text("Could not read PNG or JPEG dimensions")
    expect(result).to_have_value("")
    phone = browser.new_page(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
    phone.goto(origin + "/utilities/find-duplicate-files")
    phone.wait_for_load_state("networkidle")
    phone.get_by_role("button", name="Try sample").click()
    report = phone.get_by_role("textbox", name="Result")
    expect(report).to_have_value('1 duplicate group · 1 additional copy\nGroup 1 (4 bytes): "first.txt", "renamed.txt"\nGroups use exact bytes, not visual similarity. No files are modified or deleted.')
    phone.get_by_role("button", name="Clear").click()
    expect(phone.get_by_role("button", name="Find duplicates")).to_be_disabled()
    phone.goto(origin + "/utilities/attachment-size-budget")
    phone.wait_for_load_state("networkidle")
    phone.get_by_role("button", name="Try sample").click()
    phone.get_by_label("Each file limit (KiB)").fill("2")
    phone.get_by_role("button", name="Check size budget").click()
    expect(report).to_have_value(re.compile("^Within both limits"))
    assert phone.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1")
    browser.close()
print("PASS: photo requirement changes, report download, invalid image, mobile batch duplicates and attachment limits.")
