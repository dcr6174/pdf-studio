"""Run with Python Playwright and Chromium. Pass a server origin, or start npm run dev."""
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


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
    try:
        run(browser)
    finally:
        browser.close()
print("PASS: desktop and mobile reader, playback, annotations, exports, resume, formats, network isolation.")
