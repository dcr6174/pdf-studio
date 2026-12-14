"""Verify real video decoding and output downloads against a served build.
Requires Playwright, Chromium, ffmpeg (libvpx), and Pillow.
Usage: python checks/verify-video-ui-browser.py [origin]
"""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8787").rstrip("/")
with tempfile.TemporaryDirectory() as directory:
    fixture = Path(directory) / "fixture.webm"
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
        "testsrc2=size=320x180:rate=12:duration=2", "-c:v", "libvpx",
        "-pix_fmt", "yuv420p", "-an", str(fixture)
    ], check=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        try:
            for width, height in [(1366, 768), (375, 812)]:
                page = browser.new_page(viewport={"width": width, "height": height}, accept_downloads=True)
                attempted_writes = []
                def local_read_only(route):
                    request = route.request
                    if request.method not in {"GET", "HEAD", "OPTIONS"}:
                        attempted_writes.append((request.method, request.url))
                    if request.url.startswith(origin + "/") and request.method in {"GET", "HEAD"}:
                        route.continue_()
                    else:
                        route.abort()
                page.route("**/*", local_read_only)
                for slug, label, expected in [
                    ("video-information", "Download report", None),
                    ("video-frame-capture", "Download PNG", (320, 180)),
                    ("video-contact-sheet", "Download PNG", (1000, 342)),
                    ("video-to-gif", "Download GIF", (320, 180)),
                ]:
                    response = page.goto(origin + "/media/" + slug)
                    assert response and response.ok
                    page.wait_for_load_state("networkidle")
                    page.locator("main input[type=file]").set_input_files(str(fixture))
                    expect(page.locator('video[aria-label="Original video"]')).to_be_visible(timeout=30000)
                    if slug == "video-frame-capture":
                        page.get_by_label("Time (seconds)", exact=True).fill("0.75")
                    if slug == "video-to-gif":
                        page.get_by_label("Clip duration (seconds)", exact=True).fill("1")
                    button = "Create contact sheet" if slug == "video-contact-sheet" else "Run tool"
                    page.get_by_role("button", name=button, exact=True).click()
                    download = page.get_by_role("link", name=label, exact=True)
                    expect(download).to_be_visible(timeout=120000)
                    with page.expect_download() as dl:
                        download.click()
                    path = dl.value.path()
                    if expected:
                        with Image.open(path) as result:
                            assert result.size == expected, (slug, result.size)
                            if slug == "video-to-gif":
                                assert result.format == "GIF"
                                assert result.n_frames == 6
                                delays = []
                                for i in range(result.n_frames):
                                    result.seek(i)
                                    delays.append(result.info["duration"])
                                assert sum(delays) == 1000
                            else:
                                assert result.format == "PNG"
                    else:
                        report = json.loads(Path(path).read_text())
                        assert report["width"] == 320 and report["height"] == 180
                        assert abs(report["durationSeconds"] - 2) < .1
                    if slug == "video-contact-sheet":
                        expect(page.get_by_alt_text("Contact sheet with timestamped video thumbnails")).to_be_visible()
                        expect(page.get_by_text("GIF exports are silent", exact=False)).to_have_count(0)
                        page.get_by_role("button", name="Try sample", exact=True).click()
                        expect(page.get_by_text("Color motion sample.webm", exact=True)).to_be_visible(timeout=30000)
                        expect(download).to_have_count(0)
                        page.get_by_role("button", name=button, exact=True).click()
                        with page.expect_download() as example:
                            download.click()
                        with Image.open(example.value.path()) as sample_sheet:
                            assert sample_sheet.format == "PNG"
                            assert sample_sheet.width > 0 and sample_sheet.height > 0
                    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), slug
                assert not attempted_writes, attempted_writes
                page.close()
        finally:
            browser.close()
print("PASS: desktop and mobile video decoding, report, PNG frame/contact sheet and animated GIF downloads.")
