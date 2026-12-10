"""Smoke-test the actual QR label route against a running local Vite server."""
import os
import re
import shutil
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("BASE_URL", "http://127.0.0.1:4326")
path = "/utilities/qr-label-sheet"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"), args=["--no-sandbox"],
    )
    for width, height in ((1366, 900), (360, 760)):
        page = browser.new_page(viewport={"width": width, "height": height})
        writes = []
        page.on("request", lambda request: writes.append(request.url)
                if request.method not in {"GET", "HEAD", "OPTIONS"} else None)
        page.goto(base + path, wait_until="domcontentloaded", timeout=120000)
        expect(page.get_by_role("heading", name="QR Label Sheet Maker")).to_be_visible()
        page.get_by_role("button", name="Build label sheet").click(timeout=60000)
        expect(page.get_by_role("alert")).to_contain_text("at least one")
        page.get_by_role("button", name="Load sample labels").click()
        page.get_by_label("Paper").select_option("letter")
        page.get_by_label("Label size").select_option("cards")
        page.get_by_label("Copies per code").fill("3")
        page.get_by_role("button", name="Build label sheet").click()
        expect(page.get_by_text("9 labels · 2 pages · US Letter")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        expect(page.get_by_role("img", name="Label sheet, page 1")).to_be_visible()
        page.get_by_role("button", name="Next", exact=True).click()
        expect(page.get_by_role("img", name="Label sheet, page 2")).to_be_visible()
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download PDF").click()
        assert pending.value.suggested_filename == "pdf-studio-qr-labels.pdf"
        with open(pending.value.path(), "rb") as pdf:
            assert pdf.read(5) == b"%PDF-"
        assert not writes, writes
        page.get_by_label("Copies per code").fill("1")
        expect(page.get_by_role("button", name="Download PDF")).to_have_count(0)
        page.get_by_role("link", name="Print unique QR labels for equipment").click()
        expect(page).to_have_url(re.compile(r"/utilities/qr-guides/print-asset-qr-labels$"), timeout=60000)
        expect(page.get_by_role("link", name="Back to QR Label Sheet Maker")).to_be_visible()
        expect(page.get_by_role("link", name="Make repeat QR table cards for an event")).to_be_visible()
        page.close()
    browser.close()
print("PASS: wide and narrow QR label route, pagination, PDF download, no writes and two linked guides.")
