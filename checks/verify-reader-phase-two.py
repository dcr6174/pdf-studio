"""Browser regression tests for /read. Uses only synthetic local documents."""
import argparse
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import fitz
from playwright.sync_api import expect, sync_playwright


def documents(root):
    doc = fitz.open()
    doc.set_metadata({"title": "Quiet Architecture", "author": "Studio Example"})
    for number in range(1, 16):
        page = doc.new_page(width=612, height=792)
        page.insert_text((40, 60), f"Chapter {number} of the field guide", fontsize=18)
        for i, line in enumerate([
            "A small reader uses a carefully designed architec-",
            "ture to keep the file private while it displays a page.",
            "The ferry home leaves the harbour at seven.",
            "Figure 1. Architecture of the reading room."
        ]):
            page.insert_text((40, 92 + 16*i), line, fontsize=12)
        page.draw_rect(fitz.Rect(40, 180, 220, 265), fill=(.22, .67, .49))
        page.draw_line(fitz.Point(220, 220), fitz.Point(340, 220))
        page.draw_rect(fitz.Rect(340, 180, 530, 265), fill=(.54, .67, .83))
        page.insert_text((55, 223), "Page", fontsize=18)
        page.insert_text((365, 223), "Reading room", fontsize=18)
        for j in range(20):
            page.insert_text((40, 310 + j*16), "Gentle light helps you read. This is the next part of the text.")
    doc.save(root / "book.pdf")
    doc.close()
    with ZipFile(root / "chapters.epub", "w") as z:
        z.writestr("META-INF/container.xml", '<container><rootfile full-path="OPS/book.opf"/></container>')
        z.writestr("OPS/book.opf", """<package><metadata><title>Rain</title></metadata><manifest>
            <item id="nav" properties="nav" href="toc.xhtml"/>
            <item id="front" href="first.xhtml"/><item id="ch" href="second.xhtml"/>
            </manifest><spine><itemref idref="front"/><itemref idref="ch"/></spine></package>""")
        z.writestr("OPS/toc.xhtml", '<html><body><nav><ol><li><a href="second.xhtml">First rain</a></li></ol></nav></body></html>')
        z.writestr("OPS/first.xhtml", "<html><body><p>Preface</p></body></html>")
        z.writestr("OPS/second.xhtml", "<html><body><p>Rain fell.</p></body></html>")


