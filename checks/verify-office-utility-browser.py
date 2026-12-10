"""Check utility navigation and inspect the actual generated PDF."""
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    desktop=browser.new_page(viewport={"width":1366,"height":768},accept_downloads=True)
    desktop.goto(origin+"/guides/powerpoint-to-pdf")
    desktop.get_by_role("link",name="Convert PPTX slide text to PDF").click()
    desktop.wait_for_load_state("networkidle")
    expect(desktop.get_by_role("heading",level=1)).to_have_text("PowerPoint text to PDF")
    desktop.get_by_role("button",name="Try sample").click()
    expect(desktop.get_by_role("textbox",name="Result")).to_have_value("Converted text from 2 slides in presentation order. Images, charts, animations, speaker notes and original layout are not preserved.")
    with desktop.expect_download() as download:
        desktop.get_by_role("button",name="Download file").click()
    assert download.value.suggested_filename=="pdf-studio-slides-text.pdf"
    assert Path(download.value.path()).read_bytes().startswith(b"%PDF")
    text=subprocess.check_output(["pdftotext",str(download.value.path()),"-"],text=True)
    assert text.index("First slide in presentation order")<text.index("Second slide in presentation order")
    desktop.locator('input[type="file"]').set_input_files({"name":"broken.pptx","mimeType":"application/octet-stream","buffer":b"not an archive"})
    desktop.get_by_role("button",name="Create PDF").click()
    expect(desktop.get_by_role("alert")).to_contain_text("valid PPTX")
    expect(desktop.get_by_role("button",name="Download report")).to_be_disabled()
    phone=browser.new_page(viewport={"width":360,"height":780},is_mobile=True,has_touch=True)
    phone.goto(origin+"/utilities/json-formatter")
    phone.wait_for_load_state("networkidle")
    related=phone.get_by_role("navigation",name="Related tools")
    links=related.locator(".utility-link-card")
    expect(links).to_have_count(3)
    for a in links.all():
        assert a.bounding_box()["height"]>=44
    assert phone.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1")
    example=phone.get_by_text("See a worked example")
    example.click()
    expect(phone.locator(".utility-example")).to_have_attribute("open","")
    related.get_by_role("link",name="JSON validator").click()
    expect(phone.get_by_role("heading",level=1)).to_have_text("JSON validator")
    browser.close()
print("PASS: actual ordered searchable slide PDF, unsupported input, visible mobile related cards, navigation and optional example.")
