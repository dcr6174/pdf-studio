"""Run with Python Playwright and Chromium. Pass a server origin, or start npm run dev."""
import base64
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
fixtures = Path(__file__).resolve().parents[1] / "public/test-fixtures"
text = "\n\n".join(f"Paragraph {i} in a private book. తెలుగు పదం." for i in range(380))
book = dict(name="test-private-book.txt", mimeType="text/plain", buffer=text.encode())
expect.set_options(timeout=45000)


def run(browser):
    context = browser.new_context(viewport={"width": 1280, "height": 820})
    page = context.new_page()
    page.set_default_timeout(45000)
    outgoing = []
    page.on("request", lambda request: outgoing.append(request))
    page.goto(origin + "/read", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_selector("html[data-ready]")
    assert page.locator(".site-ad").count() == 0

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def load(file):
        page.locator("input[type=file]").first.set_input_files(file)
        expect(page.locator(".rr-work")).to_be_visible()

    load(book)
    area = page.locator(".rr-scroll")
    click("Auto-scroll")
    click("Slow")
    click("Start auto-scroll")
    page.wait_for_timeout(1500)
    assert 2 <= area.evaluate("el=>el.scrollTop") <= 38
    area.dispatch_event("wheel")
    page.wait_for_timeout(150)
    position = area.evaluate("el=>el.scrollTop")
    page.wait_for_timeout(350)
    assert area.evaluate("el=>el.scrollTop") == position
    click("Eye comfort")
    click("Spotlight")
    expect(page.locator(".rr-guide")).to_be_visible()
    click("Off")
    click("Close panel")
    click("Appearance")
    page.locator(".rr-swatches button").filter(has_text="Sepia").click()
    click("Close panel")
    page.locator(".rr-prose p").first.evaluate("""el=>{
        const range=document.createRange();
        range.setStart(el.firstChild,0);
        range.setEnd(el.firstChild,9);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
    }""")
    click("Highlight green")
    expect(page.locator(".rr-ink span").first).to_be_visible()
    click("Next page")
    click("Bookmark this page")
    click("Notes & bookmarks")
    click("Page note")
    page.get_by_label("Note", exact=True).fill("Sample local annotation")
    click("Save note")
    with page.expect_download() as download:
        click("JSON")
    records = json.loads(download.value.path().read_text())["marks"]
    assert {mark["kind"] for mark in records} == {"highlight", "bookmark", "note"}
    click("Close panel")
    click("More")
    click("Save to bookshelf")
    expect(page.get_by_text("Saved on this device", exact=True)).to_be_visible()
    click("Close panel")
    click("Back to Reader")
    page.locator(".rr-saved button").first.click()
    expect(page.locator(".rr-location")).to_contain_text("2 of")
    click("Remove bookmark")
    click("Search")
    page.get_by_role("searchbox").fill("తెలుగు")
    expect(page.locator("dialog")).to_contain_text("380 matches")
    click("Close panel")
    click("Focus mode")
    expect(page.locator(".rr-toolbar")).to_have_count(0)
    page.keyboard.press("Escape")
    click("Back to Reader")
    for ext in ("epub", "docx", "xlsx"):
        load(fixtures / ("source." + ext))
        expect(page.locator(".rr-prose").first).to_contain_text("Alpha")
        click("Back to Reader")
    load(dict(name="book.html", mimeType="text/html", buffer=(
        b'<script>window.leaked=true</script><img src="https://example.org/test-private-book">'
        b'<h1>Local HTML</h1><form><input type="password"></form>')))
    expect(page.locator(".rr-prose")).to_contain_text("Local HTML")
    assert not page.evaluate("window.leaked")
    assert page.locator(".rr-prose img,.rr-prose input").count() == 0
    click("Back to Reader")
    page.set_viewport_size({"width": 320, "height": 640})
    assert page.evaluate("document.documentElement.scrollWidth") <= 320
    load(fixtures / "reader.pdf")
    expect(page.locator(".rr-raster canvas").first).to_be_visible()
    expect(page.locator(".reader-text-layer span").first).to_be_visible()
    assert page.locator(".rr-dock").bounding_box()["width"] <= 320
    # PDF.js can add another font measurement canvas for each language.
    # The default 300 x 150 box must never make the outer page scroll.
    assert page.evaluate("""() => {
        const probe = document.createElement('canvas');
        probe.className = 'hiddenCanvasElement';
        document.body.append(probe);
        const fits = probe.offsetHeight === 0 && document.documentElement.scrollHeight <= innerHeight;
        probe.remove();
        return fits;
    }""")
    # Change presentation twice. A PDF.js cleanup used to delete React's text nodes.
    for _ in range(2):
        click("Appearance")
        page.get_by_label("Reflow extracted text").check()
        click("Close panel")
        expect(page.locator('.rr-prose[data-page="0"] p')).to_contain_text("PAGE-ID: READER-1")
        click("Appearance")
        page.get_by_label("Reflow extracted text").uncheck()
        click("Close panel")
        expect(page.locator('[data-page="0"] .reader-text-layer span').first).to_be_visible()

    page.set_viewport_size({"width": 1280, "height": 800})
    click("Contents")
    page.get_by_label("Page number").fill("14")
    click("Go")
    expect(page.locator(".rr-location")).to_have_text("14 of 120")
    click("Jump back")
    expect(page.locator(".rr-location")).to_have_text("1 of 120")
    click("Jump forward")
    click("Contents")
    click("Thumbnails")
    expect(page.locator('.rr-previews [aria-current=page] canvas')).to_be_visible()
    assert page.locator(".rr-preview canvas").count() < 40
    page.locator(".rr-previews button").nth(15).click()
    click("Appearance")
    click("Horizontal")
    click("Close panel")
    click("Next page")
    expect(page.locator(".rr-location")).to_have_text("17 of 120")
    assert area.evaluate("el=>el.scrollLeft") > 0
    click("Appearance")
    click("Scroll")
    click("Close panel")
    click("Bookmark this page")

    # A second document, then a renamed copy of it. Identical files reuse one tab.
    data = (fixtures / "reader.pdf").read_bytes() + b"\n% revision B\n"
    for filename in ("other.pdf", "renamed.pdf"):
        page.locator("input[type=file]").first.set_input_files(
            dict(name=filename, mimeType="application/pdf", buffer=data))
        expect(page.locator(".rr-tab")).to_have_count(2)
    expect(page.get_by_text("Already open in a tab.")).to_be_visible()
    click("Dismiss")
    click("Split view")
    expect(page.locator(".rr-work")).to_have_count(2)
    expect(page.locator(".rr-location")).to_have_text(["1 of 120", "17 of 120"])
    click("Link scrolling")
    click("Contents")
    page.get_by_label("Page number").fill("9")
    click("Go")
    expect(page.locator(".rr-location")).to_have_text(["9 of 120", "9 of 120"])
    page.screenshot(full_page=True)
    expect(page.locator(".rr-location")).to_have_text(["9 of 120", "9 of 120"])
    # Reproduce a scroll event during layout, before the resize observer can
    # translate the saved page to its new pixel position.
    for width in ("380px", ""):
        area.first.evaluate("""(el,width) => {
            el.style.width = width;
            el.dispatchEvent(new Event("scroll"));
        }""", width)
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))")
        expect(page.locator(".rr-location")).to_have_text(["9 of 120", "9 of 120"])
    for width in (390, 1280):
        page.set_viewport_size({"width": width, "height": 844})
        page.wait_for_timeout(400)
        expect(page.locator(".rr-location")).to_have_text(["9 of 120", "9 of 120"])
    click("Unlink scrolling")
    click("Next page")
    expect(page.locator(".rr-location")).to_have_text(["10 of 120", "9 of 120"])
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.locator(".rr-pane").nth(1).bounding_box()["y"] > 350
    click("Exit split view")
    click("Close other")
    expect(page.locator(".rr-location")).to_have_text("9 of 120")
    click("More")
    click("Notes & bookmarks")
    expect(page.locator(".rr-mark").first).to_contain_text("Page 17")
    click("Close panel")
    click("Appearance")
    page.get_by_role("slider", name="Zoom", exact=True).press("End")
    click("Close panel")
    expect(page.locator(".rr-detail").first).to_be_attached()
    assert area.evaluate("el=>el.scrollWidth") > 3000
    assert all(size <= 5100000 for size in page.locator(".rr-raster canvas").evaluate_all(
        "nodes=>nodes.map(c=>c.width*c.height)"))
    click("Appearance")
    click("100%")
    click("Close panel")
    click("More")
    click("Reading space")
    click("Rain")
    expect(page.get_by_role("button", name="Rain")).to_have_attribute("aria-pressed", "true")
    page.get_by_role("group", name="Ambient sounds").get_by_role("button", name="Off").click()
    click("Close panel")
    click("More")
    click("Eye comfort")
    click("Evening")
    click("Close panel")
    click("Back to Reader")
    page.locator("input[type=file]").first.set_input_files(
        dict(name="wrong.pdf", mimeType="application/pdf", buffer=b"not a document"))
    expect(page.get_by_role("status").first).to_contain_text("PDF header")
    for req in outgoing:
        url = urlsplit(req.url)
        if url.scheme in ("http", "https"):
            assert url.netloc == urlsplit(origin).netloc, req.url
            assert req.method == "GET" and req.post_data is None, req.url
            assert "test-private-book" not in req.url and "annotation" not in url.query
    context.close()



