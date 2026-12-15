"""Run against the local PDF Studio site: python checks/verify-file-handoff-browser.py [origin].
Requires Playwright for Python and Chromium (install with playwright, or set CHROMIUM_PATH).
"""
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

ORIGIN = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
FIXTURES = Path(__file__).resolve().parents[1] / "public/test-fixtures"
# Hold both tool inputs until both homepage transfers have been staged. This
# makes the old single IndexedDB key fail regardless of which tab is faster.
GATE = """
window.handoffInputReady = false;
window.handoffFiles = [];
const queryAll = Document.prototype.querySelectorAll;
Document.prototype.querySelectorAll = function (selector) {
  if (selector === 'input[type=file]' && !window.handoffInputReady) return [];
  return queryAll.call(this, selector);
};
document.addEventListener('change', (event) => {
  if (location.pathname.startsWith('/tools/') && event.target instanceof HTMLInputElement
      && event.target.type === 'file') {
    window.handoffFiles.push(...Array.from(event.target.files, file => [file.name, file.size]));
    document.documentElement.dataset.testHandoffCount = String(window.handoffFiles.length);
  }
}, true);
"""


def verify(browser):
    context = browser.new_context()
    context.add_init_script(GATE)
    a, b = context.new_page(), context.new_page()
    for page, filename in [(a, "compress.pdf"), (b, "add-blank-pages.pdf")]:
        with page.expect_response("**/api/analytics/access"):
            page.goto(ORIGIN)
        page.get_by_role("button", name="Close welcome").click()
        with page.expect_file_chooser() as picker:
            page.get_by_role("button", name="Choose a file", exact=True).click()
        picker.value.set_files(FIXTURES / filename)
        page.locator(".hx-actions a").filter(has_text="Compress PDF").click()
        page.wait_for_url("**/tools/compress-pdf")

    # Let the first tab consume first; the old shared slot gives it the second PDF.
    for page, filename in [(a, "compress.pdf"), (b, "add-blank-pages.pdf")]:
        page.evaluate("window.handoffInputReady = true")
        expect(page.locator("html")).to_have_attribute("data-test-handoff-count", "1")
        actual = page.evaluate("window.handoffFiles")
        assert actual == [[filename, (FIXTURES / filename).stat().st_size]], actual
        page.get_by_text(filename, exact=True).first.wait_for(state="visible")

    for page in (a, b):
        page.on("dialog", lambda dialog: dialog.accept())
        page.reload()
        page.evaluate("window.handoffInputReady = true")
        assert page.evaluate("sessionStorage.getItem('pdf-studio.handoff')") is None
        assert page.evaluate("window.handoffFiles") == []
    context.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"),
        args=["--no-sandbox"],
    )
    try:
        verify(browser)
    finally:
        browser.close()
print("Two tabs opened only their own PDFs; consumed transfers did not replay.")
