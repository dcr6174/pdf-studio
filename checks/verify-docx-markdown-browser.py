"""Test the real Word to Markdown entry point and both worked guides."""
import os
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

base = sys.argv[1].rstrip("/")
slug = "/utilities/docx-to-markdown"
guides = (
    ("move-a-word-stock-table-into-a-markdown-wiki", "Download shift handover DOCX", "word-shift-handover-v1.docx"),
    ("publish-a-word-workshop-checklist-with-searchable-headings", "Download workshop checklist DOCX", "word-workshop-checklist-v1.docx"),
)
samples = Path(__file__).resolve().parents[1] / "public" / "samples"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 840}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
        page = ctx.new_page()
        violations = []
        def guard(route):
            req = route.request
            if req.url.startswith(base + "/"):
                if req.method not in ("GET", "HEAD", "OPTIONS") or "sample-private-word" in req.url:
                    violations.append(req.url)
                route.continue_()
            elif req.url.startswith(("blob:", "data:")):
                route.continue_()
            else:
                if "sample-private-word" in req.url or "Sealed" in req.url:
                    violations.append(req.url)
                route.abort()
        ctx.route("**/*", guard)
        for guide, asset_label, fixture in guides:
            guide_url = base + "/utilities/guides/" + guide
            assert page.goto(guide_url).status == 200
            expect(page.locator("link[rel=canonical]")).to_have_attribute("href", guide_url.replace(base, "https://pdf-studio.in", 1))
            expected = page.locator("article pre").last.text_content()
            with page.expect_download() as dl:
                page.get_by_role("link", name=asset_label, exact=True).click()
            assert dl.value.path().read_bytes() == (samples / fixture).read_bytes()
            page.get_by_role("link", name="Open Word to Markdown", exact=True).click()
            page.wait_for_url(base + slug)
            page.wait_for_load_state("networkidle")
            expect(page.locator("main .utility-related-panel a[href='/utilities/guides/" + guide + "']").first).to_be_visible()
            picker = page.locator("input[type=file]")
            expect(picker).to_have_attribute("accept", ".docx")
            picked = {"name": "sample-private-word.docx", "mimeType": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "buffer": (samples / fixture).read_bytes()}
            picker.set_input_files(picked)
            page.get_by_role("button", name="Convert to Markdown", exact=True).click()
            expect(page.get_by_role("textbox",name="Result")).to_have_value(expected)
            with page.expect_download() as done:
                page.get_by_role("button", name="Download Markdown", exact=True).click()
            assert done.value.suggested_filename == "pdf-studio-word.md"
            assert done.value.path().read_bytes() == expected.encode("utf-8")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        picker.set_input_files({"name": "sample-private-word.docx", "mimeType": "application/octet-stream", "buffer": b"not a zip"})
        page.get_by_role("button", name="Convert to Markdown", exact=True).click()
        expect(page.get_by_role("alert")).to_contain_text("standard, unencrypted DOCX")
        expect(page.get_by_role("textbox",name="Result")).to_have_value("")
        assert not violations, violations
        ctx.close()
        print(f"PASS {width}px: two guide fixtures, downloaded Markdown bytes, invalid recovery, fit, no document upload.")
    browser.close()
