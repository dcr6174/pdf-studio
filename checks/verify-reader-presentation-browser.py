"""Use a real local PDF to present slides in Reader and return to reading."""
import io
import os
import sys

from playwright.sync_api import expect, sync_playwright
from reportlab.pdfgen import canvas

origin = sys.argv[1].rstrip("/")
buffer = io.BytesIO()
pdf = canvas.Canvas(buffer, pagesize=(720, 405))
for index, dimensions in enumerate(((720, 405), (405, 720), (720, 405)), 1):
    pdf.setPageSize(dimensions)
    pdf.drawString(30, 300, f"Test slide {index}")
    pdf.showPage()
pdf.save()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, fallback in ((360, False), (1366, False), (360, True)):
        ctx = browser.new_context(
            viewport={"width": width, "height": 810}, has_touch=width < 500,
            is_mobile=width < 500, service_workers="block",
        )
        if fallback:
            ctx.add_init_script("Element.prototype.requestFullscreen = () => Promise.reject(new Error('Unavailable'))")
        writes = []

        def guard(route):
            req = route.request
            safe = req.method in ("GET", "HEAD") and not req.post_data_buffer
            if not safe:
                writes.append(req.url)
            if safe and req.url.startswith(origin + "/"):
                route.continue_()
            else:
                route.abort()

        ctx.route("**/*", guard)
        page = ctx.new_page()
        assert page.goto(origin + "/read").ok
        page.wait_for_selector("html[data-ready]")
        page.get_by_label("Open a local document").first.set_input_files(
            dict(name="test-deck.pdf", mimeType="application/pdf", buffer=buffer.getvalue())
        )
        location = page.locator(".rr-location")
        expect(location).to_have_text("1 of 3", timeout=45000)
        page.get_by_role("button", name="Appearance", exact=True).first.click()
        page.get_by_role("button", name="150%", exact=True).click()
        page.get_by_role("button", name="Close panel", exact=True).click()
        page.get_by_role("button", name="Next page", exact=True).click()
        expect(location).to_have_text("2 of 3")
        page.get_by_role("button", name="More", exact=True).click()
        page.get_by_role("button", name="Present PDF", exact=True).click()
        nav = page.get_by_role("navigation", name="PDF presentation controls")
        expect(nav).to_be_visible()
        expect(nav.get_by_text("Slide 2 of 3")).to_be_visible()
        expect(page.locator(".rr-pages")).to_have_attribute("data-layout", "Page")
        expect(page.locator(".rr-pages")).to_have_attribute("data-fit", "Page fit")
        expect(page.get_by_role("article", name="Page 2")).to_be_visible()
        assert page.evaluate("!!document.fullscreenElement") != fallback
        previous = nav.get_by_role("button", name="Previous slide", exact=True)
        next_ = nav.get_by_role("button", name="Next slide", exact=True)
        if width < 500:
            next_.tap()
        else:
            page.keyboard.press("PageDown")
        expect(nav.get_by_text("Slide 3 of 3")).to_be_visible()
        expect(next_).to_be_disabled()
        page.keyboard.press("Home")
        expect(nav.get_by_text("Slide 1 of 3")).to_be_visible()
        expect(previous).to_be_disabled()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        if fallback:
            page.keyboard.press("Escape")
        else:
            nav.get_by_role("button", name="Exit presentation").click()
        expect(nav).to_have_count(0)
        expect(location).to_have_text("1 of 3")
        expect(page.locator(".rr-pages")).to_have_attribute("data-layout", "Scroll")
        assert page.locator(".rr-stage").evaluate("e=>e.style.getPropertyValue('--zoom')") == "1.5"
        assert not writes, writes
        ctx.close()
        print(f"PASS {width}px fallback={fallback}: slides and restored reading preferences", flush=True)
    browser.close()
