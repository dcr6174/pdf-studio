"""Run against a served build: python checks/verify-scientific-ui-browser.py [origin]."""
import os
import sys
from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8787").rstrip("/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    try:
        for width, height in [(1440, 900), (1366, 768), (1280, 720), (375, 812)]:
            page = browser.new_page(viewport={"width": width, "height": height})
            page.goto(origin + "/utilities/premium-scientific-calculator")
            page.wait_for_load_state("networkidle")
            expect(page.get_by_role("heading", name="Premium Scientific Calculator")).to_be_visible()
            expect(page.locator(".sci-head")).not_to_contain_text("All utilities")
            expect(page.locator(".sci-head")).not_to_contain_text("PDF STUDIO / CALCULATORS")
            expect(page.locator(".sci-head")).not_to_contain_text("Local · free")
            assert page.locator(".sci-head").bounding_box()["height"] <= (60 if width >= 1280 else 85)
            assert page.locator(".sci-toolbar").bounding_box()["y"] - (page.locator(".sci-head").bounding_box()["y"] + page.locator(".sci-head").bounding_box()["height"]) <= 12
            if width >= 1280:
                # Initial viewport at 100% zoom: every keypad button must fit.
                assert page.evaluate("""() => {
                    const keys = [...document.querySelectorAll('.sci-keypad button, .sci-memory button')];
                    return keys.length === 64 && keys.every(key => {
                        const r = key.getBoundingClientRect();
                        return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
                    });
                }"""), (width, height, page.locator(".sci-keypad-pair").bounding_box())
            entry = page.get_by_label("Expression", exact=True)
            output = page.locator(".sci-result output")
            entry.fill("sin(30)")
            expect(output).to_have_text("0.5")
            entry.press("Enter")
            expect(page.locator(".sci-history-list")).to_contain_text("0.5")
            page.get_by_role("button", name="M+", exact=True).click()
            entry.fill("mem*2")
            expect(output).to_have_text("1")
            page.get_by_role("button", name="RAD", exact=True).click()
            entry.fill("sin(pi/2)")
            expect(output).to_have_text("1")
            entry.fill("1/0")
            entry.press("Enter")
            expect(page.get_by_role("alert")).to_contain_text("divide by zero")
            page.get_by_role("button", name="AC", exact=True).click()
            for k in ["2", "^", "3", "="]:
                page.get_by_role("button", name=k, exact=True).click()
            expect(output).to_have_text("8")
            page.get_by_role("button", name="Graph", exact=True).click()
            page.get_by_label("Function of x", exact=True).fill("x^2")
            page.get_by_label("x minimum", exact=True).fill("-5")
            page.get_by_label("x maximum", exact=True).fill("5")
            expect(page.get_by_role("img", name="Sampled graph of x^2")).to_be_visible()
            assert page.locator(".sci-curve").get_attribute("d").startswith("M")
            page.get_by_role("button", name="∫ Calculus", exact=True).click()
            page.get_by_role("button", name="Calculate derivative").click()
            assert abs(float(page.locator(".sci-calculus-result output").inner_text()) - 12) < 1e-7
            page.get_by_role("button", name="Definite integral", exact=True).click()
            page.get_by_role("button", name="Calculate integral").click()
            assert abs(float(page.locator(".sci-calculus-result output").inner_text()) - 4) < 1e-10
            assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
            page.close()
    finally:
        browser.close()
print("PASS: responsive keypad, arithmetic, DEG/RAD, history, memory, error recovery and graph.")
