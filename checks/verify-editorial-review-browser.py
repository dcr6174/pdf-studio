"""Verify actual local text imports and downloads against a built PDF Studio Worker."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
setup = 'import {editorialReviewGuides as g} from "./lib/editorial-review-guides.ts";console.log(JSON.stringify(g))'
guides = json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--input-type=module", "-e", setup]))
selectors = {
    "straighten-smart-quotes": ("Text with curly quotes", "Straighten quotes", "text", "txt"),
    "repeated-phrase-finder": ("Text to check for repeated phrases", "Find repeated phrases", "JSON", "json"),
    "markdown-reference-link-audit": ("Markdown with explicit references", "Check reference links", "JSON", "json"),
}
with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 810}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"), lambda route: route.abort())
        page = ctx.new_page()
        requests = []
        page.on("request", lambda req: requests.append((req.method, req.url, req.post_data or "")))
        for g in guides:
            tool = g["tool"]
            url = "/utilities/" + tool
            guide = "/utilities/guides/" + g["slug"]
            assert page.goto(origin + guide).status == 200
            page.locator(f'main a[href="{url}"]').first.click()
            page.wait_for_url(origin + url)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            name, action, extension_label, extension = selectors[tool]
            source = page.get_by_role("textbox", name=name, exact=True)
            output = page.get_by_role("textbox", name="Result", exact=True)
            run = page.get_by_role("button", name=action, exact=True)
            dl = page.get_by_role("button", name="Download " + extension_label, exact=True)
            page.locator('main input[type="file"]').set_input_files({
                "name": "batch08-editorial-private-text.txt", "mimeType": "text/plain", "buffer": g["input"].encode(),
            })
            expect(source).to_have_value(g["input"])
            run.click()
            expect(output).to_have_value(g["expected"])
            with page.expect_download() as download:
                dl.click()
            assert download.value.suggested_filename == "pdf-studio-" + tool + "." + extension
            assert Path(download.value.path()).read_bytes() == g["expected"].encode()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if g["slug"] == "remove-word-processor-quotes-from-a-script-note":
                page.locator('main input[type="file"]').set_input_files({
                    "name": "batch08-editorial-private-text-bad.txt", "mimeType": "text/plain", "buffer": b"\xff\xfe",
                })
                expect(page.get_by_role("alert")).to_contain_text("UTF-8")
                expect(source).to_have_value("")
                expect(output).to_have_value("")
                expect(dl).to_be_disabled()
            source.fill("")
            expect(output).to_have_value("")
            expect(dl).to_be_disabled()
            if extension == "json":
                source.fill("x" * 1601)
                run.click()
                expect(page.get_by_role("alert")).to_contain_text("1,600")
                expect(dl).to_be_disabled()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(dl).to_be_enabled()
        assert not [r for r in requests if r[0] not in ("GET", "HEAD", "OPTIONS") or
                    "batch08-editorial-private-text" in r[1] or "batch08-editorial-private-text" in r[2]], requests
        ctx.close()
        print(f"PASS: {width}px six editorial guides, exact local download bytes, bounds, clear and built-in recovery.")
    browser.close()
