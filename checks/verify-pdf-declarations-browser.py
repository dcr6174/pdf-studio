"""Verify the actual PDF utility entry points on a desktop and touch viewport."""
import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
samples = Path(__file__).resolve().parents[1] / "public/samples/pdf-declarations"
spec = [
    ("pdf-viewer-page-label-map", "Map viewer labels", "pdf-studio-viewer-page-labels.json", [
        ("locate-main-pages-after-roman-front-matter", "proposal-front-matter.pdf", 'Position 3 → "Main-1"', "pageCount", 5),
        ("resolve-a-duplicate-appendix-label-by-position", "appendix-label-collision.pdf", '"Appendix-AA" at positions 2, 4', "duplicateLabels", [{"label":"Appendix-Z","positions":[1,3]},{"label":"Appendix-AA","positions":[2,4]}]),
    ]),
    ("pdf-layer-defaults-inspector", "Inspect layer defaults", "pdf-studio-layer-defaults.json", [
        ("find-a-draft-comment-layer-set-off-by-default", "draft-layer-switches.pdf", '"Draft comments" · OFF (explicit)', "layerCount", 3),
        ("spot-an-automatic-print-layer-rule-before-proofing", "production-layer-configs.pdf", "1 automatic rules · 1 alternate configurations", "automaticRules", 1),
    ]),
    ("pdf-output-intent-audit", "Audit output intents", "pdf-studio-output-intents.json", [
        ("distinguish-a-named-print-condition-from-an-embedded-profile", "named-print-condition.pdf", '"Proof target" · GTS_PDFX · None declared', "intents", [{"index":1,"subtype":"GTS_PDFX","conditionIdentifier":"Proof target","profile":"None declared","encodedBytes":None,"declaredChannels":None}]),
        ("record-embedded-profile-declarations-before-preflight", "embedded-profile-marker.pdf", "Embedded stream present (24 encoded bytes) · 4 declared channels", "intents", [{"index":1,"subtype":"GTS_PDFX","conditionIdentifier":"Fixture CMYK","profile":"Embedded stream present","encodedBytes":24,"declaredChannels":4}]),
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
            if "sample-private-" in req.url or "not-a-colour-profile" in (req.post_data or ""):
                violations.append(req.url)
            if req.method not in ("GET", "HEAD", "OPTIONS") :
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
            for guide, fixture, expected, key, value in guides:
                assert page.goto(origin + "/utilities/guides/" + guide).ok
                expect(page.locator("main a[download]").first).to_have_attribute("href", "/samples/pdf-declarations/" + fixture)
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
                assert "not-a-colour-profile" not in raw and "sample-private" not in raw
                data = json.loads(raw)
                assert data[key] == value
            page.locator("input[type=file]").set_input_files({"name":"sample-private-bad.pdf","mimeType":"application/pdf","buffer":b"invalid"})
            page.get_by_role("button", name=button, exact=True).click()
            expect(page.get_by_role("alert")).to_contain_text("valid PDF header")
            expect(report).to_have_value("")
        assert not violations, violations
        print(f"PASS {width}px: three PDF declaration tools, six guide assets, exact JSON downloads, retry, privacy, responsive fit.")
        c.close()
    b.close()
