"""Run real samples, guides and local media downloads in the production workspace."""
import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
samples = Path(__file__).resolve().parents[1] / "public/samples/local-media"
cases = (
    ("mp4-track-inspector", "check-a-silent-landscape-video-before-delivery", "landscape.mp4", "Inspect MP4", (), "1 s movie"),
    ("mp4-track-inspector", "verify-a-portrait-export-kept-an-audio-track", "portrait-audio.mp4", "Inspect MP4", (), "2 s movie"),
    ("srt-drift-correction", "correct-a-caption-track-after-a-uniform-speed-up", "speed-up.srt", "Correct timing", (1000, 9000, 1000, 8000), "Retimed 3 of 3 cues"),
    ("srt-drift-correction", "retime-a-translated-track-after-a-lead-in-edit", "lead-in.srt", "Correct timing", (3000, 7000, 4000, 9000), "Retimed 3 of 3 cues"),
    ("srt-caption-free-intervals", "find-blank-caption-windows-for-title-cards", "title-card.srt", "Find gaps", (12000, 2000), "3 gap(s)"),
    ("srt-caption-free-intervals", "measure-a-caption-free-ending-hold", "end-hold.srt", "Find gaps", (7500, 1000), "1 gap(s)"),
)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (1366, 360):
        context = browser.new_context(viewport={"width": width, "height": 850}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
        context.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"), lambda route: route.abort())
        page = context.new_page()
        leaks = []
        def inspect(req):
            if "private-media-182" in req.url + " " + (req.post_data or "") or (req.method not in ("GET", "HEAD", "OPTIONS") and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request", inspect)
        for number, (slug, guide, name, run, settings, result) in enumerate(cases):
            guide_route = "/utilities/guides/" + guide
            tool_route = "/utilities/" + slug
            assert page.goto(origin + guide_route).status == 200
            with page.expect_download() as event:
                page.locator(f'a[download][href="/samples/local-media/{name}"]').click()
            data = event.value.path().read_bytes()
            assert data == (samples / name).read_bytes()
            page.locator('main a[href="' + tool_route + '"]').first.click()
            page.wait_for_url(origin + tool_route)
            page.wait_for_load_state("networkidle")
            expect(page.locator('main a[href="' + guide_route + '"]')).to_be_visible()
            picker = page.locator("input[type=file]")
            ext = name.rsplit(".", 1)[-1]
            mime = "video/mp4" if ext == "mp4" else "application/x-subrip"
            picker.set_input_files({"name": "private-media-182." + ext, "mimeType": mime, "buffer": data})
            for control, value in zip(page.get_by_role("spinbutton").all(), settings):
                control.fill(str(value))
            action = page.get_by_role("button", name=run, exact=True)
            action.click()
            output = page.locator("#file-utility-output")
            expect(output).to_have_value(re.compile(re.escape(result)))
            label = "Download SRT" if number in (2, 3) else "Download JSON report"
            with page.expect_download() as event:
                page.get_by_role("button", name=label, exact=True).click()
            actual = event.value.path().read_bytes().decode("utf-8")
            if number < 2:
                report = json.loads(actual)
                assert report["movieSeconds"] == number + 1
                video = report["tracks"][0]
                assert (video["width"], video["height"]) == ((160, 90) if number == 0 else (90, 160))
                assert len(report["tracks"]) == number + 1
            elif number == 2:
                assert "00:00:04,500 --> 00:00:05,813" in actual and "00:00:08,000 --> 00:00:09,313" in actual
            elif number == 3:
                assert "00:00:04,000 --> 00:00:05,250 X1:10 X2:90 Y1:70 Y2:90" in actual and "ప్రారంభం" in actual
            else:
                report = json.loads(actual)
                assert report["captionFreeMs"] == (8000 if number == 4 else 3000)
                assert [(gap["startMs"], gap["endMs"]) for gap in report["gaps"]] == ([(0, 3000), (6000, 8000), (9000, 12000)] if number == 4 else [(5000, 7500)])
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            picker.set_input_files({"name": "invalid." + ext, "mimeType": mime, "buffer": b"not a supported document"})
            expect(output).to_have_value("")
            expect(page.get_by_role("button", name="Download report", exact=True)).to_be_disabled()
            action.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks, leaks
        context.close()
        print(f"PASS {width}px: six guides, exact local results, downloads, clear/recovery and no private file egress.")
    browser.close()
