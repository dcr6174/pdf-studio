"""Open simple and unsupported PPTX decks in Universal Converter; inspect exported PDF."""
import os
import sys
from pathlib import Path

import fitz
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
proxy = os.environ.get("HTTPS_PROXY") if origin.startswith("https://") else None
sample_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parents[1] / "public/samples"
sample = (sample_dir / "simple-illustrated-slides-v1.pptx").read_bytes()
chart = (sample_dir / "slides-with-chart-v1.pptx").read_bytes()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                args=["--no-sandbox", "--disable-dev-shm-usage"],
                                proxy={"server": proxy} if proxy else None)
    for width in (360, 1366):
        ctx = browser.new_context(
            viewport={"width": width, "height": 850}, has_touch=width < 500,
            is_mobile=width < 500, accept_downloads=True,
            ignore_https_errors=bool(proxy), service_workers="block",
        )
        writes = []

        def guard(route):
            req = route.request
            safe = req.method in ("GET", "HEAD") and not req.post_data_buffer
            if not safe and not req.url.startswith(origin + "/cdn-cgi/challenge-platform/"):
                writes.append(req.url)
            if safe and req.url.startswith(origin + "/"):
                route.continue_()
            else:
                route.abort()

        ctx.route("**/*", guard)
        page = ctx.new_page()
        assert page.goto(origin + "/convert").ok
        page.wait_for_selector("html[data-ready]")
        page.locator(".uc-format").first.click()
        page.locator("input[type=search]").fill("powerpoint")
        expect(page.locator('.uc-choice[data-format="pptx"]')).to_be_visible()
        page.get_by_role("button", name="Close formats", exact=True).click()
        expect(page.locator("dialog.uc-picker")).to_have_count(0)
        page.locator('.uc input[type="file"]').set_input_files([
            dict(name="Illustrated deck.bin", mimeType="application/octet-stream", buffer=sample),
            dict(name="Deck with chart.pptx", mimeType="application/octet-stream", buffer=chart),
        ])
        good = page.locator(".uc-row").filter(has_text="Illustrated deck.bin")
        bad = page.locator(".uc-row").filter(has_text="Deck with chart.pptx")
        expect(good.get_by_text("PPTX ·", exact=False)).to_be_visible()
        expect(good.get_by_role("button", name="Output for Illustrated deck.bin")).to_have_text("PDF")
        expect(good.get_by_text("Simple blank-layout decks only", exact=False)).to_be_visible()
        expect(good.get_by_text("Settings", exact=True)).to_have_count(0)
        page.get_by_role("button", name="Convert 2 files", exact=True).click()
        expect(bad.get_by_role("alert")).to_contain_text("Charts, diagrams", timeout=45000)
        expect(bad.locator(".uc-download")).to_have_count(0)
        expect(bad.get_by_role("link", name="Try text-only PowerPoint to PDF")).to_have_attribute(
            "href", "/utilities/pptx-text-to-pdf")
        expect(good.locator(".uc-download")).to_be_enabled()
        with page.expect_download() as result:
            good.locator(".uc-download").click()
        assert result.value.suggested_filename.startswith("Illustrated deck") and result.value.suggested_filename.endswith(".pdf")
        with fitz.open(result.value.path()) as pdf:
            assert pdf.page_count == 2
            assert pdf[0].rect.width == 864 and pdf[0].rect.height == 486
            assert "Field Notes" in pdf[0].get_text() and "Workshop Card" in pdf[1].get_text()
            assert pdf[0].get_pixmap().pixel(100, 175) == (255, 0, 0)
            assert pdf[1].get_pixmap().pixel(108, 180) == (0, 255, 0)
            assert pdf[0].get_images() and pdf[1].get_images()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert not writes, writes
        ctx.close()
        print(f"PASS {width}px: local PPTX detection, vector text and pictures, and chart rejection.", flush=True)
    browser.close()
