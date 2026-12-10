"""Run on local PDF Studio: python checks/verify-everyday-ui-browser.py [origin].
Requires Playwright and Chromium. Optionally set CHROMIUM_PATH and SCREENSHOT_DIR.
"""
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
shots = os.environ.get("SCREENSHOT_DIR")


def ready(page, target):
    page.goto(origin + target)
    # The utility pages are SSR; interact only once React has hydrated.
    page.wait_for_load_state("networkidle")
    expect(page.locator("main.everyday-page h1")).to_be_visible()


def save(page, name):
    if shots:
        page.screenshot(path=str(Path(shots) / name), animations="disabled")


def verify(browser):
    desktop = browser.new_context(
        viewport={"width": 1440, "height": 1080}, accept_downloads=True,
        permissions=["clipboard-read", "clipboard-write"],
    )
    page = desktop.new_page()
    ready(page, "/utilities")
    source_html = page.request.get(origin + "/utilities").text()
    assert len(set(re.findall(r'href="/utilities/([a-z0-9-]+)"', source_html))) >= 758
    save(page, "PDF-Studio-Utilities-Desktop.png")
    expect(page.get_by_role("button", name="Previous")).to_be_disabled()
    page.get_by_role("button", name="Next", exact=True).click()
    expect(page.get_by_text("Page 2 of", exact=False)).to_be_visible()
    page.get_by_role("button", name="Unit conversions").click()
    page.get_by_label("Measurement type").select_option("Temperature")
    expect(page.locator(".everyday-result-count")).to_have_text("6 results")
    expect(page.get_by_role("link", name=re.compile("Celsius to Fahrenheit",re.I))).to_be_visible()
    page.get_by_role("searchbox", name="Search utilities").fill("nothing matches this")
    expect(page.get_by_role("heading", name="No matching tools")).to_be_visible()
    page.get_by_role("button", name="Reset filters").click()
    search = page.get_by_role("searchbox", name="Search utilities")
    search.fill("json formatter")
    expect(page.locator(".everyday-result-count")).to_have_text("1 result")
    page.get_by_role("link", name=re.compile("JSON formatter",re.I)).click()
    page.wait_for_load_state("networkidle")
    source = page.get_by_role("textbox", name="Input", exact=True)
    result = page.get_by_role("textbox", name="Result", exact=True)
    page.get_by_role("button", name="Try sample").click()
    expect(result).to_have_value('{\n  "name": "Studio",\n  "count": 3\n}')
    save(page, "PDF-Studio-Utility-Workspace.png")
    page.get_by_role("button", name="Copy result").click()
    expect(page.locator(".everyday-notice")).to_have_text("Result copied.")
    assert page.evaluate("navigator.clipboard.readText()") == result.input_value()
    with page.expect_download() as file:
        page.get_by_role("button", name="Download text").click()
    assert file.value.suggested_filename == "pdf-studio-json-formatter.txt"
    assert Path(file.value.path()).read_text() == result.input_value()
    source.fill("{broken")
    source.press("Control+Enter")
    expect(page.get_by_role("alert")).to_be_visible()
    expect(page.get_by_role("button", name="Copy result")).to_be_disabled()
    page.locator("main input[type=file]").set_input_files(
        {"name": "example.json", "mimeType": "application/json", "buffer": b'{"v":2}'}
    )
    expect(source).to_have_value('{"v":2}')
    page.get_by_role("button", name="Run tool").click()
    expect(result).to_have_value('{\n  "v": 2\n}')
    page.get_by_role("button", name="Clear", exact=True).click()
    expect(source).to_have_value("")
    expect(result).to_have_value("")
    page.goto(origin + "/")
    page.wait_for_load_state("networkidle")
    home_search = page.get_by_label("Search tools")
    home_search.fill("JSON key sorter")
    home_search.press("Enter")
    page.wait_for_url("**/utilities/json-sort-keys")
    expect(page.locator("main.everyday-page h1")).to_have_text("JSON key sorter")
    ready(page, "/utilities/csv-transpose")
    page.get_by_role("textbox", name="Input", exact=True).fill("a,b\n1,2")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("a,1\nb,2")
    ready(page, "/utilities/find-replace-text")
    page.get_by_role("button", name="Try sample").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("A dog and a dog.")
    ready(page, "/utilities/csv-deduplicate-rows")
    page.locator("main input[type=file]").set_input_files(
        {"name": "records.csv", "mimeType": "text/csv", "buffer": b"name,id\nAlice,001\nAlice,001\nBob,002"}
    )
    expect(page.get_by_role("textbox", name="Input", exact=True)).to_have_value("name,id\nAlice,001\nAlice,001\nBob,002")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("name,id\nAlice,001\nBob,002")
    with page.expect_download() as csv_download:
        page.get_by_role("button", name="Download CSV").click()
    assert csv_download.value.suggested_filename == "pdf-studio-csv-deduplicate-rows.csv"
    assert Path(csv_download.value.path()).read_text() == "name,id\nAlice,001\nBob,002"
    ready(page, "/utilities/file-sha-256")
    page.locator("main input[type=file]").set_input_files(
        {"name": "abc.txt", "mimeType": "text/plain", "buffer": b"abc"}
    )
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value(
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    )
    ready(page, "/utilities/base64-to-file")
    page.get_by_role("button", name="Try sample").click()
    expect(page.get_by_role("button", name="Download file")).to_be_enabled()
    with page.expect_download() as file:
        page.get_by_role("button", name="Download file").click()
    assert Path(file.value.path()).read_bytes() == b"Hello"
    assert file.value.suggested_filename == "pdf-studio-decoded.bin"
    ready(page, "/utilities/csv-running-total")
    page.get_by_label("Numeric column", exact=True).fill("amount")
    page.get_by_role("textbox", name="CSV with headers", exact=True).fill("name,amount\nA,10\nB,-3")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("name,amount,Running total\nA,10,10\nB,-3,7")
    with page.expect_download() as csv_download:
        page.get_by_role("button", name="Download CSV").click()
    assert Path(csv_download.value.path()).read_bytes() == b"name,amount,Running total\r\nA,10,10\r\nB,-3,7"
    ready(page, "/utilities/ipv4-cidr-info")
    page.get_by_role("button", name="Try sample").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value(re.compile("192.168.1.0/24"))
    ready(page, "/utilities/hsl-to-hex")
    page.get_by_label("Hue (degrees)", exact=True).fill("120")
    page.get_by_label("Saturation (%)", exact=True).fill("100")
    page.get_by_label("Lightness (%)", exact=True).fill("50")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("#00ff00")
    ready(page, "/utilities/add-calendar-months")
    page.get_by_label("Start date", exact=True).fill("2028-01-31")
    page.get_by_label("Months to add", exact=True).fill("1")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("2028-02-29")

    ready(page, "/utilities/ipv4-cidr-membership")
    page.get_by_role("textbox", name="Input", exact=True).fill("192.0.2.0/24\n192.0.2.1\n192.0.3.1")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value(re.compile(r'"inSubnet": true[\s\S]*"inSubnet": false'))
    ready(page, "/utilities/literal-text-redactor")
    page.get_by_role("textbox", name="Input", exact=True).fill("secret\nA secret and another secret")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("A [REDACTED] and another [REDACTED]")
    page.get_by_role("button", name="Clear", exact=True).click()
    expect(page.get_by_role("textbox", name="Input", exact=True)).to_have_value("")
    expect(page.get_by_role("textbox", name="Result")).to_have_value("")
    desktop.close()

    mobile = browser.new_context(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
    page = mobile.new_page()
    ready(page, "/utilities/gst-inclusive")
    page.get_by_label("Price before GST", exact=True).fill("1,00,000")
    page.get_by_role("button", name="5%", exact=True).click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("105000")
    expect(page.get_by_role("button", name="Copy result")).to_be_enabled()
    page.get_by_label("Price before GST", exact=True).fill("1,180")
    page.get_by_role("button", name="18%", exact=True).click()
    page.get_by_role("button", name="Remove GST", exact=True).click()
    expect(page.get_by_label("Price including GST", exact=True)).to_have_value("1,180")
    expect(page.get_by_label("GST rate (%)", exact=True)).to_have_value("18")
    expect(page.get_by_role("textbox", name="Result")).to_have_value("1000")
    expect(page.locator(".everyday-mobile-live")).to_contain_text("₹1,000.00")
    assert page.locator(".everyday-mobile-live").bounding_box()["y"] < page.locator(".everyday-fields").bounding_box()["y"]
    assert page.url.endswith("/utilities/gst-inclusive")
    page.get_by_label("Price including GST", exact=True).fill("100,0")
    expect(page.get_by_role("button", name="Copy result")).to_be_disabled()
    ready(page, "/utilities/gst-exclusive")
    expect(page.get_by_role("button", name="Remove GST", exact=True)).to_have_attribute("aria-pressed", "true")
    expect(page.get_by_role("textbox", name="Result")).to_have_value("1000")
    page.get_by_role("button", name="Calculate").click()
    expect(page.get_by_role("button", name="Copy result")).to_be_in_viewport()
    save(page, "PDF-Studio-Utility-Mobile.png")
    assert page.locator(".everyday-output").bounding_box()["y"] > page.locator(".everyday-pane").first.bounding_box()["y"]
    for path in ("/utilities/celsius-to-fahrenheit", "/utilities"):
        ready(page, path)
        assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth"), path
        if "celsius" in path:
            page.get_by_label("Celsius", exact=True).fill("180")
            page.get_by_role("button", name="Convert", exact=True).click()
            expect(page.get_by_role("textbox", name="Result")).to_have_value("356")
    ready(page, "/utilities/greatest-common-divisor")
    page.get_by_label("First integer").fill("24")
    page.get_by_label("Second integer").fill("36")
    page.get_by_role("button", name="Calculate").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("12")
    ready(page, "/utilities/sip-calculator")
    expect(page.locator(".everyday-live-number")).to_be_visible()
    page.get_by_label("Monthly contribution", exact=True).fill("10000")
    page.get_by_label("Annual rate (%)", exact=True).fill("0")
    page.get_by_label("Months", exact=True).fill("12")
    expect(page.locator(".everyday-live-number")).to_contain_text("1,20,000")
    page.get_by_role("button", name="Calculate").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("120000")
    ready(page, "/utilities/income-tax-india-2026-27")
    page.get_by_label("Annual gross salary (₹)", exact=True).fill("1275000")
    page.get_by_label("Other eligible annual deductions (₹)", exact=True).fill("0")
    expect(page.locator(".everyday-live-number")).to_contain_text("₹0")
    page.get_by_label("Annual gross salary (₹)", exact=True).fill("1285000")
    expect(page.locator(".everyday-live-number")).to_contain_text("10,400")
    page.get_by_role("button", name="Calculate").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("10400")
    ready(page, "/utilities/utm-link-builder")
    page.get_by_role("button", name="Try sample").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value(re.compile("utm_source=newsletter"))
    ready(page, "/utilities/robots-meta-generator")
    page.get_by_role("textbox", name="Input", exact=True).fill("index,noindex")
    page.get_by_role("button", name="Run tool").click()
    expect(page.get_by_role("alert")).to_be_visible()
    ready(page, "/utilities/torus-volume")
    page.get_by_label("Major radius", exact=True).fill("5")
    page.get_by_label("Tube radius", exact=True).fill("2")
    page.get_by_role("button", name="Calculate").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("394.784176044")
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    ready(page, "/utilities/ordinal-to-date")
    page.get_by_role("button", name="Try sample").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("2024-03-01")
    ready(page, "/utilities/unicode-escape-decoder")
    page.get_by_role("button", name="Try sample").click()
    expect(page.get_by_role("textbox", name="Result")).to_have_value("A🌍")
    mobile.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    try:
        verify(browser)
    finally:
        browser.close()
print("PASS: index links, desktop search and pagination, sample, validation, import, copy, download and homepage keyboard navigation; mobile GST, temperature and no overflow.")
