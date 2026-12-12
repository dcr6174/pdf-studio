"""Download the real guide inputs and compare both widths' native output and recovery."""
import csv
import io
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = sys.argv[1].rstrip("/")
CASES = json.loads(Path(__file__).with_name("data-b35-cases.json").read_text())
LABELS = {
    "gpx-track-points-to-csv": ("Export track points", "gpx-track-points.csv", "application/gpx+xml",
        r"DTD", b'<!DOCTYPE gpx SYSTEM "https://privateb35.invalid/dtd"><gpx version="1.1"/>'),
    "csv-complete-daily-rows": ("Complete daily rows", "complete-daily-rows.csv", "text/csv",
        r"valid calendar dates", b"group,date,value\r\nPrivateB35,2024-02-30,001\r\n"),
    "csv-effective-date-lookup": ("Match by date", "effective-date-lookup.csv", "text/csv",
        r"valid calendar dates", b"group,date\r\nPrivateB35,2026-04-31\r\n"),
}
FIELDS = {
    "group": "Group column header", "date": "Date column header",
    "start": "First date (YYYY-MM-DD)", "end": "Final date (YYYY-MM-DD)",
    "targetGroup": "Target group header", "targetDate": "Target date header",
    "refGroup": "Reference group header", "refDate": "Reference effective-date header",
    "refValue": "Reference value header", "maxAge": "Maximum age in days (optional)",
}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        context = browser.new_context(viewport={"width": width, "height": 840},
                                      has_touch=width == 360, is_mobile=width == 360, service_workers="block")
        page = context.new_page()
        page.set_default_timeout(18000)
        egress = []

        def inspect(route):
            req = route.request
            trace = unquote(req.url + str(req.headers) + (req.post_data or "")).lower()
            if any(token in trace for token in ("privateb35", "12.000001", "25.700004")):
                egress.append("Private B35 fixture marker in request")
            if urlsplit(req.url).netloc != urlsplit(BASE).netloc:
                ad = re.fullmatch(r"https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+", req.url)
                if not ad or req.method != "GET" or req.post_data:
                    egress.append("Unexpected external request: " + urlsplit(req.url).netloc)
                return route.abort()
            return route.continue_()

        context.route("**/*", inspect)
        for case in CASES:
            tool_url = "/utilities/" + case["tool"]
            guide_url = "/utilities/guides/" + case["slug"]
            assert page.goto(BASE + guide_url, timeout=90000).status == 200
            sources = []
            for file in [case["asset"]] + ([case["asset2"]] if "asset2" in case else []):
                asset = "/samples/data-b35/" + file
                with page.expect_download() as event:
                    page.locator(f'a[download][href="{asset}"]').click()
                source = Path(event.value.path()).read_bytes()
                assert source == (ROOT / "public" / asset.lstrip("/")).read_bytes()
                sources.append(source)
            page.locator(f'main a[href="{tool_url}"]').first.click()
            page.wait_for_url(BASE + tool_url)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide_url}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            label, output_filename, mime, error, bad_input = LABELS[case["tool"]]
            area = page.get_by_role("textbox", name="Result", exact=True)
            run = page.get_by_role("button", name=label, exact=True)
            download = page.get_by_role("button", name="Download CSV", exact=True)
            pickers = page.locator('main input[type="file"]')
            extent = "." + case["asset"].rsplit(".", 1)[1]
            assert extent in pickers.first.get_attribute("accept")
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(area).not_to_have_value("")
            page.get_by_role("button", name="Clear", exact=True).click()
            expect(area).to_have_value("")
            for field, value in case["options"].items():
                page.get_by_label(FIELDS[field], exact=True).fill(value)
            payloads = [{"buffer": source, "name": f"PrivateB35-{i}{extent}", "mimeType": mime}
                        for i, source in enumerate(sources)]
            btns = ["Choose target CSV", "Choose effective-date reference CSV"] if len(sources) == 2 else [re.compile(r"^(Select file|Choose a different file)")]

            def positive():
                for name, payload in zip(btns, payloads):
                    with page.expect_file_chooser() as event:
                        page.get_by_role("button", name=name).click()
                    event.value.set_files(payload)
                    expect(page.get_by_text(payload["name"], exact=True).first).to_be_visible()
                run.click()
                expect(area).not_to_have_value("")
                with page.expect_download() as result:
                    download.click()
                assert result.value.suggested_filename == "pdf-studio-" + output_filename
                source = Path(result.value.path()).read_text(encoding="utf-8")
                assert list(csv.reader(io.StringIO(source, newline=""))) == case["expected"]
                assert "PrivateB35" not in source

            positive()
            pickers.first.set_input_files({**payloads[0], "buffer": bad_input})
            expect(area).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_contain_text(re.compile(error))
            expect(download).to_be_disabled()
            if case["tool"] == "gpx-track-points-to-csv":
                pickers.first.set_input_files({**payloads[0], "buffer": b'<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1"><trk><trkseg><trkpt lat="90.000000000000000001" lon="10"/></trkseg></trk></gpx>'})
                run.click()
                expect(page.get_by_role("alert")).to_contain_text("outside the GPX range")
                expect(download).to_be_disabled()
                pickers.first.set_input_files({**payloads[0], "buffer": b'<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1"><trk><trkseg><trkpt lat="0" lon="0"></trkseg></trk></gpx>'})
                run.click()
                expect(page.get_by_role("alert")).to_contain_text("well-formed XML")
                expect(download).to_be_disabled()
            positive()
            assert not egress, egress
            print("PASS", width, case["slug"], flush=True)
        context.close()
    browser.close()
