"""Verify interactive print planning against the built production worker."""
import os
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    ctx=browser.new_context(viewport={"width":1366,"height":850},accept_downloads=True,permissions=["clipboard-read","clipboard-write"])
    page=ctx.new_page()
    page.goto(origin+"/utilities")
    page.wait_for_load_state("networkidle")
    page.get_by_role("searchbox",name="Search utilities").fill("print bleed calculator")
    page.get_by_role("link",name="Print bleed calculator").click()
    page.get_by_role("button",name="Try sample").click()
    result=page.get_by_role("textbox",name="Result")
    expect(result).to_have_value("Finished trim: 210 mm × 297 mm\nArtwork with bleed: 216 mm × 303 mm\nBleed per edge: 3 mm\nConfirm the required bleed with your print provider.")
    page.get_by_label("Bleed per edge (mm)").fill("5")
    assert "220 mm × 307 mm" in result.input_value()
    page.get_by_role("button",name="Copy result").click()
    expect(page.get_by_role("status")).to_have_text("Result copied.")
    assert page.evaluate("navigator.clipboard.readText()") == result.input_value()
    with page.expect_download() as event:
        page.get_by_role("button",name="Download text").click()
    assert Path(event.value.path()).read_text().strip() == result.input_value().strip()
    page.get_by_label("Trim width (mm)").fill("0")
    expect(page.get_by_role("alert")).to_contain_text("at least 0.001")
    expect(result).to_have_value("")
    expect(page.get_by_role("button",name="Copy result")).to_be_disabled()
    page.get_by_role("button",name="Clear",exact=True).click()
    expect(page.get_by_label("Trim width (mm)")).to_have_value("")
    phone=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True).new_page()
    phone.goto(origin+"/utilities/print-run-paper-count")
    phone.get_by_role("button",name="Try sample").click()
    expect(phone.get_by_role("textbox",name="Result")).to_have_value("Sheets per copy: 9\nBase sheets: 900\nExtra sheets: 45\nStock to prepare: 945 sheets")
    phone.get_by_label("Printed sides per sheet (1 or 2)").fill("1")
    expect(phone.get_by_role("textbox",name="Result")).to_have_value("Sheets per copy: 17\nBase sheets: 1700\nExtra sheets: 85\nStock to prepare: 1785 sheets")
    assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
    browser.close()
print("PASS: live print calculations, catalog discovery, copy/download, validation, reset and mobile stock planning.")
