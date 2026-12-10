"""Run against the Vite app; BASE_URL selects the server under test."""
import os
import re
import shutil
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("BASE_URL", "http://127.0.0.1:4331")
entry = "/utilities/omr-sheet-maker"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"),
        args=["--no-sandbox"],
    )
    for width, height in ((1366, 900), (360, 760)):
        page = browser.new_page(viewport={"width": width, "height": height})
        writes = []
        page.on("request", lambda req: writes.append(req.url)
                if req.method not in {"GET", "HEAD", "OPTIONS"} else None)
        page.goto(base + entry, wait_until="domcontentloaded", timeout=120000)
        expect(page.get_by_role("heading", name="OMR Practice Sheet Maker")).to_be_visible()
        page.get_by_role("button", name="Try 75-question sample").click(timeout=60000)
        expect(page.get_by_text("Questions 1 to 62 · A4 · Page 1 of 2")).to_be_visible()
        assert page.locator(".omr-paper circle").count() == 248
        page.get_by_role("button", name="Next page").click()
        expect(page.get_by_role("img", name="Answer sheet preview, questions 63 to 75")).to_be_visible()
        assert page.locator(".omr-paper circle").count() == 52
        page.get_by_role("combobox", name="Paper size", exact=True).select_option("letter")
        page.get_by_role("spinbutton", name="Questions", exact=True).fill("201")
        expect(page.get_by_role("alert")).to_contain_text("1 to 200")
        expect(page.get_by_role("button", name="Download PDF")).to_have_count(0)
        page.get_by_role("spinbutton", name="Questions", exact=True).fill("60")
        page.get_by_role("combobox", name="Choices per question", exact=True).select_option("6")
        expect(page.get_by_text("Questions 1 to 58 · US Letter · Page 1 of 2")).to_be_visible()
        assert page.locator(".omr-paper circle").count() == 348
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download PDF").click()
        assert pending.value.suggested_filename == "pdf-studio-omr-practice-sheet.pdf"
        with open(pending.value.path(), "rb") as result:
            assert result.read(5) == b"%PDF-"
        assert not writes, writes
        page.get_by_role("link", name="Print a 20-question classroom quiz sheet").click()
        expect(page).to_have_url(re.compile(r"/guides/make-a-short-classroom-answer-sheet$"), timeout=60000)
        expect(page.get_by_role("link", name="Open OMR Practice Sheet Maker")).to_be_visible()
        page.get_by_role("link", name="Set up a 75-question mock test answer sheet").click()
        expect(page.get_by_text("Verify question 62 ends page 1", exact=False)).to_be_visible()
        page.close()
    browser.close()
print("PASS: real desktop and 360 px route, preview ranges, PDF download, guides, input recovery and no write requests.")
