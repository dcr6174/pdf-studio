"""Run the production routes or an isolated harness using the real file workspace."""
import json
import os
import re
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
harness = "--workspace-only" in sys.argv
samples = Path(__file__).resolve().parents[1] / "public/samples/srt-track"
spec = {
    "srt-track-coverage": (
        "Compare SRT track coverage",
        "find-where-a-translated-srt-track-starts-late",
        "check-subtitle-coverage-after-resegmenting-cues",
    ),
    "srt-merge-repeated": (
        "Merge repeated SRT captions",
        "stop-identical-touching-captions-from-restarting",
        "fill-a-short-caption-flicker-without-merging-a-long-pause",
    ),
}

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1366):
        for slug, (title, *guides) in spec.items():
            context = browser.new_context(viewport={"width": width, "height": 800}, has_touch=width == 360, accept_downloads=True)
            page = context.new_page()
            leaks = []
            page.on("request", lambda request: leaks.append(request.url) if request.method not in ("GET", "HEAD") or "srt-secret" in request.url else None)
            path = "/utilities/" + slug
            assert page.goto(origin + ("/b04-harness.html?slug=" + slug if harness else path)).status == 200
            expect(page.get_by_role("heading", name=title)).to_be_visible()
            page.get_by_role("button", name="Try sample").click()
            result = page.get_by_role("textbox", name="Result")
            pickup = page.locator("input[type=file]")
            if slug == "srt-track-coverage":
                expect(result).to_have_value(re.compile("Both tracks: 3000 ms"))
                pickup.set_input_files([{"name": "original.srt", "mimeType": "application/x-subrip", "buffer": (samples / "original.srt").read_bytes()}, {"name": "srt-secret.srt", "mimeType": "application/x-subrip", "buffer": (samples / "translated.srt").read_bytes()}])
                page.get_by_role("button", name="Compare tracks").click()
                expect(result).to_have_value(re.compile("First only: 00:00:04,000 to 00:00:05,000"))
                page.get_by_role("button", name="Swap first and second tracks").click()
                expect(result).to_have_value("")
                page.get_by_role("button", name="Compare tracks").click()
                expect(result).to_have_value(re.compile("First only: 00:00:06,000 to 00:00:07,000"))
                with page.expect_download() as event:
                    page.get_by_role("button", name="Download JSON report").click()
                download = event.value
                assert download.suggested_filename == "pdf-studio-srt-track-coverage.json"
                data = download.path().read_text()
                assert not any(private in data for private in ("An original line.", "పంక్తి", "srt-secret"))
                assert json.loads(data)["secondOnly"] == [{"start": 4000, "end": 5000}]
                pickup.set_input_files([{"name": "original.srt", "mimeType": "application/x-subrip", "buffer": (samples / "original.srt").read_bytes()}, {"name": "wrong.srt", "mimeType": "application/x-subrip", "buffer": b"wrong"}])
                page.get_by_role("button", name="Compare tracks").click()
                expect(page.get_by_role("alert")).to_contain_text("Second track must be a valid")
            else:
                expect(result).to_have_value(re.compile("Kept 2 of 3 cues"))
                pickup.set_input_files(samples / "gapped-repeats.srt")
                limit = page.get_by_role("spinbutton")
                limit.fill("100")
                page.get_by_role("button", name="Merge repeats").click()
                expect(result).to_have_value(re.compile("filled 90 ms"))
                with page.expect_download() as event:
                    page.get_by_role("button", name="Download SRT").click()
                download = event.value
                assert download.suggested_filename == "pdf-studio-merged-captions.srt"
                assert download.path().read_text().split("\n\n") == [
                    "1\n00:00:00,000 --> 00:00:01,600\nWait here.", "2\n00:00:01,900 --> 00:00:02,500\nWait here.\n"
                ]
                limit.fill("0")
                expect(result).to_have_value("")
                page.get_by_role("button", name="Merge repeats").click()
                expect(result).to_have_value(re.compile("Kept 3 of 3 cues"))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not leaks, leaks
            if not harness:
                for i, guide in enumerate(guides):
                    link = "/utilities/guides/" + guide
                    page.get_by_role("navigation", name="Worked guides").locator('a[href="' + link + '"]').click()
                    expect(page.locator("link[rel=canonical]")).to_have_attribute("href", "https://pdf-studio.in" + link)
                    fixture_links=page.locator('.utility-guide a[download]').all()
                    assert len(fixture_links) == (2 if slug == "srt-track-coverage" else 1)
                    for fixture in fixture_links:
                        assert page.request.get(origin + fixture.get_attribute("href")).ok
                    expect(page.locator('.utility-guide a[href="/utilities/guides/' + guides[1-i] + '"]')).to_be_visible()
                    page.locator('.utility-guide a[href="' + path + '"]').click()
            context.close()
    browser.close()
print("PASS: both caption tools, real file selection, swap, sample, reset, failures, download integrity and privacy; at 360 and 1366px.")
