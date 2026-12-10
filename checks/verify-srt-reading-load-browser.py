"""Verify real SRT file selection, settings, JSON download, privacy and both guides."""
import json
import os
from pathlib import Path
import sys
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
harness = "--workspace-only" in sys.argv
tool_path = "/utilities/srt-reading-load"
guide_paths = [
    "/utilities/guides/spot-fast-srt-cues-after-a-rough-cut",
    "/utilities/guides/check-styled-srt-and-emoji-without-counting-markup",
]
samples = Path(__file__).resolve().parents[1] / "public/samples/srt-reading-load"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1366):
        page = browser.new_page(viewport={"width": width, "height": 800}, has_touch=width == 360, accept_downloads=True)
        writes = []
        page.on("request", lambda request: writes.append(request.url) if request.method not in ("GET", "HEAD") else None)
        response = page.goto(origin + tool_path)
        assert response.status == 200
        expect(page.get_by_role("heading", name="SRT caption reading-load checker")).to_be_visible()
        expect(page.get_by_role("button", name="Check reading load")).to_be_disabled()
        expect(page.get_by_text("No file content or filename is uploaded.", exact=False)).to_be_visible()
        page.get_by_role("button", name="Try sample").click()
        result = page.get_by_role("textbox", name="Result", exact=True)
        expect(result).to_have_value("1 of 2 cues over 18 text clusters/s. Highest: 20 clusters/s.\nReview cue positions in file order: 1.\nThis is a review aid, not an accessibility pass or a subtitle edit.")
        limit = page.get_by_label("Review limit (text clusters per second)")
        limit.fill("20")
        expect(result).to_have_value("")
        page.get_by_role("button", name="Check reading load").click()
        expect(result).to_have_value("0 of 2 cues over 20 text clusters/s. Highest: 20 clusters/s.\nThis is a review aid, not an accessibility pass or a subtitle edit.")
        pickup = page.locator("input[type=file]")
        pickup.set_input_files(samples / "styled-dialogue.srt")
        limit.fill("14")
        page.get_by_role("button", name="Check reading load").click()
        expect(result).to_have_value("0 of 2 cues over 14 text clusters/s. Highest: 14 clusters/s.\nThis is a review aid, not an accessibility pass or a subtitle edit.")
        with page.expect_download() as download_event:
            page.get_by_role("button", name="Download JSON report").click()
        download = download_event.value
        assert download.suggested_filename == "pdf-studio-srt-reading-load.json"
        raw = download.path().read_text()
        assert all(private not in raw for private in ("styled-dialogue.srt", "👩‍💻", "<i>", "&amp;"))
        data = json.loads(raw)
        assert data["thresholdClustersPerSecond"] == 14
        assert data["cueCount"] == 2
        assert data["cuesAboveLimit"] == 0
        assert [(r["graphemes"],r["durationMs"],r["clustersPerSecond"]) for r in data["cues"]] == [(7, 500, 14), (3, 1000, 3)]
        pickup.set_input_files({"name":"bad.srt","mimeType":"application/x-subrip","buffer":b"1\n00:00:01,000 --> 00:00:00,000\nWrong"})
        page.get_by_role("button", name="Check reading load").click()
        expect(page.get_by_role("alert")).to_have_text("Each cue must end after it starts.")
        expect(result).to_have_value("")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert writes == [], writes
        if not harness:
            nav = page.get_by_role("navigation", name="Worked guides")
            expect(nav.get_by_role("link")).to_have_count(2)
            for idx, path in enumerate(guide_paths):
                nav.locator(f'a[href="{path}"]').click()
                expect(page.locator("link[rel=canonical]")).to_have_attribute("href", "https://pdf-studio.in" + path)
                expected = ("1 of 2 cues over 18" if idx == 0 else "0 of 2 cues over 14")
                assert expected in page.locator(".utility-guide pre").last.inner_text()
                expect(page.locator(f'.utility-guide a[href="{guide_paths[1-idx]}"]')).to_be_visible()
                fixture = page.locator('a[download][href^="/samples/srt-reading-load/"]')
                assert page.request.get(origin + fixture.get_attribute("href")).ok
                page.locator(f'.utility-guide a[href="{tool_path}"]').click()
                expect(nav).to_be_visible()
        page.close()
    browser.close()
print("PASS: actual UI loads SRT, validates input, respects threshold, clears stale output and downloads private checked JSON at desktop and phone." + ("" if harness else " Both guide routes, samples and canonical links checked."))
