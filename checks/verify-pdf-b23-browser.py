"""PDF visual declaration audit guides against the integrated local Worker, with real downloads."""
import json
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
guides = json.loads(Path("lib/pdf-b23-guides.ts").read_text().split("=", 1)[1].rsplit(" as const;", 1)[0])
cases = {case["slug"]: case for case in json.loads(Path("checks/pdf-b23-cases.json").read_text())}

with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 850}, has_touch=width < 400,
                                  is_mobile=width < 400, accept_downloads=True)
        seen = []
        def trace(route):
            req = route.request
            seen.append((req.url, req.method, req.post_data_buffer))
            if req.url.startswith(origin+"/"):
                route.continue_()
            else:
                route.abort()
        ctx.route(re.compile(r"^https?://"), trace)
        page = ctx.new_page()
        for guide in guides:
            guide_url = f"/utilities/guides/{guide['slug']}"
            tool_url = f"/utilities/{guide['tool']}"
            checker = cases[guide["slug"]]
            assert page.goto(origin+guide_url, timeout=45000).status == 200
            expect(page.get_by_role("heading", name=guide["title"], exact=True)).to_be_visible()
            with page.expect_download() as file_dl:
                page.locator(f"main a[download][href=\"{guide['sampleAsset']}\"]").click()
            payload = Path(file_dl.value.path()).read_bytes()
            assert payload == Path("public" + guide["sampleAsset"]).read_bytes(), guide
            page.locator(f'main a[href="{tool_url}"]').first.click()
            page.wait_for_url(origin + tool_url)
            expect(page.locator(f'main a[href="{guide_url}"]').first).to_be_visible()
            out = page.locator("#file-utility-output")
            run = page.get_by_role("button", name=checker["label"], exact=True)
            sample = page.get_by_role("button", name=re.compile(r"Try (a )?sample", re.I))
            expect(run).to_be_disabled()
            sample.click()
            expect(out).not_to_have_value("", timeout=16000)
            picker = page.locator('input[type="file"]')
            picker.set_input_files({"name": "PRIVATE_B23_VISITOR_NAME.pdf", "mimeType": "application/pdf", "buffer": payload})
            expect(out).to_have_value("")
            run.click()
            expect(out).to_have_value(re.compile(re.escape(checker["heading"])), timeout=16000)
            with page.expect_download() as report_dl:
                page.get_by_role("button", name="Download JSON report", exact=True).click()
            assert report_dl.value.suggested_filename.endswith(".json")
            rendered = Path(report_dl.value.path()).read_text()
            assert "PRIVATE_B23" not in rendered
            report = json.loads(rendered)
            assert report.pop("scope")
            assert report == checker["expected"], report
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (tool_url, width)
            picker.set_input_files({"name": "PRIVATE_B23_MALFORMED.pdf", "mimeType": "application/pdf",
                                    "buffer": b"PRIVATE_B23_MALFORMED_ARCHIVE"})
            expect(out).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            sample.click()
            expect(out).not_to_have_value("", timeout=16000)
            assert not any("PRIVATE_B23" in str(request) for request in seen)
            print(f"PASS {width} {guide['slug']}", flush=True)
        ctx.close()
    browser.close()
