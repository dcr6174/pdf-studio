"""Exercise actual SRT files and both guide paths on an HTTP build."""
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
slug = "/utilities/subtitle-offset"
guides = [
    ("delay-early-srt-captions", 750, "2 cues 750 ms later"),
    ("advance-late-srt-without-losing-first-cue", -400, "2 cues 400 ms earlier"),
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (1366, 360):
        context = browser.new_context(
            viewport={"width": width, "height": 860}, is_mobile=width == 360,
            has_touch=width == 360, accept_downloads=True,
        )
        page = context.new_page()
        writes = []
        page.on("request", lambda req: writes.append(req.url) if req.method not in ("GET", "HEAD", "OPTIONS") and not req.url.endswith("/api/analytics") else None)
        for guide, minimum, summary in guides:
            guide_path = "/utilities/guides/" + guide
            assert page.goto(origin + guide_path, wait_until="networkidle").status == 200
            sample, expected = page.locator("main article pre").all_text_contents()
            page.get_by_role("link", name="Open Shift SRT subtitle timing").click()
            page.wait_for_load_state("networkidle")
            assert page.url.endswith(slug)
            expect(page.locator(f'a[href="{guide_path}"]')).to_be_visible()
            page.locator('input[type="file"]').set_input_files(
                {"name":"guide.srt", "mimeType":"application/x-subrip", "buffer":sample.encode()}
            )
            page.get_by_label("Offset in milliseconds").fill(str(minimum))
            page.get_by_role("button", name="Shift subtitles", exact=True).click()
            expect(page.get_by_role("textbox", name="Result")).to_have_value(re.compile("^"+re.escape(summary)))
            with page.expect_download() as saved:
                page.get_by_role("button", name="Download file", exact=True).click()
            assert saved.value.suggested_filename == "pdf-studio-shifted-subtitles.srt"
            assert Path(saved.value.path()).read_bytes() == expected.encode()
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
        page.get_by_label("Offset in milliseconds").fill("-401")
        page.get_by_role("button", name="Shift subtitles", exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("before 00:00:00,000")
        expect(page.get_by_role("button", name="Download report")).to_be_disabled()
        page.locator('input[type="file"]').set_input_files(
            {"name":"bad.vtt", "mimeType":"text/vtt", "buffer":b"WEBVTT\n\n00:00.100 --> 00:02.000\nText\n"}
        )
        page.get_by_role("button", name="Shift subtitles", exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("Choose a UTF-8 .srt file")
        expect(page.get_by_role("button", name="Download report")).to_be_disabled()
        assert not writes, writes
        print(f"PASS {width}: SRT signed offset, start-boundary guard, two guide samples, real downloads, invalid format, no input writes.")
        context.close()
    browser.close()
