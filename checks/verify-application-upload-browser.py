"""Exercise the real local Worker and CSV exports, on a built site."""
import base64
import csv
from io import StringIO
import os
from pathlib import Path
import re
import sys
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

# Three local inspections can run consecutively with a nine-second limit each.
expect.set_options(timeout=32000)

base = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://127.0.0.1:4173"
artifacts = Path(os.environ.get("APP_CHECK_SCREENSHOTS", "/tmp/application-upload-test"))
artifacts.mkdir(parents=True, exist_ok=True)
tool = "/utilities/application-upload-check"
guide = "/utilities/guides/"
guides = [
    ("check-a-photo-and-signature-with-different-upload-dimensions", "Try separate image limits",
     "Stored width is 270; expected 250 px.", ["passes entered rules", "needs attention", "not selected"]),
    ("check-a-supporting-pdf-page-limit-without-uploading", "Try a PDF page limit",
     "PDF has 2 pages; limit is 1.", ["passes entered rules", "passes entered rules", "needs attention"]),
]
png_fixture = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/Zd83IgAAAABJRU5ErkJggg=="
)

def check_context(browser, width, color):
    context = browser.new_context(viewport={"width": width, "height": 850},
                                  color_scheme=color, is_mobile=width < 600, has_touch=width < 600,
                                  accept_downloads=True, service_workers='block')
    rejects = []
    origin = urlparse(base).netloc

    def filter_request(route):
        request = route.request
        if urlparse(request.url).netloc != origin or request.method not in ("GET", "HEAD"):
            rejects.append((request.method, request.url, request.post_data))
            route.abort()
        else:
            route.continue_()

    context.route("**/*", filter_request)
    page = context.new_page()
    page.set_default_timeout(35000)
    for slug, sample, proof, statuses in guides:
        assert page.goto(base + guide + slug, wait_until="domcontentloaded", timeout=60000).status == 200
        assert page.locator('link[rel="canonical"]').get_attribute("href") == "https://pdf-studio.in" + guide + slug
        expect(page.locator('a[href="'+tool+'"]').first).to_be_visible()
        page.locator('a[href="'+tool+'"]').first.click()
        page.wait_for_url(base + tool)
        assert page.locator('link[rel="canonical"]').get_attribute("href") == "https://pdf-studio.in" + tool
        expect(page.get_by_role("heading", level=1)).to_have_text("Application Upload Check")
        expect(page.locator(".appcheck-result")).to_have_count(0)
        expect(page.get_by_role("button", name=sample)).to_be_enabled()
        page.get_by_role("button", name=sample).click()
        expect(page.get_by_text(proof, exact=True)).to_be_visible()
        expect(page.locator(".appcheck-result > li")).to_have_count(3)
        assert page.locator(".appcheck-badge").evaluate_all("(nodes) => nodes.map(x => x.dataset.status)") == statuses
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert page.get_by_role("button", name="Check attachments").bounding_box()["height"] >= 44
        with page.expect_download() as event:
            page.get_by_role("button", name="Download checklist CSV").click()
        out = event.value
        assert out.suggested_filename == "application-upload-check-pdf-studio.csv"
        csv_text = Path(out.path()).read_text(encoding="utf-8-sig")
        rows = list(csv.DictReader(StringIO(csv_text)))
        assert len(rows) == 3 and [r["Result"] for r in rows] == statuses
        assert rows[0]["Stored width"] == "400" and rows[0]["Stored height"] == "500"
        assert rows[1]["Stored width"] == ("270" if "photo-and-signature" in slug else "250")
        assert rows[2]["PDF pages"] == ("" if statuses[-1] == "not selected" else "2")
        assert not re.search(r"sample-photo|sample-signature|two-pages", csv_text)
    page.screenshot(path=str(artifacts / f"{width}-{color}-result.png"))
    page.goto(base + tool, wait_until="domcontentloaded", timeout=60000)
    go = page.get_by_role("button", name="Check attachments")
    expect(go).to_be_enabled()
    go.focus()
    go.press("Enter")
    expect(page.get_by_text("Choose the required photo file.", exact=True)).to_be_visible()
    expect(page.locator(".appcheck-review")).to_be_focused()
    page.locator('input[type="file"]').nth(0).set_input_files(
        {"name": "synthetic-private-photo-" + "n"*130 + ".jpg", "mimeType": "image/jpeg", "buffer": png_fixture})
    expect(page.locator(".appcheck-result")).to_have_count(0)
    page.locator("summary").filter(has_text="Rules for photo").click()
    size = page.locator(".appcheck-role").first.get_by_label("Maximum file size (bytes)")
    size.fill("0")
    go.click()
    expect(page.get_by_role("alert")).to_contain_text("must be a whole number")
    expect(page.locator(".appcheck-result")).to_have_count(0)
    size.fill(str(len(png_fixture)))
    go.click()
    expect(page.locator(".appcheck-result > li").first).to_contain_text("PNG")
    expect(page.locator(".appcheck-result > li").first).to_contain_text("1 × 1 px")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.locator('input[type="file"]').nth(0).set_input_files(
        {"name": "broken.jpg", "mimeType": "image/jpeg", "buffer": b"not an image or pdf"})
    go.click()
    expect(page.get_by_text("File content is not recognized as JPEG, PNG or PDF.", exact=True)).to_be_visible()
    page.get_by_role("button", name="Clear", exact=True).click()
    page.get_by_role("button", name="Keep editing").click()
    expect(page.get_by_text("broken.jpg", exact=True)).to_be_visible()
    page.get_by_role("button", name="Clear", exact=True).click()
    page.get_by_role("button", name="Clear checklist", exact=True).click()
    expect(page.get_by_text("0 of 3 attachment slots filled.")).to_be_visible()
    expect(page.locator(".appcheck-result")).to_have_count(0)

    if width == 360:
        # Delay callback delivery deterministically without replacing the production worker.
        page.add_init_script("""const W=window.Worker;
          window.Worker=class extends W {
            postMessage(...a) {setTimeout(()=>super.postMessage(...a),1500);}
          };""")
        page.goto(base + tool, wait_until="domcontentloaded", timeout=60000)
        expect(go).to_be_enabled()
        page.locator('input[type="file"]').nth(0).set_input_files(
            {"name": "photo.png", "mimeType": "image/png", "buffer": png_fixture})
        go.click()
        page.get_by_role("button", name="Cancel check").click()
        expect(page.locator(".appcheck-review").get_by_role("status")).to_contain_text("Check cancelled.")
        expect(page.get_by_text("photo.png", exact=True)).to_be_visible()
        expect(page.locator(".appcheck-result")).to_have_count(0)
        go.click()
        expect(page.locator(".appcheck-result > li").first).to_contain_text("1 × 1 px")
    assert not any("synthetic-private-photo" in url or (body and "synthetic-private-photo" in body)
                   for _, url, body in rejects)
    assert not any(method not in ("GET", "HEAD") and body for method, _, body in rejects), rejects
    print(f"{width}px {color}: both guide samples, verified CSV, local file detection, invalid/recovery, reset and layout passed", flush=True)
    context.close()


with sync_playwright() as p:
    executable = os.environ.get("CHROMIUM_EXECUTABLE")
    browser = p.chromium.launch(executable_path=executable, args=["--no-sandbox"])
    for width, color in [(320, "dark"), (360, "light"), (1366, "light")]:
        check_context(browser, width, color)
    browser.close()
