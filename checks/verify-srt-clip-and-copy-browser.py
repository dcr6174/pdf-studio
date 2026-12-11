"""Exercise both new SRT routes, their four guides and private downloads."""
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
sample_dir = Path(__file__).resolve().parents[1] / "public/samples/srt-edit"
spec = [
    ("srt-clip-excerpt", "cut-an-interview-excerpt-with-boundary-captions", "interview-source.srt", None, (2000, 5000)),
    ("srt-clip-excerpt", "keep-a-quiet-lead-in-for-an-extracted-lesson", "course-source.srt", None, (10000, 14000)),
    ("srt-replace-cue-text", "correct-reviewer-labels-without-retiming-a-video", "product-source.srt", "product-script.txt", None),
    ("srt-replace-cue-text", "fit-an-edited-telugu-script-to-existing-cues", "classroom-source.srt", "classroom-script.txt", None),
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (1366, 360):
        context = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
        page = context.new_page()
        requests = []
        def inspect(request):
            details = request.url + " " + (request.post_data or "")
            assert all(secret not in details for secret in ("private-input-353", "Motion%20tray", "Ocean%20tray"))
            if request.method not in ("GET", "HEAD", "OPTIONS") and not request.url.endswith("/api/analytics"):
                requests.append(request.url)
        page.on("request", inspect)
        for tool, guide, first, second, options in spec:
            route = "/utilities/" + tool
            guide_url = "/utilities/guides/" + guide
            assert page.goto(origin + guide_url).status == 200
            expect(page.locator(".utility-guide a[download]")).to_have_count(2 if second else 1)
            for asset in [first] + ([second] if second else []):
                with page.expect_download() as event:
                    page.locator('a[download][href="/samples/srt-edit/'+asset+'"]').click()
                assert event.value.path().read_bytes() == (sample_dir / asset).read_bytes()
            expected = page.locator(".utility-guide pre").last.inner_text()
            heading, output = expected.split("\n\n", 1)
            page.locator('main a[href="'+route+'"]').first.click()
            page.wait_for_url(origin + route)
            page.wait_for_load_state("networkidle")
            expect(page.locator('main a[href="'+guide_url+'"]')).to_be_visible()
            result = page.locator("#file-utility-output")
            if options:
                page.locator("input[type=file]").set_input_files(sample_dir / first)
                for box, value in zip(page.get_by_role("spinbutton").all(), options):
                    box.fill(str(value))
                action = page.get_by_role("button", name="Extract clip", exact=True)
            else:
                action = page.get_by_role("button", name="Replace cue text", exact=True)
                page.get_by_label("Edited script file").set_input_files(sample_dir / second)
                expect(action).to_be_disabled()
                page.get_by_label("Original SRT file").set_input_files({"name": "private-input-353.srt", "mimeType": "application/x-subrip", "buffer": (sample_dir / first).read_bytes()})
                expect(action).to_be_enabled()
            action.click()
            expect(result).to_have_value(re.compile(re.escape(heading)))
            with page.expect_download() as event:
                page.get_by_role("button", name="Download SRT", exact=True).click()
            assert event.value.path().read_bytes().decode("utf-8") == output + "\n"
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if not options:
                page.get_by_label("Edited script file").set_input_files({"name": "bad.txt", "mimeType": "text/plain", "buffer": b"Cue 99\nError."})
                expect(result).to_have_value("")
                action.click()
                expect(page.get_by_role("alert")).to_contain_text("every original cue number")
            else:
                for box, value in zip(page.get_by_role("spinbutton").all(), [300000, 310000]):
                    box.fill(str(value))
                expect(result).to_have_value("")
                action.click()
                expect(page.get_by_role("alert")).to_contain_text("No captions overlap")
        assert not requests, requests
        print(f"PASS {width}px: two SRT tools, four paired guides, true downloads, invalid/stale cases and no document egress.")
        context.close()
    browser.close()
