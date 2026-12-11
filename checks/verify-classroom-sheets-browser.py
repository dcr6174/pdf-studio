"""Read all six guides and exercise three classroom tools against a local production Worker."""
import os
import re
import subprocess
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = os.environ["PDF_TEST_ORIGIN"]
cases = [
    ("arithmetic-worksheet-maker", "Arithmetic Worksheet Maker",
     "practice sheet", "answer key", r"3\s*\+\s*4\s*=\s*7"),
    ("scoring-rubric-maker", "Scoring Rubric Maker",
     "rubric", None, r"Total score: ____ / 10"),
    ("spelling-dictation-sheet", "Spelling Dictation Sheet Maker",
     "student sheet", "reader script", r"pair\b[\s\S]*pear\b"),
]


def text_from_download(page, name):
    with page.expect_download() as action:
        page.get_by_role("button", name="Download " + name + " PDF", exact=True).click()
    result = action.value
    assert result.suggested_filename.startswith("pdf-studio-")
    content = Path(result.path()).read_bytes()
    assert content.startswith(b"%PDF-")
    return subprocess.run(["pdftotext", "-layout", "-", "-"], input=content, check=True, capture_output=True).stdout.decode()


with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        page = browser.new_page(viewport={"width": width, "height": 800}, has_touch=width == 360)
        writes = []; content_leaks = []
        def inspect(request):
            if request.method not in {"GET", "HEAD", "OPTIONS"}:
                writes.append(request.url)
            if "private_fixture" in request.url or "private_fixture" in (request.post_data or ""):
                content_leaks.append(request.url)
        page.on("request", inspect)
        for slug, title, primary, key, expected in cases:
            base = "/utilities/" + slug
            response = page.goto(origin + base, wait_until="domcontentloaded")
            assert response.status == 200
            expect(page.get_by_role("heading", level=1, name=title)).to_be_visible()
            page.get_by_role("button", name="Try sample").click()
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            hrefs = page.get_by_role("navigation", name="Worked examples").get_by_role("link").evaluate_all("xs => xs.map(x=>x.getAttribute('href'))")
            assert len(hrefs) == 2
            if slug == "arithmetic-worksheet-maker":
                qty=page.get_by_role("spinbutton", name="Questions")
                qty.fill("121")
                expect(page.get_by_role("alert")).to_contain_text("1 to 120")
                expect(page.get_by_role("button", name="Download practice sheet PDF")).to_have_count(0)
                qty.fill("25")
                page.get_by_role("button", name="Next page").click()
                expect(page.get_by_role("status")).to_contain_text("Page 2 of 2")
                qty.fill("2")
            if slug == "spelling-dictation-sheet":
                page.get_by_role("textbox", name="Words and clues").fill("pair | I have a pair of gloves.\npear | The pear is ripe.\nprivate_fixture")
                page.get_by_role("combobox", name="Preview", exact=True).select_option("key")
                expect(page.get_by_role("img",name="Reader script page preview")).to_be_visible()
            main_doc = text_from_download(page, primary)
            if key:
                key_doc = text_from_download(page, key)
                assert re.search(expected, key_doc)
            else:
                assert re.search(expected, main_doc)
            if slug == "spelling-dictation-sheet":
                assert not re.search(r"\b(pair|pear)\b|private_fixture",main_doc)
                assert "private_fixture" in key_doc
            if slug == "arithmetic-worksheet-maker":
                assert not re.search(r"=\s*7",main_doc)
            for href in hrefs:
                response = page.goto(origin + href, wait_until="domcontentloaded")
                assert response.status == 200
                expect(page.get_by_role("heading", name="Check your answer")).to_be_visible()
                expect(page.get_by_role("link", name="Open "+title, exact=True)).to_have_attribute("href",base)
            assert not writes, writes
            assert not content_leaks, content_leaks
        page.close()
    browser.close()
print("PASS: classroom desktop and mobile search-facing routes, six linked guides, exact separate downloads, validation, pagination, no uploads.")
