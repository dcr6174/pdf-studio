"""Run against the local PDF Studio server; needs Python Playwright + Chromium.
Usage: CHROMIUM_PATH=/path/to/chromium python checks/verify-india-calculators-browser.py [origin]
"""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
import os
import sys

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173").rstrip("/")

def visit(page, slug):
    page.goto(f"{origin}/utilities/{slug}", wait_until="networkidle")
    expect(page.locator("main h1")).to_be_visible()

def test(browser):
    desktop = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True, permissions=["clipboard-read", "clipboard-write"])
    page = desktop.new_page()
    visit(page, "sip-calculator")
    expect(page.locator(".india-total")).to_have_text("₹3,67,384.28")
    expect(page.locator(".india-breakdown")).to_contain_text("₹67,384.28")
    monthly = page.get_by_label("Monthly investment", exact=True)
    slider = page.get_by_role("slider", name="Adjust monthly investment")
    slider.focus()
    slider.press("ArrowRight")
    expect(monthly).to_have_value("5500")
    expect(page.locator(".india-total")).not_to_have_text("₹3,67,384.28")
    monthly.fill("5,001.25")
    expect(slider).to_have_value("5001.25")
    monthly.fill("oops")
    expect(monthly).to_have_attribute("aria-invalid","true")
    expect(page.get_by_role("button", name="Copy result")).to_be_disabled()
    expect(page.locator(".india-total")).to_have_text("Not ready")
    page.get_by_role("button", name="Reset example").click()
    expect(page.locator(".india-total")).to_have_text("₹3,67,384.28")
    page.get_by_role("button", name="Copy result").click()
    expect(page.get_by_role("status")).to_have_text("Breakdown copied.")
    assert "₹3,67,384.28" in page.evaluate("navigator.clipboard.readText()")
    with page.expect_download() as result_file:
        page.get_by_role("button", name="Download breakdown").click()
    assert result_file.value.suggested_filename == "pdf-studio-sip-calculator.txt"
    assert "₹67,384.28" in Path(result_file.value.path()).read_text()
    visit(page, "emi-calculator")
    page.get_by_label("Loan amount", exact=True).fill("10,00,000")
    page.get_by_label("Annual interest rate", exact=True).fill("8.5")
    page.get_by_label("Term in months", exact=True).fill("240")
    expect(page.locator(".india-total")).to_have_text("₹8,678.23")
    expect(page.locator(".india-breakdown")).to_contain_text("₹10,82,775.76")
    visit(page, "gst-inclusive")
    expect(page.locator(".india-total")).to_have_text("₹1,180.00")
    page.get_by_role("button", name="5%", exact=True).click()
    expect(page.get_by_label("GST rate", exact=True)).to_have_value("5")
    page.get_by_label("Price before GST", exact=True).fill("1050")
    page.get_by_role("button", name="Remove GST", exact=True).click()
    expect(page.get_by_label("GST rate", exact=True)).to_have_value("5")
    expect(page.get_by_label("Price including GST", exact=True)).to_have_value("1050")
    expect(page.locator(".india-total")).to_have_text("₹1,000.00")
    visit(page, "gst-exclusive")
    expect(page.locator(".india-total")).to_have_text("₹1,000.00")
    visit(page, "word-counter")
    expect(page.get_by_role("button", name="Run tool")).to_be_visible()
    desktop.close()

    mobile = browser.new_context(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
    page=mobile.new_page()
    visit(page, "sip-calculator")
    box=page.locator(".india-total").bounding_box()
    fields=page.locator(".india-inputs").bounding_box()
    assert box["y"] < fields["y"]
    assert page.locator(".india-range").first.bounding_box()["height"] >= 44
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    page.get_by_label("Term in months", exact=True).fill("1")
    expect(page.locator(".india-total")).to_have_text("₹5,000.00")
    mobile.close()

with sync_playwright() as tools:
    browser=tools.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    test(browser)
    browser.close()
print("PASS: live SIP and EMI, GST route/instant mode with retained values, keyboard slider, invalid input, copy/download, generic route regression and 360px mobile layout.")
