"""Check the absent mobile shortcut row and preserved document action toolbar."""
import os
from pathlib import Path
import sys
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
fixture=Path(__file__).resolve().parents[1]/"public/test-fixtures/compress.pdf"
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390):
        page=browser.new_page(viewport={"width":width,"height":780},is_mobile=True,has_touch=True,accept_downloads=True)
        page.goto(origin);page.wait_for_load_state("networkidle")
        page.get_by_role("button", name="Close welcome").click()
        expect(page.locator(".bottom-nav")).to_have_count(0)
        expect(page.get_by_role("combobox",name="Browse by category")).to_be_visible()
        nav=page.get_by_role("button",name="Open studio navigation")
        expect(nav).to_be_visible();nav.click()
        expect(page.get_by_role("dialog",name="Your studio")).to_be_visible()
        page.get_by_text("Your recent files",exact=True).click()
        expect(page.get_by_role("navigation",name="Site navigation").get_by_role("link",name="Open My files")).to_be_visible()
        page.get_by_role("dialog",name="Your studio").get_by_role("button",name="Close studio navigation").click()
        expect(page.get_by_role("combobox",name="Browse by category")).to_be_visible()
        page.goto(origin+"/utilities");page.wait_for_load_state("networkidle")
        expect(page.locator(".bottom-nav")).to_have_count(0)
        expect(page.get_by_role("button",name="Open studio navigation")).to_be_visible()
        page.goto(origin+"/tools/compress-pdf");page.wait_for_load_state("networkidle")
        page.locator('input[aria-label="Choose document files"]').set_input_files(fixture)
        action=page.locator(".mobile-workspace-action")
        expect(action).to_be_visible(timeout=16000)
        expect(action.get_by_role("button",name="Compress PDF",exact=False).first).to_be_enabled()
        box=action.bounding_box()
        assert box and box["x"]>=0 and box["x"]+box["width"]<=width+1 and 776<=box["y"]+box["height"]<=781,box
        expect(page.locator(".bottom-nav")).to_have_count(0)
        page.close()
    browser.close()
    print("PASS mobile 320/390: shortcut bar absent on home, utilities and PDF; hamburger and PDF action available.")
