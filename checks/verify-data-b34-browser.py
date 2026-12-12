"""Verify six guide files, native output bytes, negative recovery and privacy at two widths."""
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
CASES = json.loads(Path(__file__).with_name("data-b34-cases.json").read_text())
LABELS = {
    "ics-events-to-csv": ("Export events", "CSV", "calendar-events.csv", "text/calendar",
                          r"complete iCalendar|unfolded line", b"PrivateB34 malformed"),
    "vcard-contacts-to-json": ("Export contacts", "JSON", "vcard-contacts.json", "text/vcard",
                               r"supported|complete", b"PrivateB34 malformed"),
    "opml-subscriptions-to-csv": ("Export subscriptions", "CSV", "opml-subscriptions.csv", "text/xml",
                                  r"DTD", b'<!DOCTYPE opml SYSTEM "https://privateb34.invalid/resource"><opml version="2.0"><body/></opml>'),
}

def result_check(case, payload):
    shown = payload.decode()
    if case["tool"] == "vcard-contacts-to-json":
        assert json.loads(shown) == case["expected"]
    elif case["tool"] == "ics-events-to-csv":
        assert shown == "Kind,Start,End exclusive,Duration seconds,Summary\r\n" + case["expected"] + "\r\n"
        assert "PrivateB34Alarm" not in shown
    else:
        rows = list(csv.reader(io.StringIO(shown, newline="")))
        assert rows[0] == ["Folder path (JSON)", "Feed label", "Feed URL"]
        assert rows[1:] == ([case["expected"]] if isinstance(case["expected"][0], str) else case["expected"])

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
            if any(x in trace for x in ("privateb34", "wei@example.invalid", "example.invalid/news")):
                egress.append("Private fixture marker in request")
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
            asset = "/samples/data-b34/" + case["asset"]
            assert page.goto(BASE + guide_url, timeout=90000).status == 200
            with page.expect_download() as event:
                page.locator(f'a[download][href="{asset}"]').click()
            source = Path(event.value.path()).read_bytes()
            assert source == (ROOT / "public" / asset.lstrip("/")).read_bytes()
            page.locator(f'main a[href="{tool_url}"]').first.click()
            page.wait_for_url(BASE + tool_url)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide_url}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            label, kind, output_filename, mime, error, bad_input = LABELS[case["tool"]]
            area = page.get_by_role("textbox", name="Result", exact=True)
            run = page.get_by_role("button", name=label, exact=True)
            download = page.get_by_role("button", name="Download " + kind, exact=True)
            picker = page.locator('input[type="file"]').first
            ext = "." + case["asset"].rsplit(".", 1)[1]
            assert ext in picker.get_attribute("accept")
            payload = {"buffer": source, "name": "PrivateB34" + ext, "mimeType": mime}
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(area).not_to_have_value("")
            page.get_by_role("button", name="Clear", exact=True).click()
            expect(area).to_have_value("")

            def positive():
                with page.expect_file_chooser() as choice:
                    page.get_by_role("button", name=re.compile(r"^(Select file|Choose a different file)")).click()
                choice.value.set_files(payload)
                expect(page.get_by_text(payload["name"], exact=True).first).to_be_visible()
                run.click()
                expect(area).not_to_have_value("")
                with page.expect_download() as result:
                    download.click()
                assert result.value.suggested_filename == "pdf-studio-" + output_filename
                result_check(case, Path(result.value.path()).read_bytes())

            positive()
            picker.set_input_files({**payload, "buffer": bad_input})
            expect(area).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_contain_text(re.compile(error))
            expect(download).to_be_disabled()
            if case["tool"] == "opml-subscriptions-to-csv":
                picker.set_input_files({**payload, "buffer": b'<opml version="2.0"><body><outline type="include" text="PrivateB34" url="https://privateb34.invalid/include"/></body></opml>'})
                run.click()
                expect(page.get_by_role("alert")).to_contain_text("Remote inclusions")
                expect(download).to_be_disabled()
            positive()
            assert not egress, egress
            print("PASS", width, case["slug"], flush=True)
        context.close()
    browser.close()
