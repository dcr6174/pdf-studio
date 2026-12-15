"""Run from a checkout: python checks/verify-home-revamp-browser.py [local URL].
Requires Playwright and Chromium. Optional CHROMIUM_PATH and SCREENSHOT_DIR.
"""
import base64
import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
import sys
import time
from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
sample = Path(__file__).resolve().parents[1] / "public/test-fixtures/compress.pdf"
shots = os.environ.get("SCREENSHOT_DIR")


def save(page, title):
    if shots:
        page.screenshot(path=str(Path(shots) / title), animations="disabled")


def home(page, first_visit=False):
    page.goto(origin)
    page.wait_for_load_state("networkidle")
    welcome = page.locator(".welcome-panel")
    if first_visit:
        expect(welcome).to_be_visible()
        expect(welcome.get_by_role("button", name="Close welcome")).to_be_focused()
        expect(welcome.locator(".spot-new")).to_have_count(2)
        expect(welcome.locator(".welcome-shortcuts a")).to_have_count(4)
        for path in ("/read", "/convert", "/tools/edit-pdf-text", "/tools/merge-pdf", "/tools/compress-pdf", "/tools/split-pdf"):
            expect(welcome.locator(f'a[href="{path}"]')).to_be_visible()
        assert welcome.evaluate("el=>el.scrollWidth <= el.clientWidth + 1 && el.offsetHeight <= innerHeight")
        save(page, f"Welcome-{page.viewport_size['width']}.png")
        if page.viewport_size["width"] == 390:
            welcome.get_by_role("button", name="Explore all tools").click()
            expect(page.locator("#hx-popular-title")).to_have_text("All tools")
            expect(page.locator("#hx-popular-title")).to_be_focused()
        elif page.viewport_size["width"] == 320:
            page.mouse.click(2, 2)
        else:
            page.keyboard.press("Escape")
        expect(welcome).not_to_be_visible()
        page.reload(wait_until="networkidle")
    expect(welcome).not_to_be_visible()
    expect(page.locator(".home-promotion + .home-spotlight + .desk-library")).to_have_count(1)
    for path in ("/read", "/convert"):
        card = page.locator(f'.home-spotlight > a[href="{path}"]')
        expect(card).to_be_visible()
        expect(card.locator(".spot-new")).to_have_text("New")
        assert card.locator("img").evaluate("el=>el.complete && el.naturalWidth > 0")
    expect(page.get_by_role("heading", name="Make more of your files.")).to_be_visible()


