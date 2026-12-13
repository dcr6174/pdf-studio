"""Test the real rent receipt page; requires Chromium, Playwright and Poppler."""
import os
import re
import shutil
import subprocess
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("BASE_URL", "http://127.0.0.1:4347")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"), args=["--no-sandbox"],
    )
    for width, height in ((1366, 900), (360, 760)):
        page = browser.new_page(viewport={"width": width, "height": height})
        writes = []
        page.on("request", lambda r: writes.append(r.url) if r.method not in {"GET", "HEAD", "OPTIONS"} else None)
        page.goto(base + "/business", wait_until="networkidle", timeout=120000)
        page.get_by_role("link", name="Rent Receipt Maker", exact=False).click()
        expect(page.get_by_role("heading", name="Rent Receipt Maker")).to_be_visible()
        page.get_by_role("button", name="Try sample").click(timeout=60000)
        expect(page.locator(".biz-record-paper pre")).to_contain_text("INR 12,500.00")
        page.get_by_label("Rental period end").fill("2026-04-30")
        expect(page.get_by_role("button", name="Download PDF")).to_be_disabled()
        expect(page.locator(".biz-record-status")).to_contain_text("before its start")
        page.get_by_label("Rental period end").fill("2026-05-31")
        if width == 360:
            page.get_by_label("Rental period start").fill("2026-08-01")
            page.get_by_label("Rental period end").fill("2026-08-31")
            page.get_by_label("Payment received", exact=True).fill("2026-09-05")
            page.get_by_label("Amount received").fill("300")
            page.get_by_role("combobox", name="Currency").select_option("USD")
            page.get_by_label("Notes (optional)").fill("Partial rent payment.")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download PDF").click()
        assert pending.value.suggested_filename == "pdf-studio-rent-receipt.pdf"
        decoded = subprocess.check_output(["pdftotext", str(pending.value.path()), "-"], text=True)
        for marker in ("RENT RECEIPT", "Flat 2B", "Acknowledged by:", "INR 12,500.00" if width>360 else "USD 300.00"):
            assert marker in decoded, decoded
        if width == 360:
            assert "Payment received: 2026-09-05" in decoded and "Rental period: 2026-08-01 to 2026-08-31" in decoded
        page.get_by_role("button", name="Clear", exact=True).click()
        expect(page.get_by_role("button", name="Download PDF")).to_be_disabled()
        expect(page.locator(".biz-record-paper")).to_have_count(0)
        assert not writes, writes
        page.get_by_role("link", name="Record rent received for one month").click()
        expect(page).to_have_url(re.compile(r"/guides/document-one-month-of-rent$"), timeout=60000)
        expect(page.get_by_role("link", name="Open Rent Receipt Maker")).to_be_visible()
        page.get_by_role("link", name="Record a partial rent payment received after the rental month").click()
        expect(page.get_by_role("heading", name="Record a partial rent payment received after the rental month")).to_be_visible()
        page.close()
    browser.close()
print("PASS: real desktop and 360px downloads decoded as searchable PDF, verified both cases and guides; no write requests.")
