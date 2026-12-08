"""Run against a local deployment: python checks/verify-planning-ui-browser.py [origin]."""
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    try:
        page = browser.new_page(viewport={"width": 1366, "height": 768}, accept_downloads=True)
        page.goto(origin + "/planning")
        expect(page.locator("a.planning-card")).to_have_count(50)
        page.get_by_role("link", name="Weighted grade calculator").click()
        page.wait_for_load_state("networkidle")
        expect(page.locator(".planning-value")).to_have_text("85%")
        page.get_by_label("Assessment 1 score (%)", exact=True).fill("100")
        expect(page.locator(".planning-value")).to_have_text("91%")
        page.get_by_label("Assessment 1 weight (%)", exact=True).fill("29")
        expect(page.locator(".planning-error")).to_contain_text("100%")
        expect(page.get_by_role("button", name="Download")).to_be_disabled()
        page.get_by_role("button", name="Reset sample").click()
        expect(page.locator(".planning-value")).to_have_text("85%")
        with page.expect_download() as download:
            page.get_by_role("button", name="Download").click()
        assert download.value.suggested_filename == "pdf-studio-weighted-grade.txt"
        assert "Weighted grade: 85%" in Path(download.value.path()).read_text()
        page.goto(origin + "/planning/attendance-target")
        page.wait_for_load_state("networkidle")
        expect(page.locator(".planning-value")).to_have_text("10")
        page.get_by_label("Target attendance (%)", exact=True).fill("100")
        expect(page.locator(".planning-value")).to_have_text("Not attainable")
        page.goto(origin + "/planning/conversion-funnel")
        page.wait_for_load_state("networkidle")
        expect(page.locator(".planning-value")).to_have_text("1.2%")
        page.get_by_label("Customers from those leads", exact=True).fill("801")
        expect(page.locator(".planning-error")).to_contain_text("Each later stage")
        page.goto(origin + "/planning/ohms-law-current")
        page.wait_for_load_state("networkidle")
        expect(page.locator(".planning-value")).to_have_text("0.1 A")
        page.get_by_label("Resistance (Ω)", exact=True).fill("0")
        expect(page.locator(".planning-error")).to_be_visible()
        page.get_by_label("Resistance (Ω)", exact=True).fill("60")
        expect(page.locator(".planning-value")).to_have_text("0.2 A")
        page.goto(origin + "/planning/quadratic-equation")
        page.wait_for_load_state("networkidle")
        expect(page.locator(".planning-value")).to_have_text("2, 3")
        page.get_by_label("Coefficient a", exact=True).fill("0")
        expect(page.locator(".planning-error")).to_contain_text("nonzero")
        mobile = browser.new_page(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
        mobile.goto(origin + "/planning/shift-hours")
        mobile.wait_for_load_state("networkidle")
        expect(mobile.locator(".planning-value")).to_have_text("7h 30m")
        mobile.get_by_label("Unpaid break (minutes)").fill("60")
        expect(mobile.locator(".planning-value")).to_have_text("7h 0m")
        assert mobile.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    finally:
        browser.close()
print("PASS: planning directory, reactive grade and shift results, invalid input, reset, download and mobile layout.")
