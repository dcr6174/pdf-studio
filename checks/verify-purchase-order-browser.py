"""Run against the real PDF Studio Vite application."""
import os
import re
import shutil
import subprocess
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("BASE_URL", "http://127.0.0.1:4332")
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
        page.goto(base + "/business/purchase-order", wait_until="domcontentloaded", timeout=120000)
        expect(page.get_by_role("heading", name="Purchase Order Maker")).to_be_visible()
        page.get_by_role("button", name="Try sample").click(timeout=60000)
        expect(page.locator(".biz-preview pre")).to_contain_text("Order total: INR 325.00")
        page.get_by_label("Requested delivery date (optional)").fill("2026-04-14")
        page.get_by_role("button", name="Download PDF").click()
        expect(page.get_by_role("alert")).to_contain_text("before the order date")
        page.get_by_label("Requested delivery date (optional)").fill("2026-05-01")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download PDF").click()
        assert pending.value.suggested_filename == "pdf-studio-purchase-order.pdf"
        decoded = subprocess.check_output(["pdftotext", str(pending.value.path()), "-"], text=True)
        for marker in ("PO-DEMO-024", "BUYER", "SUPPLIER", "DELIVER TO", "Order total: INR 325.00"):
            assert marker in decoded, decoded
        assert not writes, writes
        page.get_by_role("link", name="Make a purchase order for office supplies", exact=False).click()
        expect(page).to_have_url(re.compile(r"/business/guides/order-office-supplies$"), timeout=60000)
        expect(page.get_by_role("link", name="Open Purchase Order Maker")).to_be_visible()
        page.get_by_role("link", name="Direct a supplier order to a different delivery address").click()
        expect(page.get_by_text("USD 37.50", exact=False)).to_be_visible()
        page.close()
    browser.close()
print("PASS: desktop and 360px Purchase Order route, invalid date recovery, real PDF download, two guides and no write requests.")
