"""Exercise PDF sources against a local build using synthetic files and a mocked HTTPS origin."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

base = os.environ["STUDIO_TEST_URL"]
sample = Path("public/test-fixtures/add-blank-pages.pdf")
requests = []
held = []


def handle(route):
    req = route.request
    requests.append(req)
    path = urlsplit(req.url).path
    headers = {"Access-Control-Allow-Origin": "*"}
    if path == "/slow.pdf":
        held.append(route)
        return
    if path == "/preview":
        route.fulfill(body="<html>Sign in</html>", content_type="text/html", headers=headers)
    elif path == "/unavailable":
        route.fulfill(status=403, body="Private", headers=headers)
    elif path == "/blocked":
        route.abort("accessdenied")
    elif path == "/redirect":
        route.fulfill(status=302, headers={**headers, "Location": "https://files.example/other.pdf"})
    else:
        route.fulfill(body=sample.read_bytes(), content_type="application/pdf",
                      headers=headers)


def dialog(page):
    return page.get_by_role("dialog")


def start(page, url, *, tap=False):
    page.get_by_role("button", name="Paste link", exact=True).click()
    entry = dialog(page).get_by_role("textbox")
    expect(entry).to_be_focused()
    entry.fill(url)
    submit = dialog(page).get_by_role("button", name="Open PDF", exact=True)
    expect(submit).to_be_enabled()
    if tap:
        submit.tap()
    else:
        entry.press("Enter")


def go(page, path):
    page.goto(base + path, wait_until="networkidle", timeout=60000)
    if "handwriting" in path and not page.locator(".pdf-import-choices").is_visible():
        page.locator("#hand-tab-text").click()
    expect(page.locator(".pdf-import-choices button")).to_have_count(3)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    context = browser.new_context(viewport={"width":390, "height":844}, is_mobile=True, has_touch=True,
                                  color_scheme="dark", reduced_motion="reduce")
    context.route("https://files.example/**", handle)
    page = context.new_page()
    page.set_default_timeout(12000)
    go(page, "/")
    for name in ("Google Drive", "Dropbox"):
        button = page.get_by_role("button", name=name, exact=True)
        button.tap()
        expect(dialog(page)).to_contain_text("file picker")
        with page.expect_file_chooser() as chooser:
            dialog(page).get_by_role("button", name="Browse files").tap()
        chooser.value.set_files(sample)
        expect(page.locator(".hx-file-name")).to_contain_text(sample.name)
        page.get_by_role("button", name="Remove this file").tap()
    assert not requests
    for url in ("http://files.example/item.pdf", "https://127.0.0.1/test.pdf",
                "https://files.example/preview", "https://files.example/unavailable",
                "https://files.example/blocked", "https://files.example/redirect"):
        print("Testing",url,flush=True)
        start(page, url)
        expect(dialog(page).get_by_role("alert")).to_be_visible(timeout=10000)
        page.keyboard.press("Escape")
        expect(page.get_by_role("button", name="Paste link")).to_be_focused()
    assert all("/other.pdf" not in req.url for req in requests)
    start(page,"https://files.example/slow.pdf")
    expect(dialog(page).get_by_role("status")).to_contain_text("Downloading PDF")
    expect(dialog(page).get_by_role("button", name="Downloading PDF")).to_be_disabled()
    dialog(page).get_by_role("button", name="Cancel download").click()
    expect(dialog(page)).to_have_count(0)
    for route in held:
        route.abort()
    expect(page.locator(".hx-file")).to_have_count(0)
    start(page, "https://files.example/Annual%20Report.pdf?token=test", tap=True)
    expect(page.locator(".hx-file-name")).to_contain_text("Annual Report.pdf")
    page.locator(".hx-actions a").first.click()
    expect(page.locator(".hx-file")).to_have_count(0)
    expect(page.locator(".tool-drop")).to_have_count(0)
    print("PASS device chooser, invalid links, denied access, redirects, cancellation and PDF handoff", flush=True)
    for slug in ["add-blank-pages", "merge-pdf", "edit-pdf-text", "ocr-pdf", "pdf-workflows",
                 "sketch-over-pdf", "pdf-to-handwriting", "pdf-cut-and-collect"]:
        go(page, "/tools/" + slug)
        start(page, "https://files.example/document.pdf")
        expect(dialog(page)).to_have_count(0)
        if slug != "pdf-to-handwriting":
            expect(page.locator(".pdf-import-choices")).to_have_count(0, timeout=15000)
        print("PASS import",slug,flush=True)
    assert requests and all(r.method=="GET" and not r.post_data and not ({"cookie","authorization","referer"} & set(r.all_headers())) for r in requests)
    browser.close()
