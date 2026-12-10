"""Verify real Office-style business document downloads from a built PDF Studio."""
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")

def sample_export(page, slug, markers):
    page.goto(origin + "/business/" + slug)
    page.get_by_role("button", name="Try sample").click()
    expect(page.locator(".biz-preview pre")).to_be_visible()
    with page.expect_download() as export:
        page.get_by_role("button", name="Download PDF").click()
    assert export.value.suggested_filename == "pdf-studio-" + slug + ".pdf"
    output = export.value.path()
    assert Path(output).read_bytes().startswith(b"%PDF")
    words = subprocess.check_output(["pdftotext", str(output), "-"], text=True)
    for marker in markers:
        assert marker in words, words
    return words

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    desktop = browser.new_page(viewport={"width":1366,"height":800}, accept_downloads=True)
    desktop.goto(origin + "/utilities")
    desktop.get_by_role("link", name="Make invoices, receipts, quotes and packing slips").click()
    expect(desktop.get_by_role("heading", name="Paperwork, made easy.")).to_be_visible()
    expect(desktop.locator(".biz-card")).to_have_count(5)
    sample_export(desktop, "invoice", ["INVOICE", "North Wind Studio", "Total: INR 375.00"])
    desktop.get_by_label("Manual tax rate (%)").fill("18")
    expect(desktop.locator(".biz-preview-head strong")).to_have_text("INR 442.50")
    desktop.get_by_label("Manual tax rate (%)").fill("101")
    desktop.get_by_role("button", name="Download PDF").click()
    expect(desktop.get_by_role("alert")).to_contain_text("tax rate")
    sample_export(desktop, "receipt", ["PAYMENT RECEIVED", "INR 375.00", "Bank transfer"])
    phone = browser.new_page(viewport={"width":360,"height":780}, is_mobile=True, has_touch=True, accept_downloads=True)
    sample_export(phone, "quote", ["QUOTE", "Valid until: 2026-05-01"])
    words = sample_export(phone, "packing-slip", ["PACKING SLIP", "CONTENTS", "Quantity: 2"])
    assert "INR" not in words and "Total:" not in words
    assert phone.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1")
    phone.get_by_role("button", name="Clear", exact=True).click()
    expect(phone.get_by_role("textbox",name="Reference",exact=True)).to_have_value("")
    browser.close()
print("PASS: original four documents download and contain expected searchable PDF text, with invoice validation and narrow-screen packing slip.")
