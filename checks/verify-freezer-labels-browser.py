"""Use both worked guides in a real browser and reopen their downloaded PDFs."""
from collections import Counter
from hashlib import sha256
import os
from pathlib import Path
import sys
from urllib.parse import unquote, urlparse
import fitz
from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1].rstrip("/")
HOST = urlparse(BASE).netloc
TOOL = "/utilities/freezer-label-maker"
GUIDES = [
    "label-soup-and-rice-from-one-cooking-session",
    "print-thirteen-freezer-labels-across-two-letter-sheets",
]
OUT = Path(os.environ["FREEZER_QA_ARTIFACTS"]) if os.environ.get("FREEZER_QA_ARTIFACTS") else None
if OUT:
    OUT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20000)

def pdf_check(raw, case, width):
    assert raw.startswith(b"%PDF-")
    with fitz.open(stream=raw, filetype="pdf") as doc:
        assert doc.metadata["title"] == "Freezer labels"
        assert doc.page_count == case + 1
        expected = (595.276, 841.890) if case == 0 else (612, 792)
        digests = []
        for idx, pg in enumerate(doc):
            assert abs(pg.rect.width - expected[0]) < .03 and abs(pg.rect.height - expected[1]) < .03
            entries = pg.get_image_info(hashes=True)
            assert len(entries) == ([6] if case == 0 else [12, 1])[idx]
            for n, img in enumerate(entries):
                x0, y0, x1, y1 = img["bbox"]
                assert abs((x1 - x0) * 25.4 / 72 - 88) < .03
                assert abs((y1 - y0) * 25.4 / 72 - 34) < .03
                assert 22 < x0 < x1 < pg.rect.width - 22 and 39 < y0 < y1 < pg.rect.height - 39
                if n == 0:
                    assert pg.get_pixmap(clip=fitz.Rect(x0 + 8, y0 + 7, x1 - 8, y0 + 45)).samples.count(255) < int((x1-x0-16)*38*3*.99)
                digests.append(bytes(img["digest"]))
            assert len(pg.get_drawings()) == len(entries)
        assert sorted(Counter(digests).values()) == ([2, 4] if case == 0 else [13])
        if OUT:
            (OUT / f"labels-{width}-{case}.pdf").write_bytes(raw)
            doc[0].get_pixmap(matrix=fitz.Matrix(1.1,1.1)).save(OUT / f"labels-{width}-{case}.png")
        return sha256(raw).hexdigest()[:12]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
    for width,theme in ((320,"dark"),(390,"light"),(1366,"light")):
        ctx=browser.new_context(viewport={"width":width,"height":950},color_scheme=theme,has_touch=width<600,reduced_motion="reduce",service_workers="block",accept_downloads=True)
        writes=[]; errors=[]; leaks=[]
        def guard(route):
            req=route.request
            if req.method not in ("GET","HEAD") or req.post_data_buffer:
                writes.append(req.url)
            if any(v in unquote(req.url).lower() for v in ("tomato soup","lemon rice","black bean chili")):
                leaks.append(req.url)
            if urlparse(req.url).netloc==HOST and req.method in ("GET","HEAD"):
                route.continue_()
            else:
                route.abort()
        ctx.route("**/*",guard)
        page=ctx.new_page()
        page.on("pageerror",lambda e: errors.append(str(e)))
        for case, slug in enumerate(GUIDES):
            guide="/utilities/guides/"+slug
            assert page.goto(BASE+guide, wait_until="commit").status==200
            expect(page.locator('link[rel="canonical"]')).to_have_attribute("href","https://pdf-studio.in"+guide)
            page.locator('main a[href="'+TOOL+'"]').first.click()
            page.wait_for_url(BASE+TOOL)
            expect(page.get_by_role("heading",level=1)).to_have_text("Freezer Label Maker")
            for g in GUIDES:
                expect(page.locator('main a[href="/utilities/guides/'+g+'"]').first).to_be_visible()
            btn=page.get_by_role("button",name="Download label PDF",exact=True)
            expect(btn).to_be_disabled()
            sample=page.get_by_role("button",name="Try sample",exact=True)
            if case==0:
                if width>=1000:
                    sample.focus()
                    sample.press("Enter")
                else:
                    sample.tap()
                expect(page.get_by_label("Food name").first).to_be_focused()
                expect(page.locator(".fz-count")).to_have_text("6 labels · 1 sheet")
                expect(page.locator(".fz-tag")).to_have_count(6)
                expect(page.locator(".fz-tag").filter(has_text="Use first 20 Nov 2026")).to_have_count(2)
            else:
                page.get_by_label("Food name").fill("Black bean chili")
                page.get_by_label("Packed on").fill("2026-12-01")
                page.get_by_label("Copies").fill("25")
                expect(page.get_by_text("Enter 1 to 24 copies.")).to_be_visible()
                expect(btn).to_be_disabled()
                page.get_by_label("Copies").fill("13")
                page.locator(".fz-optional summary").click()
                page.get_by_label("Note",exact=True).fill("Mild")
                page.get_by_label("Paper size").select_option("letter")
                expect(page.locator(".fz-count")).to_have_text("13 labels · 2 sheets")
                page.get_by_role("button",name="Next",exact=True).click()
                expect(page.locator(".fz-tag")).to_have_count(1)
                expect(page.locator(".fz-tag").first).to_contain_text("Mild")
                expect(page.get_by_role("button",name="Next",exact=True)).to_be_disabled()
            assert page.locator("html").evaluate("el => el.scrollWidth <= window.innerWidth + 1")
            assert btn.bounding_box()["height"]>=44
            if OUT:
                page.locator(".fz-workspace").screenshot(path=OUT/f"ui-{width}-{case}.png",animations="disabled")
            with page.expect_download() as event:
                btn.click()
            item=event.value
            assert item.suggested_filename=="pdf-studio-freezer-labels.pdf"
            proof=pdf_check(Path(item.path()).read_bytes(),case,width)
            if case==1:
                page.get_by_role("button",name="Clear",exact=True).click()
                expect(btn).to_be_disabled()
                page.get_by_role("button",name="Undo",exact=True).click()
                expect(page.locator(".fz-count")).to_have_text("13 labels · 2 sheets")
                page.reload(wait_until="commit")
                expect(page.get_by_label("Food name")).to_have_value("")
            print(f"{width}px {theme} guide {case+1} opened its PDF, exact sheet geometry and copies: {proof}",flush=True)
        assert not writes and not leaks and not errors,(writes,leaks,errors)
        ctx.close()
    browser.close()
