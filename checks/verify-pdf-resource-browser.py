"""Verify the actual PDF utility entry points on a desktop and touch viewport."""
import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
samples = Path(__file__).resolve().parents[1] / "public/samples/pdf-resource-audit"
spec = [
    ("pdf-font-resource-inspector", "Inspect font resources", "pdf-studio-font-resources.json", [
        ("locate-where-a-shared-font-is-listed", "shared-standard-faces.pdf", "2 unique font resources across 2 pages."),
        ("confirm-an-embedded-subset-stream-is-present", "embedded-fixture-face.pdf", "AAAAAA+FixtureA · TrueType · Embedded stream present"),
    ]),
    ("pdf-encoded-size-analyzer", "Analyze encoded bytes", "pdf-studio-encoded-pdf-sizes.json", [
        ("count-one-image-reused-on-two-pages-once", "shared-image-payload.pdf", "865 total file bytes · 36 encoded payload bytes"),
        ("find-an-attachment-driving-delivery-size", "delivery-attachment-payload.pdf", "Attachments: 1,280 bytes in 1 stream."),
    ]),
]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in [1366, 360]:
        c = b.new_context(viewport={"width":width,"height":840}, has_touch=width==360, is_mobile=width==360, accept_downloads=True)
        page = c.new_page()
        violations = []
        def guard(route):
            req = route.request
            if "sample-private-" in req.url or "proof-checklist" in (req.post_data or ""):
                violations.append(req.url)
            if req.method not in ("GET", "HEAD", "OPTIONS") and not req.url.endswith("/api/analytics"):
                violations.append(req.url)
            if req.url.startswith((origin + "/", "blob:", "data:")):
                route.continue_()
            else:
                route.abort()
        c.route("**/*", guard)
        for slug, button, filename, guides in spec:
            path = "/utilities/" + slug
            assert page.goto(origin + path).ok
            page.wait_for_load_state("networkidle")
            report = page.get_by_role("textbox", name="Result")
            page.get_by_role("button", name="Try sample").click()
            expect(report).to_have_value(re.compile(re.escape(guides[0][2])))
            for guide, fixture, expected in guides:
                assert page.goto(origin + "/utilities/guides/" + guide).ok
                expect(page.locator("main a[download]").first).to_have_attribute("href", "/samples/pdf-resource-audit/" + fixture)
                page.locator('main a[href="' + path + '"]').first.click()
                page.wait_for_url(origin + path)
                page.wait_for_load_state("networkidle")
                page.locator("input[type=file]").set_input_files({"name":"sample-private-example.pdf","mimeType":"application/pdf","buffer":(samples / fixture).read_bytes()})
                page.get_by_role("button", name=button, exact=True).click()
                expect(report).to_have_value(re.compile(re.escape(expected)))
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                with page.expect_download() as event:
                    page.get_by_role("button", name="Download JSON report").click()
                d = event.value
                assert d.suggested_filename == filename
                raw = d.path().read_text()
                assert "proof-checklist" not in raw and "sample-private" not in raw
                data = json.loads(raw)
                if slug.endswith("analyzer"):
                    assert data["fileBytes"] == len((samples / fixture).read_bytes())
                    assert data["otherFileBytes"] + data["encodedStreamBytes"] == data["fileBytes"]
                else:
                    assert data["uniqueFontResources"] == 2
            page.locator("input[type=file]").set_input_files({"name":"sample-private-bad.pdf","mimeType":"application/pdf","buffer":b"invalid"})
            page.get_by_role("button", name=button, exact=True).click()
            expect(page.get_by_role("alert")).to_contain_text("valid PDF header")
            expect(report).to_have_value("")
        assert not violations, violations
        print(f"PASS {width}px: both PDF tools, four guide assets, exact JSON downloads, retry, privacy, responsive fit.")
        c.close()
    b.close()
