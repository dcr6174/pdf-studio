"""Desktop and 360px download tests; by default also checks actual guide/route metadata."""
import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173").rstrip("/")
tool_path = "/utilities/pdf-print-bleed-audit"
guide_paths = [
    "/utilities/guides/find-narrow-bleed-on-the-back-of-a-card",
    "/utilities/guides/review-missing-and-outside-bleed-boxes",
]
sample_names = ["print-bleed-two-card-sides.pdf", "print-bleed-missing-and-outside.pdf"]
samples = Path(__file__).resolve().parent.parent / "public" / "samples"


def check_flow(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 820}, accept_downloads=True)
    page = context.new_page()
    writes = []
    leaked = []
    errors = []
    page.on("request", lambda req: writes.append(req.url) if req.method not in ("GET", "HEAD") else None)
    page.on("request", lambda req: leaked.append(req.url) if "PRIVATE-CARD" in req.url else None)
    page.on("pageerror", lambda error: errors.append(str(error)))
    response = page.goto(origin + tool_path)
    assert response.status == 200
    expect(page.get_by_role("heading", name="PDF Print Bleed Audit")).to_be_visible()
    output = page.get_by_role("textbox", name="Result")
    field = page.get_by_role("spinbutton", name="Minimum bleed on each edge (mm)")
    run = page.get_by_role("button", name="Check print bleed")
    chooser = page.locator("input[type=file]")
    expect(run).to_be_disabled()
    expect(page.get_by_role("button", name="Download report")).to_be_disabled()
    page.get_by_role("button", name="Try sample").click()
    expect(output).to_have_value(re.compile(r"1 of 2 pages need review.*Below target on left", re.S))
    with page.expect_download() as download_info:
        page.get_by_role("button", name="Download JSON report").click()
    download = download_info.value
    assert download.suggested_filename == "pdf-studio-print-bleed-audit.json"
    report = json.loads(Path(download.path()).read_text())
    assert report["pages"][1]["bleedMm"]["left"] == 1.764
    assert report["pages"][0]["bleedMm"]["bottom"] == 4.233
    field.fill("1")
    expect(output).to_have_value("")
    run.click()
    expect(output).to_have_value(re.compile(r"0 of 2 pages need review"))
    chooser.set_input_files(
        {"name": "PRIVATE-CARD.pdf", "mimeType": "application/pdf", "buffer": (samples / sample_names[1]).read_bytes()}
    )
    expect(output).to_have_value("")
    field.fill("3")
    run.click()
    expect(output).to_have_value(re.compile(r"2 of 2 pages need review.*extends outside MediaBox", re.S))
    with page.expect_download() as download_info:
        page.get_by_role("button", name="Download JSON report").click()
    payload = Path(download_info.value.path()).read_text()
    assert "PRIVATE-CARD" not in payload
    report = json.loads(payload)
    assert report["pages"][0]["bleedMm"] is None
    assert report["pages"][1]["userUnit"] == 2
    assert report["pages"][1]["bleedMm"]["left"] == 9.878
    chooser.set_input_files({"name": "bad.pdf", "mimeType": "application/pdf", "buffer": b"Not a PDF"})
    run.click()
    expect(page.get_by_role("alert")).to_contain_text("valid PDF header")
    expect(page.get_by_role("button", name="Download report")).to_be_disabled()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not writes and not leaked and not errors, (writes, leaked, errors)
    if not os.getenv("ISOLATED_COMPONENT"):
        assert page.locator('link[rel="canonical"]').get_attribute("href") == "https://pdf-studio.in"+tool_path
        for sample_name, path in zip(sample_names, guide_paths):
            expect(page.locator(f'a[href="{path}"]').first).to_be_visible()
            guide = context.new_page()
            assert guide.goto(origin+path).status == 200
            expect(guide.locator(f'a[href="{tool_path}"]').first).to_be_visible()
            asset_url = f"/samples/{sample_name}"
            expect(guide.locator(f'a[href="{asset_url}"]')).to_be_visible()
            assert guide.request.get(origin+asset_url).body() == (samples/sample_name).read_bytes()
            guide.close()
    context.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"),
        headless=True,
        args=["--no-sandbox", "--disable-dev-shm-usage", "--no-zygote", "--no-proxy-server"],
    )
    for width in [1366, 360]:
        check_flow(browser, width)
    browser.close()
print("Verified PDF print bleed inputs, downloads, limits, width and screenshot-free privacy flows at 1366 and 360.")
