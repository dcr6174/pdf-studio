"""Run six authentic guide inputs at desktop and touch widths on a production Worker."""
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = sys.argv[1].rstrip("/")
GUIDES = json.loads((ROOT / "lib/data-b36-guides.ts").read_text().split("=", 1)[1].rstrip().rstrip(";"))
CONFIG = {
    "csv-schedule-to-icalendar": ("Build calendar file", "Download iCalendar", "schedule.ics", "text/csv",
        "not valid", b"title,start,end\r\nPrivateB36,2026-02-29,2026-03-01\r\n"),
    "gpx-segment-distance-elevation": ("Summarize track segments", "Download JSON", "gpx-distance-elevation.json",
        "application/gpx+xml", "well-formed GPX", b'<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1"><trk><trkseg><trkpt lat="0" lon="1"></trkseg></trk></gpx>'),
    "vcard-sharing-copy": ("Build sharing copy", "Download vCard", "contact-sharing-copy.vcf", "text/vcard",
        "complete vCard", b"BEGIN:VCARD\r\nVERSION:4.0\r\nFN:PrivateB36\r\n"),
}
GPX_ATTEMPTS = [
    ("without external definitions", b'<!DOCTYPE gpx SYSTEM "https://privateb36.invalid/x"><gpx/>'),
    ("outside its supported range", b'<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1"><trk><trkseg><trkpt lat="90.00000000000001" lon="1"/></trkseg></trk></gpx>'),
]

def verify(name, out):
    text = out.decode("utf-8")
    if name.endswith(".gpx"):
        result = json.loads(text)
        assert set(result) == {"totals", "segments"}
        assert all(x not in text.lower() for x in ["latitude", "longitude", "waypoint", "hidden", "179.999", "40.001"])
        if name == "training-loop.gpx":
            assert result["totals"] == dict(points=3, horizontal_m=222.4, ascent_m=15, descent_m=5, elevation_edges=2, missing_elevation_edges=0)
            assert len(result["segments"]) == 1
        else:
            assert result["totals"] == dict(points=4, horizontal_m=333.6, ascent_m=2, descent_m=0, elevation_edges=1, missing_elevation_edges=1)
            one, two = result["segments"]
            assert [one["horizontal_m"], two["horizontal_m"]] == [222.4, 111.2]
            assert one["ascent_m"] is None
        return
    assert not re.search(rb"(?<!\r)\n", out)
    assert all(len(line) <= 75 for line in out.split(b"\r\n"))
    lines = re.sub(r"\r\n[ \t]", "", text).split("\r\n")
    if name == "utc-workshop.csv":
        assert lines.count("BEGIN:VEVENT") == 2
        for line in ("DTSTART:20260615T090000Z", "DTEND:20260615T093000Z", "DTSTART:20260615T100000Z",
                     "DTEND:20260615T110000Z", "SUMMARY:Volunteer briefing\\, room A", "LOCATION:Hall\\; floor 2",
                     "SUMMARY:" + "తెలుగు పఠనం " * 8):
            assert line in lines, (line, lines)
        assert len(set(l for l in lines if l.startswith("UID:"))) == 2
        assert not any(l.startswith(("ATTENDEE", "METHOD", "RRULE")) for l in lines)
    elif name == "room-closure.csv":
        assert lines.count("BEGIN:VEVENT") == 1
        assert "DTSTART;VALUE=DATE:20280228" in lines and "DTEND;VALUE=DATE:20280301" in lines
    elif name == "private-roster.vcf":
        assert lines == ["BEGIN:VCARD", "VERSION:4.0", "FN:River Park\\, volunteer", "END:VCARD", ""]
    elif name == "contact-handoff.vcf":
        assert lines == ["BEGIN:VCARD", "VERSION:4.0", "FN:మీనా", "EMAIL:team@example.test",
                         "TEL;VALUE=text:+1-555-0101", "END:VCARD", "BEGIN:VCARD", "VERSION:4.0", "FN:Jordan Example",
                         "EMAIL:alternate@example.test", "TEL;VALUE=text:555 0102", "END:VCARD", ""]
    else:
        raise AssertionError(name)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 840}, has_touch=width == 360,
                                  is_mobile=width == 360, service_workers="block")
        page = ctx.new_page()
        page.set_default_timeout(20000)
        leaked = []

        def inspect(route):
            req = route.request
            trace = unquote(req.url + str(req.headers) + (req.post_data or "")).lower()
            if any(x in trace for x in ("privateb36", "179.999", "team@example.test", "room a", "no-fetch")):
                leaked.append("fixture data reached a network request")
            if urlsplit(req.url).netloc != urlsplit(BASE).netloc:
                allowed = re.fullmatch(r"https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+", req.url)
                if not allowed or req.method != "GET" or req.post_data:
                    leaked.append("unexpected external request: " + urlsplit(req.url).netloc)
                return route.abort()
            return route.continue_()

        ctx.route("**/*", inspect)
        for g in GUIDES:
            tool, slug = g["tool"], g["slug"]
            link = "/utilities/" + tool
            guide = "/utilities/guides/" + slug
            asset = g["sampleAsset"]
            filename = asset.rsplit("/", 1)[1]
            assert page.goto(BASE + guide, timeout=90000).status == 200
            with page.expect_download() as d:
                page.locator(f'a[download][href="{asset}"]').click()
            sample = Path(d.value.path()).read_bytes()
            assert sample == (ROOT / "public" / asset.lstrip("/")).read_bytes()
            page.locator(f'main a[href="{link}"]').first.click()
            page.wait_for_url(BASE + link)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            run_title, download_title, out_name, mime, error, bad = CONFIG[tool]
            run = page.get_by_role("button", name=run_title, exact=True)
            download = page.get_by_role("button", name=download_title, exact=True)
            picker = page.locator('main input[type="file"]').first
            area = page.get_by_role("textbox", name="Result", exact=True)
            extension = "." + filename.rsplit(".", 1)[1]
            assert extension in picker.get_attribute("accept")
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(area).not_to_have_value("")
            page.get_by_role("button", name="Clear", exact=True).click()
            expect(area).to_have_value("")
            if filename == "contact-handoff.vcf":
                page.get_by_label("Fields to keep", exact=True).select_option("Names, email and phone")
            fixture = {"name": "PrivateB36" + extension, "mimeType": mime, "buffer": sample}

            def positive():
                with page.expect_file_chooser() as event:
                    page.get_by_role("button", name=re.compile(r"^(Select file|Choose a different file)")).click()
                event.value.set_files(fixture)
                expect(page.get_by_text(fixture["name"], exact=True).first).to_be_visible()
                run.click()
                expect(area).not_to_have_value("")
                with page.expect_download() as result:
                    download.click()
                assert result.value.suggested_filename == "pdf-studio-" + out_name
                verify(filename, Path(result.value.path()).read_bytes())

            positive()
            for msg, rejected in [(error, bad)] + (GPX_ATTEMPTS if tool.startswith("gpx-") else []):
                picker.set_input_files({**fixture, "buffer": rejected})
                expect(area).to_have_value("")
                run.click()
                expect(page.get_by_role("alert")).to_contain_text(msg)
                expect(download).to_be_disabled()
            positive()
            assert not leaked, leaked
            print("PASS", width, slug, flush=True)
        ctx.close()
    browser.close()
