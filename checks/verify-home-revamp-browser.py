"""Run from a checkout: python checks/verify-home-revamp-browser.py [local URL].
Requires Playwright and Chromium. Optional CHROMIUM_PATH and SCREENSHOT_DIR.
"""
import base64
import os
from pathlib import Path
import sys
import time
from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
sample = Path(__file__).resolve().parents[1] / "public/test-fixtures/compress.pdf"
shots = os.environ.get("SCREENSHOT_DIR")


def save(page, title):
    if shots:
        page.screenshot(path=str(Path(shots) / title), animations="disabled")


def home(page):
    page.goto(origin)
    page.wait_for_load_state("networkidle")
    expect(page.get_by_role("heading", name="Get it done in your browser.")).to_be_visible()


def verify(browser):
    desktop = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = desktop.new_page()
    home(page)
    proof = page.get_by_role("list", name="PDF Studio community and next milestone")
    expect(proof.get_by_text("300K+", exact=True)).to_be_visible()
    expect(proof.get_by_text("users and counting", exact=True)).to_be_visible()
    goal = proof.get_by_role("listitem").filter(has_text="1,000 tools")
    expect(goal.get_by_text("Next milestone", exact=True)).to_be_visible()
    hero = page.get_by_role("region", name="Get it done in your browser.")
    coffee = hero.get_by_role("link", name="Buy me a coffee", exact=True)
    contact = hero.get_by_role("link", name="Contact me", exact=True)
    expect(coffee).to_have_attribute("href", "https://buymeacoffee.com/dcr6174")
    expect(coffee).to_have_attribute("rel", "noopener noreferrer")
    expect(contact).to_have_attribute("href", "/contact")
    assert page.locator(".hx-search").bounding_box()["y"] < contact.bounding_box()["y"]
    hero_effect = page.locator(".hx-hero").evaluate("(hero) => getComputedStyle(hero, '::before').animationName")
    assert hero_effect == "none", hero_effect
    expect(page.get_by_role("button", name="Choose PDF", exact=True)).to_have_count(1)
    expect(page.get_by_role("link", name="Image tools", exact=True)).to_have_attribute("href", "/lab/image-studio")
    save(page, "PDF-Studio-Homepage-Desktop.png")
    search = page.get_by_role("searchbox", name="Search tools")
    page.keyboard.press("Control+k")
    expect(search).to_be_focused()
    cpu = desktop.new_cdp_session(page)
    cpu.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    start = time.perf_counter()
    search.fill("JSON key sorter")
    expect(page.get_by_role("region", name="Search results").get_by_role("link", name="JSON key sorter", exact=False)).to_be_visible()
    print(f"Search result visible after {(time.perf_counter() - start) * 1000:.0f} ms at 4× CPU slowdown.", flush=True)
    cpu.send("Emulation.setCPUThrottlingRate", {"rate": 1})
    search.press("Enter")
    page.wait_for_url("**/utilities/json-sort-keys")
    expect(page.get_by_role("heading", name="JSON key sorter", exact=True)).to_be_visible()

    home(page)
    popular = page.get_by_role("region", name="Popular PDF tools")
    favorite = popular.get_by_role("button", name="Save Merge PDFs as a favourite")
    favorite.click()
    expect(popular.get_by_role("button", name="Remove Merge PDFs from favourites")).to_have_attribute("aria-pressed", "true")
    expect(page.get_by_role("region", name="Favorites").get_by_text("Merge PDFs", exact=True)).to_be_visible()
    page.reload()
    expect(page.get_by_role("region", name="Favorites").get_by_text("Merge PDFs", exact=True)).to_be_visible()
    b64 = base64.b64encode(sample.read_bytes()).decode("ascii")
    for action, file_name in [("paste", "sample-pasted.pdf"), ("drop", "sample-dropped.pdf")]:
        page.evaluate("""({encoded, action, name}) => {
          const data=new DataTransfer();
          data.items.add(new File([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],name,{type:'application/pdf'}));
          if (action==='paste') document.body.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
          else document.querySelector('.hx-drop').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:data}));
        }""", {"encoded": b64, "action": action, "name": file_name})
        expect(page.locator(".hx-file-name")).to_contain_text(file_name)
        page.get_by_role("button", name="Remove this file").click()

    with page.expect_file_chooser() as picker:
        page.get_by_role("button", name="Choose PDF", exact=True).click()
    picker.value.set_files(sample)
    expect(page.locator(".hx-file-name")).to_contain_text(sample.name)
    page.locator(".hx-actions").get_by_role("link", name="Compress PDF").click()
    page.wait_for_url("**/tools/compress-pdf")
    expect(page.get_by_text(sample.name, exact=True).first).to_be_visible(timeout=15000)
    desktop.close()

    for pixels, factor, rails in ((1280, 1.25, True), (1366, 1.25, True), (1440, 1.25, True), (390, 1, False), (320, 1, False)):
        width = int(pixels / factor)
        page = browser.new_page(viewport={"width": width, "height": 812},device_scale_factor=factor,is_mobile=pixels<500,has_touch=pixels<500)
        home(page)
        expect(page.locator(".studio-sponsor-card")).to_have_count(8)
        hero_links = page.locator(".hx-hero-support a")
        expect(hero_links).to_have_count(2)
        for link in hero_links.all():
            expect(link).to_be_visible()
            box=link.bounding_box()
            assert box and box["height"]>=44 and box["x"]>=0 and box["x"]+box["width"]<=width+1, box
        state = page.evaluate("""() => {
          const rect=(q)=>document.querySelector(q).getBoundingClientRect().toJSON();
          return {pageWidth:innerWidth,scrollWidth:document.documentElement.scrollWidth,hero:rect('.hx-hero'),
            left:rect('.studio-sponsors-left'),right:rect('.studio-sponsors-right'),popular:rect('[aria-labelledby=hx-popular-title]'),
            position:getComputedStyle(document.querySelector('.studio-sponsors-left')).position,
            drop:rect('.hx-drop'),search:rect('.hx-search'),choose:rect('.hx-choose-pdf')};
        }""")
        assert state["scrollWidth"] <= state["pageWidth"]+1, state
        assert 44<=state["choose"]["height"] and state["choose"]["width"]<=190,state
        if rails:
            assert state["position"]=="absolute" and state["left"]["right"]<state["hero"]["left"] and state["right"]["left"]>state["hero"]["right"], state
        else:
            assert state["position"]=="static" and state["left"]["top"]>=state["popular"]["bottom"]-1, state
            assert state["drop"]["top"]>=state["search"]["bottom"], state
            if pixels==390:
                assert state["choose"]["bottom"]<745,state
                save(page, "PDF-Studio-Homepage-Mobile.png")
        page.close()


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    try:
        verify(browser)
    finally:
        browser.close()
print("PASS: search shortcut, exact utility navigation, persistent favorite, paste, drop, picker handoff, sponsor layout and overflow on mobile and at 125% equivalent widths.")
