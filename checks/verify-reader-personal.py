"""Exercise the private study and personal library flows using synthetic local documents."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
import sys
import fitz
from playwright.sync_api import sync_playwright, expect


def verify(browser, origin, root):
    context = browser.new_context(viewport={"width": 1360, "height": 900})
    p = context.new_page()
    errors, leaked = [], []
    p.on("pageerror", lambda exc: errors.append(str(exc)))
    p.on("request", lambda req: leaked.append(req.url) if any(
        token in req.url + (req.post_data or "") for token in ("QuartzRelay", "NeverSend", "Violettest")
    ) else None)
    p.set_default_timeout(45000)
    p.goto(origin.rstrip("/") + "/read", wait_until="domcontentloaded", timeout=120000)
    p.wait_for_selector("html[data-ready]")
    print("PASS Reader loaded", flush=True)

    def button(name):
        return p.get_by_role("button", name=name, exact=True).first

    def click(name):
        button(name).click()

    def load(name):
        p.get_by_label("Open a local document").set_input_files(root / name)
        expect(p.locator(".rr-work").first).to_be_visible()

    def download(name, target):
        with p.expect_download() as result:
            click(name)
        result.value.save_as(root / target)

    def select_word():
        p.locator(".rr-prose p").first.evaluate("""el=>{
          const range=document.createRange();
          range.setStart(el.firstChild,0);
          range.setEnd(el.firstChild,11);
          const selection=window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
        }""")

    old = "QuartzRelay carries signals across valleys. The relay was built in winter."
    new = "QuartzRelay carries signals across valleys. The relay was built in summer."
    (root / "NeverSend.txt").write_text(old)
    (root / "revised.txt").write_text(new)
    load("NeverSend.txt")
    select_word()
    click("Study selection")
    expect(p.get_by_label("Study passage")).to_have_value("QuartzRelay")
    p.get_by_label("Meaning or example").fill("Violettest example")
    click("Save word")
    p.get_by_text("Saved to My bookshelf", exact=False).first.wait_for()
    # Simulate an unavailable language-pack catalog without downloading a model.
    p.evaluate("Object.defineProperty(window,'Translator',{configurable:true,value:{availability:()=>new Promise(()=>{})}})")
    click("Translate")
    expect(p.get_by_label("To", exact=True)).to_be_visible()
    p.get_by_label("To", exact=True).select_option("te")
    expect(p.get_by_label("Study passage")).to_have_value("QuartzRelay")
    p.get_by_label("Study passage").fill("QuartzRelay passage")
    expect(p.get_by_label("To", exact=True)).to_have_value("te")
    expect(button("Check again")).to_be_visible(timeout=15000)
    p.evaluate("delete window.Translator")
    click("Flashcards")
    click("Reveal answer")
    expect(p.locator(".rr-paper strong")).to_have_text("QuartzRelay")
    click("Practice")
    p.get_by_label("Missing word").fill("QuartzRelay")
    click("Check answer")
    expect(p.locator(".rr-paper strong")).to_contain_text("Correct")
    click("Revision")
    download("Download revision notes", "notes.md")
    notes = (root / "notes.md").read_text()
    assert "QuartzRelay" in notes and "p. 1" in notes and "Recall" in notes
    click("Close panel")
    click("Open in new tab")
    load("revised.txt")
    expect(p.locator(".rr-title b").first).to_have_text("revised")
    click("Private study")
    click("Compare")
    click("Compare text")
    expect(p.locator("dialog")).to_contain_text("1 added · 1 removed")
    expect(p.locator("dialog")).to_contain_text("winter")
    expect(p.locator("dialog")).to_contain_text("summer")
    click("Close panel")
    click("Back to Reader")
    expect(p.locator(".rr-prose").first).to_contain_text("winter")
    click("Back to Reader")
    print("PASS selection, vocabulary, flashcards, practice, revision export and two-version comparison", flush=True)

    pdf = fitz.open()
    pdf.new_page().insert_text((40, 60), "The first chapter describes greenhouse construction.")
    pdf.new_page().insert_text((40, 60), "QuartzRelay protects the seedlings from cold nights.")
    pdf.set_metadata({"title": "Field journal"})
    pdf.set_toc([[1, "Opening chapter", 1], [1, "Plants", 2]])
    pdf.save(root / "research.pdf")
    pdf.close()
    load("research.pdf")
    expect(p.locator(".reader-text-layer").first).to_contain_text("greenhouse")
    click("Private study")
    p.get_by_label("Study question").fill("What protects seedlings?")
    click("Find answer")
    expect(p.locator("dialog .rr-result").first).to_contain_text("Page 2")
    p.locator("dialog .rr-result").first.click()
    expect(p.locator(".rr-location")).to_have_text("2 of 2")
    click("Bookmark this page")
    click("Private study")
    click("Summary")
    p.get_by_label("Study range").select_option("1")
    expect(p.locator("dialog .rr-result").first).to_contain_text("QuartzRelay")
    expect(p.locator("dialog")).not_to_contain_text("greenhouse construction")
    click("Close panel")
    click("More")
    click("Save to bookshelf")
    expect(button("Saved on this device")).to_be_visible()
    click("Close panel")
    click("Back to Reader")
    print("PASS PDF question, page citation, chapter summary, bookmark and cover save", flush=True)

    p.set_viewport_size({"width": 390, "height": 844})
    (root / "cities.csv").write_text('City,Count\n"Chennai, IN",12\n=SUM(A1),15\n')
    load("cities.csv")
    click("More")
    click("Private study")
    click("Tables")
    expect(p.locator("dialog table tr")).to_have_count(3)
    assert p.locator("dialog").evaluate("el=>el.scrollWidth <= el.clientWidth + 1")
    download("Download CSV", "table.csv")
    data = (root / "table.csv").read_text()
    assert '"Chennai, IN"' in data and "'=SUM(A1)" in data
    click("Close panel")
    click("Back to Reader")
    click("My bookshelf")
    expect(p.locator("dialog .rr-saved img")).to_be_visible()
    click("Favorite")
    expect(button("Favorite")).to_have_attribute("aria-pressed", "true")
    click("Set collection")
    p.get_by_label("Collection name").fill("Research")
    click("Save")
    p.get_by_label("Collection filter").select_option(label="Research")
    expect(p.locator("dialog .rr-saved")).to_have_count(1)
    p.get_by_label("Collection filter").select_option(label="Favorites")
    expect(p.locator("dialog .rr-saved")).to_have_count(1)
    assert p.locator("dialog").evaluate("el=>el.scrollWidth <= el.clientWidth + 1")
    click("Activity")
    p.get_by_label("Daily reading goal").select_option("15")
    expect(p.locator(".rr-journal")).to_contain_text("15 min today")
    expect(p.locator("dialog .rr-result").filter(has_text="Field journal")).to_contain_text("p. 2")
    click("Words")
    expect(p.locator("dialog")).to_contain_text("Violettest example")
    click("Learned")
    expect(p.locator("dialog")).to_contain_text("1 of 1 learned")
    print("PASS phone CSV, formula escaping, shelf cover, collection, favorite, goal, history and vocabulary", flush=True)
    click("Profiles")
    download("Download backup", "library.psreader")
    raw = (root / "library.psreader").read_bytes()
    assert raw.startswith(b"PSREADER1") and b"%PDF-" in raw
    p.get_by_label("New profile name").fill("Second reader")
    click("Create")
    expect(p.locator("dialog")).to_have_count(0)
    click("My bookshelf")
    expect(p.locator("dialog")).to_contain_text("0 saved")
    click("Words")
    expect(p.locator("dialog")).not_to_contain_text("Violettest")
    click("Close panel")
    load("research.pdf")
    expect(p.locator(".rr-location")).to_have_text("1 of 2")
    expect(button("Bookmark this page")).to_be_visible()
    click("Back to Reader")
    click("My bookshelf")
    click("Profiles")
    (root / "bad.psreader").write_bytes(raw[:-1] + bytes([raw[-1] ^ 1]))
    p.get_by_label("Reader backup", exact=True).set_input_files(root / "bad.psreader")
    expect(p.locator("dialog")).to_contain_text("Could not restore")
    p.get_by_label("Reader backup", exact=True).set_input_files(root / "library.psreader")
    expect(p.locator("dialog")).to_have_count(0)
    p.reload(wait_until="domcontentloaded")
    p.wait_for_selector("html[data-ready]")
    expect(p.locator(".rr-saved")).to_have_count(1)
    click("My bookshelf")
    expect(p.locator(".rr-journal")).to_contain_text("restored")
    expect(p.locator(".rr-journal")).to_contain_text("15 min today")
    expect(button("Favorite")).to_have_attribute("aria-pressed", "true")
    expect(p.locator("dialog .rr-saved")).to_contain_text("Research")
    click("Words")
    expect(p.locator("dialog")).to_contain_text("1 of 1 learned")
    click("Books")
    p.locator("dialog .rr-saved button").first.click()
    expect(p.locator(".rr-location")).to_have_text("2 of 2")
    expect(button("Remove bookmark")).to_be_visible()
    click("Back to Reader")
    assert not errors, errors
    assert not leaked, leaked
    print("PASS isolated profiles, rejection of corrupt backup, restore, reload, progress, bookmark and privacy markers", flush=True)
    context.close()


if __name__ == "__main__":
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        expect.set_options(timeout=45000)
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--disable-dev-shm-usage", "--no-sandbox", "--disable-gpu"])
        try:
            verify(browser, sys.argv[1], Path(tmp))
        finally:
            browser.close()
