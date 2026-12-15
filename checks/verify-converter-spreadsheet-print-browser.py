"""Print separately transferred Excel files and verify hidden-sheet defaults."""
import io
import json
import os
import re
import sys

import fitz
from openpyxl import Workbook
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
proxy = os.environ.get("HTTPS_PROXY") if origin.startswith("https://") else None


def fixture(filename, name, code):
    book = Workbook()
    sheet = book.active
    sheet.title = name
    sheet.append(["Product", "Count", "Code"])
    sheet.append(["Mango", 12, code])
    hidden = book.create_sheet("Internal notes")
    hidden.append([name + " withheld notes"])
    hidden.sheet_state = "veryHidden"
    out = io.BytesIO()
    book.save(out)
    return dict(name=filename, buffer=out.getvalue(), mimeType="application/octet-stream")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                args=["--no-sandbox", "--disable-dev-shm-usage"],
                                proxy={"server": proxy} if proxy else None)
    for width in (360, 1366):
        ctx = browser.new_context(
            viewport={"width": width, "height": 900}, is_mobile=width == 360,
            has_touch=width == 360, accept_downloads=True, service_workers="block",
            ignore_https_errors=bool(proxy),
        )
        writes = []

        def guard(route):
            request = route.request
            safe = request.method in ("GET", "HEAD") and not request.post_data_buffer
            if request.url == origin + "/api/analytics/collect" and request.method == "POST":
                # This existing page emits only generic usage events. Inspect and block
                # them too: a filename, sheet name, value or file body must fail this test.
                try:
                    event = json.loads(request.post_data or "")
                    uuid = r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}"
                    assert set(event) == {"visitorId", "visible", "toolId", "events"}
                    assert re.fullmatch(uuid, event["visitorId"]) and type(event["visible"]) is bool
                    assert event["toolId"] in (None, "sheet") and len(event["events"]) <= 20
                    for item in event["events"]:
                        assert set(item) == {"id", "kind", "toolId"} and re.fullmatch(uuid, item["id"])
                        assert item["kind"] in {"visit", "tool_open", "process_start", "process_success", "process_error", "download"}
                        assert item["toolId"] in (None, "sheet")
                except (AssertionError, TypeError, KeyError, ValueError):
                    writes.append("unexpected spreadsheet analytics payload")
            elif not safe and not request.url.startswith(origin + "/cdn-cgi/challenge-platform/"):
                writes.append(request.url)
            if safe and request.url.startswith(origin + "/"):
                route.continue_()
            else:
                route.abort()

        ctx.route("**/*", guard)
        page = ctx.new_page()
        assert page.goto(origin + "/convert").ok
        page.wait_for_selector("html[data-ready]")
        files = [("North inventory.xlsx", "North desk", "0017"), ("South inventory.bin", "South desk", "0028")]
        page.locator('main input[type="file"]').set_input_files([fixture(*file) for file in files])
        children = []
        for filename, _, _ in files:
            with ctx.expect_page() as popup:
                page.get_by_role("button", name=f"Open {filename} for spreadsheet printing", exact=True).click()
            children.append(popup.value)
        expect(page.get_by_text("2 files", exact=True)).to_be_visible()
        assert page.url == origin + "/convert"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        for child, (_, name, code) in reversed(list(zip(children, files))):
            child.wait_for_url(origin + "/tools/spreadsheet-to-pdf", timeout=25000)
            check = child.get_by_role("checkbox", name="Internal notes (hidden)", exact=True).filter(visible=True)
            if width == 360:
                trigger = child.get_by_role("button", name="Settings", exact=True)
                expect(trigger).to_be_visible(timeout=25000)
                dialog = child.get_by_role("dialog", name="Tool settings")
                if not dialog.is_visible():
                    trigger.click()
            expect(check).to_be_visible(timeout=25000)
            expect(check).not_to_be_checked()
            expect(child.get_by_role("checkbox", name=name, exact=True).filter(visible=True)).to_be_checked()
            include_hidden = code == "0028"
            if include_hidden:
                check.check()
                paper = child.get_by_role("combobox", name="Paper size", exact=True).filter(visible=True)
                orientation = child.get_by_role("combobox", name="Orientation", exact=True).filter(visible=True)
                expect(paper).to_have_value("a4")
                expect(orientation).to_have_value("landscape")
                paper.select_option("letter")
                orientation.select_option("portrait")
            assert child.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            if width == 360:
                close = dialog.get_by_role("button", name=re.compile(r"^(?:Close|Done)$"))
                if close.count():
                    close.first.click()
            run = child.get_by_role("button", name=re.compile(r"Convert spreadsheet to PDF|Save spreadsheet as PDF", re.I)).filter(visible=True)
            run.first.click()
            action = child.get_by_role("button", name="Download PDF", exact=True).filter(visible=True)
            expect(action.first).to_be_visible(timeout=25000)
            with child.expect_download() as result:
                action.first.click()
            with fitz.open(result.value.path()) as pdf:
                assert pdf.page_count == (2 if include_hidden else 1)
                expected = (612, 792) if include_hidden else (841.89, 595.28)
                for sheet in pdf:
                    assert abs(sheet.rect.width - expected[0]) < .1
                    assert abs(sheet.rect.height - expected[1]) < .1
                text = pdf[0].get_text()
                assert name in text and code in text and "Mango" in text
                assert "withheld notes" not in text
                if include_hidden:
                    assert name + " withheld notes" in pdf[1].get_text()
        assert not writes, writes
        ctx.close()
        print(f"PASS {width}px: two local workbook transfers, selectable PDF text, paper and orientation, hidden-sheet opt-in.", flush=True)
    browser.close()
