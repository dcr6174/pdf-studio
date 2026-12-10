"""Run against the real Vite app, with local Chromium from CHROMIUM_PATH."""
import os
import re
import shutil
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("BASE_URL", "http://127.0.0.1:4330")
entry = "/utilities/csv-chart"
fixture = 'Location,Week,Net\r\n"Hyderabad, South",1,12.5\r\n"విజయవాడ",2,-4.75\r\n"Chennai ""Central""",3,8'

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or shutil.which("chromium"),
        args=["--no-sandbox"],
    )
    for width, height in ((1366, 900), (360, 760)):
        page = browser.new_page(viewport={"width": width, "height": height})
        writes = []
        page.on("request", lambda request: writes.append(request.url)
                if request.method not in {"GET", "HEAD", "OPTIONS"} else None)
        page.goto(base + entry, wait_until="domcontentloaded", timeout=120000)
        expect(page.get_by_role("heading", name="CSV Charts")).to_be_visible()
        source = page.get_by_label("Or paste CSV")
        expect(source).to_be_enabled(timeout=60000)
        source.fill('A,B\n"unclosed,2')
        page.get_by_role("button", name="Read CSV").click(timeout=60000)
        expect(page.get_by_role("alert")).to_contain_text("not closed")
        if width > 500:
            page.get_by_label("Choose a CSV file").set_input_files(
                {"name": "fixture.csv", "mimeType": "text/csv", "buffer": fixture.encode()},
            )
        else:
            source.fill(fixture)
            page.get_by_role("button", name="Read CSV").click()
        page.get_by_role("combobox", name="Values", exact=True).select_option("2")
        expect(page.locator(".csv-chart-paper svg")).to_be_visible()
        page.get_by_role("button", name="Show exact values").click()
        expect(page.get_by_role("row", name="విజయవాడ -4.75")).to_be_visible()
        page.get_by_role("combobox", name="Highlight a value", exact=True).select_option("1")
        assert page.locator('.csv-chart-paper rect[fill="#111827"]').count() == 1
        mode = page.get_by_role("combobox", name="Chart type", exact=True)
        mode.select_option("line")
        assert page.locator(".csv-chart-paper polyline").count() == 1
        mode.select_option("scatter")
        page.get_by_role("combobox", name="X value", exact=True).select_option("1")
        assert page.locator(".csv-chart-paper circle").count() == 3
        mode.select_option("histogram")
        expect(page.get_by_role("table").get_by_text("Count", exact=True)).to_be_visible()
        mode.select_option("pie")
        expect(page.get_by_role("alert")).to_contain_text("nonnegative")
        page.get_by_role("combobox", name="Values", exact=True).select_option("1")
        assert page.locator(".csv-chart-paper path").count() == 3
        mode.select_option("bar")
        page.get_by_role("combobox", name="Labels", exact=True).select_option("0")
        page.get_by_role("combobox", name="Values", exact=True).select_option("2")
        expect(page.get_by_role("button", name="Print chart")).to_be_visible()
        page.emulate_media(media="print")
        expect(page.locator(".csv-chart-paper svg")).to_be_visible()
        expect(source).not_to_be_visible()
        page.emulate_media(media="screen")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download SVG").click()
        assert pending.value.suggested_filename == "pdf-studio-csv-chart.svg"
        with open(pending.value.path(), "r", encoding="utf-8") as downloaded:
            svg = downloaded.read()
            assert svg.startswith('<svg xmlns="http://www.w3.org/2000/svg"')
            assert "విజయవాడ" in svg and "#b13f4e" in svg
        assert not writes, writes
        page.get_by_role("link", name="Compare monthly cash flow with a CSV bar chart").click()
        expect(page).to_have_url(re.compile(r"/guides/chart-monthly-cash-flow-from-csv$"), timeout=60000)
        expect(page.get_by_role("link", name="Open CSV Charts")).to_be_visible()
        page.get_by_role("link", name="Find typical delivery times with a CSV histogram").click()
        expect(page.get_by_text("The final interval includes 8.", exact=False)).to_be_visible()
        page.close()
    browser.close()
print("PASS: wide + narrow responsive route, bad-data recovery, local file/paste, five modes, signed SVG, print CSS, guides and no network writes.")
