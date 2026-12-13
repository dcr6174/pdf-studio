"""Verify real PDF Studio Salary Slip Maker downloads; needs Playwright, Chromium, Poppler."""
import os
import re
import shutil
import subprocess
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("BASE_URL", "http://127.0.0.1:4350")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"), args=["--no-sandbox"],
    )
    for width, height in ((1366, 900), (360, 760)):
        page = browser.new_page(viewport={"width": width, "height": height})
        writes = []
        page.on("request", lambda r: writes.append(r.url) if r.method not in {"GET", "HEAD", "OPTIONS"} else None)
        page.goto(base + "/business", wait_until="networkidle", timeout=120000)
        page.get_by_role("link", name="Salary Slip Maker", exact=False).click()
        expect(page.get_by_role("heading", name="Salary Slip Maker")).to_be_visible()
        page.get_by_role("button", name="Try sample").click(timeout=60000)
        expect(page.locator(".biz-record-paper pre")).to_contain_text("Net pay: INR 36,000.50")
        page.get_by_label("Deductions (optional)").fill("Wrong | 999999")
        expect(page.get_by_role("button", name="Download PDF")).to_be_disabled()
        expect(page.locator(".biz-record-status")).to_contain_text("exceed earnings")
        if width == 360:
            page.get_by_role("combobox", name="Currency").select_option("USD")
            page.get_by_label("Earnings", exact=True).fill("Hourly pay | 240.10\nExtra shift | 59.90")
            page.get_by_label("Deductions (optional)").fill("")
            expected = ["Gross earnings: USD 300.00", "Total deductions: USD 0.00", "Net pay: USD 300.00"]
        else:
            page.get_by_label("Deductions (optional)").fill("Employee contribution | 1500.25\nBenefits | 249.50")
            expected = ["Gross earnings: INR 37,750.25", "Total deductions: INR 1,749.75", "Net pay: INR 36,000.50"]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download PDF").click()
        assert pending.value.suggested_filename == "pdf-studio-salary-slip.pdf"
        words = subprocess.check_output(["pdftotext", str(pending.value.path()), "-"], text=True)
        for marker in ["SALARY SLIP", "Pay month: 2026-05", "Cedar Workshop", *expected]:
            assert marker in words, words
        page.get_by_role("button", name="Clear", exact=True).click()
        expect(page.get_by_role("button", name="Download PDF")).to_be_disabled()
        expect(page.locator(".biz-record-paper")).to_have_count(0)
        assert not writes, writes
        page.get_by_role("link", name="Prepare a monthly slip from recorded payroll").click()
        expect(page).to_have_url(re.compile(r"/guides/prepare-a-monthly-salary-slip$"), timeout=60000)
        expect(page.get_by_role("link", name="Open Salary Slip Maker")).to_be_visible()
        page.get_by_role("link", name="Make a slip for pay with no recorded deductions").click()
        expect(page.get_by_role("heading", name="Make a slip for pay with no recorded deductions")).to_be_visible()
        page.close()
    browser.close()
print("PASS: real desktop and 360px Salary Slip route, invalid recovery, two independently read searchable PDFs, guides and no write requests.")