def padded_pdf(path, size):
    # A sparse PDF stream isolates byte-range support from page count.
    offsets = []
    with path.open("wb") as file:
        def emit(text):
            file.write(text.encode("ascii"))

        def obj(content):
            offsets.append(file.tell())
            emit(f"{len(offsets)} 0 obj\n{content}\nendobj\n")

        emit("%PDF-1.7\n")
        obj("<< /Type /Catalog /Pages 2 0 R >>")
        obj("<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
        obj("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>")
        obj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
        content = "BT /F1 22 Tf 70 640 Td (Half a gigabyte, one local page) Tj ET"
        obj(f"<< /Length {len(content)} >>\nstream\n{content}\nendstream")
        offsets.append(file.tell())
        pad = size - 1200
        emit(f"6 0 obj\n<< /Length {pad} >>\nstream\n")
        file.seek(pad, 1)
        emit("\nendstream\nendobj\n")
        xref = file.tell()
        emit("xref\n0 7\n0000000000 65535 f \n")
        for offset in offsets:
            emit("%010d 00000 n \n" % offset)
        emit(f"trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n")
        emit(" " * (size - file.tell()))
        assert file.tell() == size


def verify(browser, host, root, large):
    errors = []
    def start():
        p = browser.new_page(viewport={"width": 1380, "height": 930}, ignore_https_errors=True)
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.set_default_timeout(90000)
        p.goto(host + "/read", wait_until="domcontentloaded")
        p.wait_for_selector("html[data-ready]")
        return p

    page = start()
    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def load(name):
        page.locator("input[type=file]").first.set_input_files(root / name)

    def phone(width):
        page.set_viewport_size({"width": width, "height": 844})

    phone(390)
    for title in ["Tide Call", "Moon Run", "Sun Fist"]:
        click("Read " + title)
        image = page.locator(".rr-fixed img").first
        expect(image).to_be_visible()
        assert image.evaluate("async e=>{await e.decode();return e.naturalWidth}") >= 1024
        click("Back to Reader")
    print("PASS three comics")
    load("chapters.epub")
    page.wait_for_selector(".rr-prose")
    click("Contents")
    expect(page.locator("dialog")).to_contain_text("First rain")
    expect(page.locator("dialog")).not_to_contain_text("Section 1")
    click("Show all sections")
    expect(page.locator("dialog")).to_contain_text("Section 1")
    click("Close panel")
    click("Back to Reader")
    print("PASS EPUB navigation")
    phone(1360)
    load("book.pdf")
    page.wait_for_selector(".reader-text-layer span")
    expect(page.locator(".rr-title b")).to_have_text("Quiet Architecture")
    click("More")
    page.get_by_label("Document title", exact=True).fill("My test book")
    click("Rename")
    expect(page.locator(".rr-title b")).to_have_text("My test book")
    click("Save to bookshelf")
    page.get_by_role("button", name="Saved on this device").wait_for()
    click("Close panel")
    click("Appearance")
    page.get_by_label("Reflow extracted text").check()
    click("Close panel")
    page.locator('.rr-prose[data-page="1"] p').first.wait_for(state="attached")
    click("Contents")
    page.get_by_label("Page number").fill("2")
    click("Go")
    expect(page.locator(".rr-location")).to_have_text("2 of 15")
    click("Back to Reader")
    for width in [1360, 390, 390]:
        phone(width)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("html[data-ready]")
        # Model a late figure above the saved page, after initial layout has settled.
        delay = page.add_style_tag(content='[data-page="0"] .rr-figures { display:none !important }')
        page.locator(".rr-saved button").first.click()
        expect(page.locator(".rr-title b")).to_have_text("My test book")
        leaf = page.locator('.rr-prose[data-page="1"]')
        expect(leaf).to_contain_text("architecture to keep")
        expect(leaf.locator(".rr-figure-canvas canvas")).to_be_visible()
        expect(page.locator(".rr-location")).to_have_text("2 of 15")
        expect(leaf.locator("p").first).to_be_in_viewport()
        above = page.locator('.rr-prose[data-page="0"] .rr-figures')
        expect(above).to_have_count(1)
        delay.evaluate("el=>el.remove()")
        expect(above).to_be_visible()
        page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
        expect(page.locator(".rr-location")).to_have_text("2 of 15")
        expect(leaf.locator("p").first).to_be_in_viewport()
        assert page.locator(".rr-scroll").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        if width == 390:
            click("Zoom in")
            click("Zoom out")
            assert page.locator(".rr-dock").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        click("Back to Reader")
    print("PASS saved reflow, diagrams, title and mobile controls")
    phone(1360)
    load("book.pdf")
    click("Appearance")
    page.get_by_label("Reflow extracted text").uncheck()
    click("Spread")
    page.get_by_role("slider", name="Zoom", exact=True).press("End")
    click("Close panel")
    page.locator(".rr-pan-hint").wait_for()
    click("Back to Reader")
    phone(390)
    load("book.pdf")
    page.wait_for_selector(".rr-raster canvas")
    expect(page.locator(".rr-pages")).to_have_attribute("data-layout", "Scroll")
    expect(page.locator(".rr-zoom")).to_contain_text("100%")
    print("PASS phone view independent of desktop")
    page.context.close()
    page = start()
    load("book.pdf")
    page.wait_for_selector(".reader-text-layer span")
    for needle, tool in [("The ferry home", "Strikethrough"), ("A small reader", "Highlight green"), ("Chapter 1 of", "Underline")]:
        page.locator('[data-page="0"] .reader-text-layer span').filter(has_text=needle).first.evaluate("""el=>{
            const r=document.createRange();r.selectNodeContents(el);
            window.getSelection().removeAllRanges();window.getSelection().addRange(r);
            el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
        }""")
        click(tool)
    click("Draw & annotate")
    def draw(tool, x, y, u, v):
        page.get_by_label("Drawing tool", exact=True).select_option(label=tool)
        box = page.locator('[data-page="0"] .rr-draw-active').bounding_box()
        page.mouse.move(box["x"]+x, box["y"]+y)
        page.mouse.down()
        page.mouse.move(box["x"]+u, box["y"]+v, steps=5)
        page.mouse.up()

    for i, tool in enumerate(["Pen","Pencil","Marker","Highlighter","Line","Arrow","Ellipse","Rectangle"]):
        draw(tool, 20+i*83, 405, 60+i*83, 472)
    click("Undo stroke")
    click("Redo stroke")
    draw("Eraser", 20, 405, 20, 405)
    draw("Sticky note", 670, 105, 670, 105)
    page.get_by_label("Note", exact=True).fill("The bridge is green")
    click("Save note")
    expect(page.locator(".rr-mark")).to_have_count(11)
    page.get_by_label("Search notes and highlights").fill("bridge is")
    expect(page.locator(".rr-mark")).to_have_count(1)
    page.get_by_label("Search notes and highlights").fill("")
    click("Close panel")
    draw("Callout", 398, 220, 110, 265)
    page.get_by_label("Note", exact=True).fill("First drawing")
    click("Save note")
    expect(page.locator(".rr-mark")).to_have_count(12)
    with page.expect_download() as result:
        click("Export annotated PDF")
    result.value.save_as(root / "copy.pdf")
    with fitz.open(root / "copy.pdf") as exported:
        front = exported[0]
        annotations = [(a.type[1], a.info["content"]) for a in front.annots()]
        assert len(exported) == 15 and "Chapter 1 of the field guide" in front.get_text()
        assert {"Highlight","Underline","StrikeOut","Text"} <= {n for n, _ in annotations}
        assert any("The bridge is green" in c for _, c in annotations)
        assert len(front.get_images()) == 1
    print("PASS annotation tools and independent export verification")
    if large:
        page.context.close()
        page = start()
        size = 500 * 1024 * 1024
        padded_pdf(root / "large.pdf", size)
        load("large.pdf")
        expect(page.locator(".reader-text-layer").first).to_contain_text("Half a gigabyte", timeout=120000)
        click("Back to Reader")
        padded_pdf(root / "over.pdf", size+1)
        load("over.pdf")
        page.get_by_text("Choose a non-empty file up to 500 MB.").wait_for()
        print("PASS file size boundary")
    assert not errors, errors
    page.context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("origin")
    parser.add_argument("--large", action="store_true")
    args = parser.parse_args()
    expect.set_options(timeout=45000)
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        root = Path(temp)
        documents(root)
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"])
        try:
            verify(browser, args.origin.rstrip("/"), root, args.large)
        finally:
            browser.close()
