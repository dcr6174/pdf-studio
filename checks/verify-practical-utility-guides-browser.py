"""Exercise two representative PR #367 routes through public controls and guides."""
import os
import sys
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1280):
        page = browser.new_page(viewport={"width": width, "height": 800}, has_touch=width == 360)
        for slug, guide, output in [
            ("gear-ratio", "gear-ratio-build-gear-reduction", "3"),
            ("grapheme-counter", "count-visible-letters-in-an-accented-name", "4"),
        ]:
            tool = "/utilities/" + slug
            assert page.goto(origin + tool, wait_until="networkidle").status == 200
            if slug == "gear-ratio":
                page.get_by_label("Driving gear teeth").fill("24")
                page.get_by_label("Driven gear teeth").fill("72")
                page.get_by_role("button", name="Calculate", exact=True).click()
            else:
                page.locator("#everyday-input").fill("Jose\u0301")
                page.get_by_role("button", name="Run tool", exact=True).click()
            expect(page.get_by_role("textbox", name="Result", exact=True)).to_have_value(output)
            nav = page.get_by_role("navigation", name="Worked guides")
            expect(nav.get_by_role("link")).to_have_count(2)
            path = "/utilities/guides/" + guide
            nav.locator(f'a[href="{path}"]').click()
            expect(page.locator(".utility-guide pre").last).to_have_text(output)
            expect(page.locator("link[rel=canonical]")).to_have_attribute("href", "https://pdf-studio.in" + path)
            expect(page.locator(f'.utility-guide a[href="{tool}"]')).to_be_visible()
            page.locator('.utility-guide a[href^="/utilities/guides/"]').click()
            expect(page.locator(f'.utility-guide a[href="{tool}"]')).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
    browser.close()
print("PASS: actual gear and Unicode workflows, both linked guides and narrow/wide layout.")
