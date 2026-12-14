"""Synthetic Reader QA regressions. Pass a local server origin, optionally set CHROMIUM_PATH."""
import os
import sys
from io import BytesIO
from zipfile import ZipFile

import fitz
from playwright.sync_api import expect, sync_playwright


def document():
    pdf = fitz.open()
    for n in range(10):
        page = pdf.new_page(width=600, height=800)
        page.insert_text((40, 52), f"Page marker {n + 1}", fontsize=23)
    return pdf.tobytes()


def epub():
    data = BytesIO()
    with ZipFile(data, "w") as book:
        book.writestr("mimetype", "application/epub+zip")
        book.writestr("META-INF/container.xml",
                      '<container><rootfiles><rootfile full-path="book.opf"/></rootfiles></container>')
        book.writestr("book.opf", """<package version="3.0"><manifest>
          <item id="a" href="a.xhtml" media-type="application/xhtml+xml"/>
          <item id="b" href="b.xhtml" media-type="application/xhtml+xml"/>
          </manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>""")
        book.writestr("a.xhtml", """<p>Go to <a href="b.xhtml#second">second section</a>
          <a href="https://example.org/">reference</a></p>""")
        book.writestr("b.xhtml", '<h2 id="second">Chapter two</h2><p>Second section text.</p>')
    return data.getvalue()


def verify(browser, origin):
    context = browser.new_context(viewport={"width": 1360, "height": 860})
    context.add_init_script("window.print = () => { document.documentElement.dataset.printRequested = 'true'; };")
    page = context.new_page()
    page.set_default_timeout(60000)
    page.goto(origin.rstrip("/") + "/read", wait_until="domcontentloaded")
    page.wait_for_selector("html[data-ready]")

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def load(name, mime, data):
        page.get_by_label("Open a local document").first.set_input_files(
            dict(name=name, mimeType=mime, buffer=data))

    def jump(value):
        click("Contents")
        page.get_by_label("Page number").fill(str(value))
        click("Go")

    location = page.locator(".rr-location")
    raw = document()
    load("sample.pdf", "application/pdf", raw)
    expect(location).to_have_text("1 of 10")
    click("More")
    with page.expect_download() as result:
        click("Download original")
    assert result.value.path().read_bytes() == raw
    with page.expect_popup() as opened:
        click("Print original PDF")
    preview = opened.value
    expect(preview.locator("html")).to_have_attribute("data-print-requested", "true", timeout=90000)
    expect(preview.locator("img")).to_have_count(10)
    assert preview.locator("img").evaluate_all("els => els.every(e => e.complete && e.naturalWidth > 0)")
    with fitz.open(stream=preview.pdf(print_background=True), filetype="pdf") as printed:
        assert len(printed) == 10, len(printed)
        assert all(p.get_images() for p in printed)
    preview.close()
    print("PASS original bytes, local print preview and 10 printed PDF pages")
    click("Close panel")
    jump(3)
    expect(location).to_have_text("3 of 10")
    line = page.locator('[data-page="2"] .reader-text-layer span').first
    line.wait_for()
    line.evaluate("""e=>{
        const range=document.createRange(); range.selectNodeContents(e);
        window.getSelection().removeAllRanges(); window.getSelection().addRange(range);
        e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
    }""")
    click("Highlight green")
    jump(7)
    expect(location).to_have_text("7 of 10")
    for invalid in ("0", "99", ""):
        jump(invalid)
        expect(page.locator("dialog [role=alert]")).to_be_visible()
        expect(location).to_have_text("7 of 10")
        click("Close panel")
    click("Notes & bookmarks")
    page.locator(".rr-mark .rr-result").first.click()
    expect(location).to_have_text("3 of 10")
    page.wait_for_timeout(550)
    expect(location).to_have_text("3 of 10")
    click("Appearance")
    click("Spread")
    click("Close panel")
    jump(9)
    expect(location).to_have_text("9–10 of 10")
    expect(page.get_by_label("Reading progress")).to_have_value("100")
    print("PASS highlight jump, page validation, final spread and progress")
    click("Back to Reader")
    load("links.epub", "application/epub+zip", epub())
    external = page.get_by_role("link", name="reference")
    expect(external).to_have_attribute("rel", "noopener noreferrer")
    page.get_by_role("link", name="second section").click()
    expect(location).to_have_text("2 of 2")
    click("Back to Reader")
    load("broken.txt", "text/plain", b"\xff\xaa\x80")
    expect(page.locator(".rr-toast")).to_contain_text("UTF-8")
    expect(page.locator(".rr-work")).to_have_count(0)
    print("PASS EPUB chapter and external links, visible decoding error")
    context.close()


if __name__ == "__main__":
    expect.set_options(timeout=45000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
        try:
            verify(browser, sys.argv[1])
        finally:
            browser.close()
