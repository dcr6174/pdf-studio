"""Run against a local built Worker: actual uploads through the local file picker, no network writes."""
import io
import os
import sys
import zipfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

SUITES = (
    ("pptx-speaker-notes-export", "PowerPoint speaker notes export", "pptx", "Extract notes", "Download notes", "speaker-notes.txt", (
        ("reuse-facilitator-cues-in-a-run-sheet", "office-presenter-cues-v1.pptx", None),
        ("check-hidden-slide-notes-before-sharing", "office-hidden-notes-v1.pptx", None),
    )),
    ("xlsx-stored-values-to-csv", "Excel stored values to CSV", "xlsx", "Export stored values", "Download CSV", "xlsx-values.csv", (
        ("move-one-worksheet-with-commas-and-blanks-to-csv", "office-contact-export-v1.xlsx", "1"),
        ("export-cached-totals-from-a-second-xlsx-worksheet", "office-cached-totals-v1.xlsx", "2"),
    )),
    ("docx-hyperlink-inventory", "Word hyperlink destination inventory", "docx", "List destinations", "Download JSON report", "word-hyperlinks.json", (
        ("compare-two-word-links-with-identical-labels", "office-redirect-review-v1.docx", None),
        ("distinguish-word-bookmarks-from-unresolved-links", "office-bookmark-links-v1.docx", None),
    )),
)
base = sys.argv[1].rstrip("/")
samples = Path(__file__).resolve().parents[1] / "public" / "samples"


def patch_part(data, part, transform):
    out = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as original, zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as changed:
        for path in original.namelist():
            current = original.read(path)
            changed.writestr(path, transform(current) if path == part else current)
    return out.getvalue()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or "/usr/bin/chromium", args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 840}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
        violations = []
        def guard(route):
            req = route.request
            if req.url.startswith(base + "/"):
                if req.method not in ("GET", "HEAD", "OPTIONS") or "office-private-source" in req.url:
                    violations.append(req.url)
                route.continue_()
            elif req.url.startswith(("blob:", "data:")):
                route.continue_()
            else:
                if "office-private-source" in req.url or req.method not in ("GET", "HEAD", "OPTIONS"):
                    violations.append(req.url)
                if "supplier.example" in req.url:
                    violations.append(req.url)
                route.abort()
        ctx.route("**/*", guard)
        page = ctx.new_page()
        for slug, title, ext, action, download_label, filename, samples_for_tool in SUITES:
            for guide, fixture, worksheet in samples_for_tool:
                tool_url = base + "/utilities/" + slug
                guide_url = base + "/utilities/guides/" + guide
                assert page.goto(guide_url).status == 200
                expect(page.locator("link[rel=canonical]")).to_have_attribute("href", guide_url.replace(base, "https://pdf-studio.in", 1))
                expected = page.locator("article pre").last.text_content().replace("\r\n", "\n")
                raw = (samples / fixture).read_bytes()
                with page.expect_download() as example:
                    page.locator("article a[download]").click()
                assert example.value.path().read_bytes() == raw
                page.get_by_role("link", name="Open " + title, exact=True).click()
                page.wait_for_url(tool_url)
                page.wait_for_load_state("networkidle")
                expect(page.locator("main .utility-related-panel a[href='/utilities/guides/" + guide + "']").first).to_be_visible()
                picker = page.locator("input[type=file]")
                expect(picker).to_have_attribute("accept", "." + ext)
                name = "office-private-source." + ext
                picker.set_input_files({"name": name, "mimeType": "application/octet-stream", "buffer": raw})
                if worksheet:
                    page.get_by_role("spinbutton", name="Worksheet number (in workbook order)").fill(worksheet)
                page.get_by_role("button", name=action, exact=True).click()
                result = page.get_by_role("textbox", name="Result")
                expect(result).to_have_value(expected)
                with page.expect_download() as generated:
                    page.get_by_role("button", name=download_label, exact=True).click()
                assert generated.value.suggested_filename == "pdf-studio-" + filename
                assert generated.value.path().read_bytes() == (expected.replace("\n", "\r\n") if ext == "xlsx" else expected).encode()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

            bad = [b"not a zip"]
            if ext == "pptx":
                bad.append(patch_part(raw, "ppt/slides/slide1.xml", lambda xml: xml + (b" " * (1024*1024))))
            if ext == "xlsx":
                main = "xl/worksheets/sheet2.xml"
                bad.append(patch_part(raw, main, lambda xml: xml.replace(b"<v>-2.5</v>", b"")))
                bad.append(patch_part(raw, "xl/sharedStrings.xml", lambda xml: xml.replace(b">Price<", b">=PRICE()<")))
            for payload in bad:
                picker.set_input_files({"name": name, "mimeType": "application/octet-stream", "buffer": payload})
                expect(result).to_have_value("")
                page.get_by_role("button", name=action, exact=True).click()
                expect(page.get_by_role("alert")).to_be_visible()
                expect(result).to_have_value("")
        assert not violations, violations
        ctx.close()
        print(f"OK: {width}px real Office routes, six guides, exact downloads, invalid/oversized handling, and private inputs.")
    browser.close()