def verify(browser):
    desktop = browser.new_context(viewport={"width": 1440, "height": 1000})
    page = desktop.new_page()
    home(page, first_visit=True)
    proof = page.get_by_role("list", name="Community and tools")
    expect(proof).to_contain_text("300K+")
    expect(proof).to_contain_text("1,000+ tools")
    catalog_size = int(page.locator('#desk-results').get_attribute('data-catalog-size'))
    assert catalog_size >= 1000, catalog_size
    expect(proof).not_to_contain_text("presets")
    expect(proof).not_to_contain_text("goal")
    expect(page.get_by_role("link", name="Files stay private on your device")).to_have_attribute("href", "/privacy")
    filters = page.get_by_role("combobox", name="Browse by category")
    expect(page.locator("#desk-sitemap")).to_have_count(0)
    support = page.get_by_role("navigation", name="Support and contact")
    expect(support.get_by_role("link", name="Buy me a coffee")).to_have_attribute("href", "https://buymeacoffee.com/dcr6174")
    expect(support.get_by_role("link")).to_have_count(2)
    contact = support.get_by_role("link", name="Contact me", exact=True)
    expect(contact).to_have_attribute("href", "mailto:pdf.studio.in@gmail.com")
    expect(contact.locator("svg.lucide-mail")).to_be_visible()
    expect(support).not_to_contain_text("@")
    expect(page.locator(".desk-hero + .desk-support + .home-promotion")).to_have_count(1)
    expect(page.locator(".footer-group")).to_have_count(4)
    expect(page.locator(".footer-items a, .footer-items button")).to_have_count(16)
    expect(page.locator(".footer-bottom > :last-child")).to_have_text("Donate")
    expect(page.locator(".footer-intro .footer-map")).to_have_attribute("href", "/sitemap")
    expect(page.locator(".desk-favourites + .desk-converters")).to_have_count(1)
    expect(page.locator(".desk-favourites")).to_contain_text("Star a tool")
    expect(page.locator(".studio-sponsors")).to_have_count(0)
    filters.select_option("media")
    expect(page.get_by_role("heading", name="Audio & video", exact=True, level=2)).to_be_visible()
    filters.select_option("featured")
    page.evaluate("window.scrollTo(0,0)")
    expect(page.get_by_role("button", name="Choose a file", exact=True)).to_have_count(1)
    expect(page.get_by_role("region", name="Browse by collection")).to_have_count(0)
    save(page, "PDF-Studio-Homepage-Desktop.png")
    expect(page.get_by_role("region", name="Convert a PDF").get_by_role("link")).to_have_count(8)
    featured = page.get_by_role("region", name="Explore tools")
    expect(featured.locator(".desk-cards a")).to_have_count(12)
    featured.get_by_role("button", name="Show more tools", exact=True).click()
    expect(featured.locator(".desk-cards a")).to_have_count(14)
    for path in ("/media/video-to-gif", "/planning/weighted-grade"):
        expect(featured.locator(f'.desk-cards a[href="{path}"]')).to_be_visible()
    search = page.get_by_role("searchbox", name="Search tools")
    page.get_by_role("button", name="Find a tool").click()
    expect(search).to_be_focused()
    page.keyboard.press("Control+k")
    expect(search).to_be_focused()
    for term, path in [("Image Resizer","/lab/image-resizer"),("weighted grade","/planning/weighted-grade"),("video to gif","/media/video-to-gif"),("Create ZIP","/archives/create-zip"),("Invoice generator","/business/invoice")]:
        search.fill(term)
        expect(page.locator(".desk-cards a").first).to_have_attribute("href", path)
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
    popular = page.get_by_role("region", name="Explore tools")
    favorite = popular.get_by_role("button", name="Save Merge PDFs as a favourite")
    page.get_by_role("button", name="List view").click()
    expect(popular.locator(".desk-cards")).to_have_attribute("data-view","list")
    page.reload()
    expect(popular.locator(".desk-cards")).to_have_attribute("data-view","list")
    page.get_by_role("button", name="Grid view").click()
    expect(popular.locator(".desk-cards")).to_have_attribute("data-view","grid")
    favorite.click()
    expect(popular.get_by_role("button", name="Remove Merge PDFs from favourites")).to_have_attribute("aria-pressed", "true")
    quick = page.get_by_role("region", name="Favourite tools", exact=True)
    expect(quick.get_by_role("link", name="Merge PDFs")).to_have_attribute("href", popular.locator(".desk-card").filter(has_text="Merge PDFs").locator("a").get_attribute("href"))
    quick.get_by_role("button", name="Manage").click()
    expect(page.locator("#hx-popular-title")).to_be_focused()
    expect(quick).to_have_count(0)
    expect(page.get_by_role("region", name="Favourites").get_by_text("Merge PDFs", exact=True)).to_be_visible()
    page.reload()
    expect(quick.get_by_role("link", name="Merge PDFs")).to_be_visible()
    filters.select_option("favorites")
    expect(page.get_by_role("region", name="Favourites").get_by_text("Merge PDFs", exact=True)).to_be_visible()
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
        page.get_by_role("button", name="Choose a file", exact=True).click()
    picker.value.set_files(sample)
    expect(page.locator(".hx-file-name")).to_contain_text(sample.name)
    expect(page.get_by_role("region", name="All tools", exact=True)).to_be_visible()
    page.locator(".hx-drop").get_by_role("button", name="Browse all tools").click()
    expect(page.get_by_role("heading", name="All tools", exact=True, level=2)).to_be_focused()
    page.get_by_role("searchbox", name="Search tools").fill("PDF to PowerPoint")
    page.locator(".desk-cards").get_by_role("link", name="PDF to PowerPoint", exact=False).click()
    page.wait_for_url("**/tools/pdf-to-powerpoint")
    expect(page.get_by_text(sample.name, exact=True).first).to_be_visible(timeout=15000)
    home(page)
    converters = page.get_by_role("region", name="Document converters")
    converters.get_by_role("button", name="PowerPoint").click()
    expect(converters.get_by_role("link", name="Slide text to PDF")).to_have_attribute("href", "/utilities/pptx-text-to-pdf")
    for name, mime, link in [
        ("notes.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Word to PDF"),
        ("report.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Spreadsheet to PDF"),
        ("slides.pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "PowerPoint text to PDF"),
        ("photo.png", "image/png", "Image Resizer"), ("clip.webm", "video/webm", "Video information"),
        ("sound.wav", "audio/wav", "Trim WAV audio"), ("voice.mp3", "audio/mpeg", "File information"),
        ("example.bin", "application/octet-stream", "File information"),
    ]:
        page.locator(".hx-drop input[type=file]").set_input_files({"name": name, "mimeType": mime, "buffer": b"local fixture"})
        expect(page.locator(".hx-actions").get_by_role("link", name=link, exact=True)).to_be_visible()
        expect(page.get_by_role("heading", name="All tools", exact=True, level=2)).to_be_visible()
    page.locator(".hx-actions").get_by_role("link", name="File information").click()
    page.wait_for_url("**/utilities/file-information")
    expect(page.get_by_text("example.bin", exact=False).first).to_be_visible(timeout=15000)
    desktop.close()

    for pixels, factor, rails in ((1280, 1.25, True), (1366, 1.25, True), (1440, 1.25, True), (390, 1, False), (320, 1, False)):
        width = int(pixels / factor)
        page = browser.new_page(viewport={"width": width, "height": 812},device_scale_factor=factor,is_mobile=pixels<500,has_touch=pixels<500)
        home(page, first_visit=True)
        expect(page.locator('[data-sponsor-slot="1"]')).to_have_count(0)
        expect(page.locator('.desk-proof')).to_contain_text('100% Free')
        lower = page.locator('.home-promotion')
        expect(lower.locator('[data-sponsor-slot="2"]')).to_have_attribute('href', 'https://speakflew.com/')
        mailto = lower.locator('.sponsor-invite').get_attribute('href')
        expect(page.locator('.footer-items a[href^="mailto:"]')).to_have_attribute('href', mailto)
        draft = urlsplit(mailto)
        assert draft.scheme == 'mailto' and draft.path == 'pdf.studio.in@gmail.com'
        assert parse_qs(draft.query)['subject'] == ['PDF Studio: sponsorship enquiry']
        assert page.locator('.desk-proof').evaluate("""ul=>new Set([...ul.children].map(item=>{
          const s=getComputedStyle(item), b=getComputedStyle(item.querySelector('b'));
          return [s.border,s.backgroundColor,s.color,s.fontSize,b.color,item.offsetHeight].join('|');
        })).size===1""")
        expect(lower).to_contain_text('Sponsored')
        expect(lower.get_by_role('button')).to_have_count(0)
        assert page.locator('.desk-proof').evaluate('el=>new Set([...el.children].map(x=>x.offsetTop)).size===1')
        assert page.locator('.desk-assurances').evaluate('el=>new Set([...el.children].map(x=>x.offsetTop)).size===1')
        page.wait_for_function("document.querySelector('.speakflew-feature img')?.naturalWidth > 0")
        support = page.get_by_role("navigation", name="Support and contact")
        expect(page.locator('.desk-assurances')).to_contain_text('No sign-up')
        expect(page.locator('.desk-assurances')).to_contain_text('No watermark')
        expect(support.get_by_role('link')).to_have_count(2)
        assert support.evaluate("""nav=>{
          const [a,b]=[...nav.children].map(l=>l.getBoundingClientRect());
          return a.top===b.top && Math.abs(a.width-b.width)<=1 && a.right<b.left &&
            [...nav.children].every(l=>parseFloat(getComputedStyle(l).borderRadius)>=20 && l.scrollWidth<=l.clientWidth+1);
        }""")
        for link in support.get_by_role("link").all():
            expect(link).to_be_visible()
            box = link.bounding_box()
            assert box and box["height"]>=44 and box["x"]>=0 and box["x"]+box["width"]<=width+1,box
        if not rails:
            groups = page.locator('details.footer-group')
            expect(groups).to_have_count(4)
            for group in groups.all():
                summary = group.locator('summary')
                links = group.locator('.footer-items')
                expect(links).to_be_hidden()
                summary.press('Enter')
                expect(links).to_be_visible()
                assert links.evaluate('e=>[...e.children].every(item=>item.getBoundingClientRect().height>=44)')
                summary.press('Space')
                expect(links).to_be_hidden()
            page.locator(".hx-drop input[type=file]").set_input_files({"name":"phone.png","mimeType":"image/png","buffer":b"local fixture"})
            expect(page.get_by_role("heading", name="All tools", exact=True, level=2)).to_be_visible()
            expect(page.locator(".hx-drop").get_by_role("button", name="Browse all tools")).to_be_visible()
            page.get_by_role("button", name="Remove this file").click()
            expect(page.locator("#desk-sitemap")).to_have_count(0)
            page.get_by_role("combobox", name="Browse by category").select_option("planning")

            expect(page.locator(".desk-library h2")).to_have_text("Planning tools")
            page.evaluate("window.scrollTo(0,0)")
        state = page.evaluate("""() => {
          const rect=(q)=>document.querySelector(q).getBoundingClientRect().toJSON();
          return {pageWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,hero:rect('.desk-hero'),
            sponsor:rect('.home-promotion'),spot:rect('.home-spotlight'),study:rect('.desk-art'),intro:rect('.desk-hero-copy h1 em'),popular:rect('.desk-library'),
            drop:rect('.hx-drop'),search:rect('.desk-search'),choose:rect('.hx-choose-pdf')};
        }""")
        assert state["scrollWidth"] <= state["pageWidth"]+1, state
        for card in page.locator(".home-promotion a, .home-spotlight > a").all():
            box = card.bounding_box()
            assert box and box["width"]>0 and box["x"]>=0 and box["x"]+box["width"]<=width+1,box
        assert 44<=state["choose"]["height"] and state["choose"]["width"]<=190,state
        assert state["hero"]["bottom"] <= state["sponsor"]["top"]+1, state
        assert state["sponsor"]["bottom"] <= state["spot"]["top"]+1, state
        assert state["spot"]["bottom"] <= state["popular"]["top"]+1, state
        assert state["drop"]["bottom"] < state["popular"]["top"], state
        assert state["study"]["left"] >= state["intro"]["right"]-1, state
        if pixels==390:
            assert state["choose"]["bottom"]<745,state
            home(page)
            save(page, "PDF-Studio-Homepage-Mobile.png")
        page.evaluate('window.scrollTo(0,0)')
        expect(page.locator('.studio-sponsors')).to_have_count(0)
        expect(lower).to_be_visible()
        assert page.locator('.studio-header').bounding_box()['y'] <= 1
        page.close()


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    try:
        verify(browser)
    finally:
        browser.close()
print("PASS: welcome once per session, Escape, backdrop, featured tools, search shortcut, exact utility navigation, persistent favorite, paste, drop, picker handoff, sponsor layout and overflow on mobile and at 125% equivalent widths.")
