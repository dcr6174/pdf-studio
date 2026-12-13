"""Offline-capable Reader UI checks using generated documents. Use a local build."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
import sys
import fitz
from playwright.sync_api import sync_playwright, expect


def verify(browser, origin, root):
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(origin.rstrip("/") + "/read", wait_until="domcontentloaded")
    page.wait_for_selector("html[data-ready]")

    def click(title):
        page.get_by_role("button", name=title, exact=True).first.click()

    expect(page.locator(".rr-story")).to_have_count(6)
    for title in ("Moon Run", "Tide Call", "Sun Fist"):
        click("Read " + title)
        expect(page.locator(".rr-pages > article")).to_have_count(13)
        for n in range(13):
            if n:
                click("Next page")
            expect(page.locator(".rr-location")).to_have_text(f"{n+1} of 13")
            image = page.locator(f'[data-page="{n}"] img').first
            expect(image).to_be_in_viewport()
            assert image.evaluate("async e=>{await e.decode();return e.naturalWidth}") >= 800
        click("Back to Reader")
    print("PASS all 39 comic pages in the shared sample list")

    pdf = fitz.open()
    source = pdf.new_page(width=720, height=300)
    source.insert_text((55, 92), "Reading under a golden sky", fontsize=32)
    source.insert_text((55, 157), "Private reader chapter one", fontsize=32)
    photo = root / "scan.png"
    source.get_pixmap(matrix=fitz.Matrix(2, 2)).save(str(photo))
    source.insert_image(fitz.Rect(40, 180, 190, 255), filename=str(photo))
    source.insert_link({"kind": fitz.LINK_URI, "from": fitz.Rect(55, 55, 242, 96),
                        "uri": "https://example.org/one"})
    pdf.new_page().insert_text((55, 95), "A whale swims into the harbour.")
    pdf.save(str(root / "input.pdf"))
    pdf.close()
    click("Scan pages")
    page.get_by_label("Select page photos").set_input_files([photo, photo])
    click("Open 2 pages for OCR")
    click("Recognize whole document")
    page.get_by_text("2 recognized", exact=False).wait_for(timeout=150000)
    editor = page.get_by_label("Correct recognized text")
    assert "golden sky" in editor.input_value().lower()
    editor.fill("Reading under the sky\nChapter corrected")
    page.get_by_label("Review a page").select_option("1")
    expect(page.locator(".rr-location")).to_have_text("2 of 2")
    with page.expect_download() as result:
        click("Save searchable PDF")
    result.value.save_as(root / "searchable.pdf")
    with fitz.open(root / "searchable.pdf") as pdf:
        assert len(pdf) == 2 and "Chapter corrected" in pdf[0].get_text()
        assert "golden sky" in pdf[1].get_text().lower() and all(p.get_images() for p in pdf)
    print("PASS two scans, page selection, corrections and searchable copy")
    click("Close panel")
    click("Back to Reader")
    page.set_viewport_size({"width": 1370, "height": 910})
    page.locator("input[type=file]").first.set_input_files(root / "input.pdf")
    page.wait_for_selector(".reader-text-layer span")
    click("Studio tools")
    page.locator("summary").filter(has_text="Ask this document").click()
    page.get_by_label("Ask this document", exact=True).fill("Where is the whale?")
    click("Find")
    expect(page.locator(".rr-answer").first).to_contain_text("Page 2")
    page.locator("summary").filter(has_text="Edit").click()
    click("Replace images or links on page 1")
    page.get_by_label("Web address 1").fill("https://example.org/two")
    page.locator(".rr-objects input[type=file]").first.set_input_files(photo)
    with page.expect_download() as result:
        click("Save edited PDF copy")
    result.value.save_as(root / "edited.pdf")
    with fitz.open(root / "edited.pdf") as pdf:
        assert pdf[0].get_links()[0]["uri"] == "https://example.org/two"
        assert len(pdf[0].get_images()) == 1
    page.locator("summary").filter(has_text="Pages").click()
    with page.expect_popup() as popup:
        click("Organize")
    tool = popup.value
    tool.wait_for_url(origin.rstrip("/") + "/tools/organize-pdf", timeout=120000)
    expect(tool.locator("body")).to_contain_text("input.pdf", timeout=90000)
    assert tool.evaluate("sessionStorage.getItem('pdf-studio.handoff')") is None
    expect(page.locator(".rr-location")).to_have_text("1 of 2")
    assert not errors, errors
    print("PASS passage lookup, link and image replacement and one-time transfer")
    context.close()


if __name__ == "__main__":
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        expect.set_options(timeout=60000)
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"])
        try:
            verify(browser, sys.argv[1], Path(tmp))
        finally:
            browser.close()