def touch_and_open_with(browser):
    context = browser.new_context(has_touch=True, viewport={"width": 390, "height": 840})
    page = context.new_page()
    page.set_default_timeout(60000)
    page.goto(origin + "/read", wait_until="domcontentloaded")
    page.wait_for_selector("html[data-ready]")

    def press(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    first = page.locator('[data-page="0"]')
    page.locator("input[type=file]").first.set_input_files(fixtures / "reader.pdf")
    page.wait_for_selector(".reader-text-layer span")
    page.evaluate("document.fonts.ready")
    before = first.bounding_box()
    session = context.new_cdp_session(page)
    for action, offset in [("touchStart", 44), ("touchMove", 55), ("touchMove", 70),
                           ("touchMove", 85), ("touchMove", 88), ("touchEnd", 0)]:
        fingers = [dict(x=195-offset, y=262, id=0), dict(x=195+offset, y=262, id=1)]
        session.send("Input.dispatchTouchEvent", dict(type=action, touchPoints=fingers if offset else []))
        page.wait_for_timeout(90)
    expect(page.locator(".rr-zoom")).to_contain_text("200%")
    after = first.bounding_box()
    for axis, point, size in [("x", 195, "width"), ("y", 262, "height")]:
        assert abs((point-after[axis])/after[size] - (point-before[axis])/before[size]) < 0.025
    press("Appearance")
    press("100%")
    press("Page")
    press("Close panel")
    page.wait_for_timeout(450)
    page.touchscreen.tap(366, 552)
    expect(page.locator(".rr-location")).to_have_text("2 of 120")
    press("More")
    press("Reading space")
    press("Left")
    press("Close panel")
    page.touchscreen.tap(12, 552)
    expect(page.locator(".rr-location")).to_have_text("3 of 120")
    context.close()

    # Model a one-shot PDF from the Capacitor plugin without needing a physical phone.
    context = browser.new_context()
    encoded = base64.b64encode((fixtures / "reader.pdf").read_bytes()).decode()
    context.add_init_script("""let claimed = false
        window.Capacitor = {isNativePlatform: () => true, Plugins: {NativeFiles: {
          getPendingOpen: async () => {
            if (claimed) return {}
            claimed = true
            return {hasFile:true, name:'incoming.pdf', dest:'reader', data:""" +
        json.dumps(encoded) + "}}}}}")
    page = context.new_page()
    page.goto(origin + "/tools/pdf-reader", wait_until="domcontentloaded", timeout=90000)
    expect(page.locator(".rr-location")).to_have_text("1 of 120")
    assert urlsplit(page.url).path == "/read"
    assert page.evaluate("sessionStorage.getItem('pdf-studio.handoff')") is None
    context.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
    try:
        run(browser)
        touch_and_open_with(browser)
    finally:
        browser.close()
print("PASS: Reader, reflow, history, previews, split view, gestures, handoff, playback, exports and privacy.")
