"""Use both real guide JPEGs through the production route."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
guides = {
    "check-jpeg-for-gps-before-sharing": {
        "exif":"found","gpsDirectory":"present","cameraMake":"Studio Demo",
        "cameraModel":"Pocket Camera","orientation":6,"dateTimeOriginal":"2024:06:15 09:30:00","xmpHeader":"not found",
    },
    "check-a-jpeg-postcards-orientation-tag": {
        "exif":"found","gpsDirectory":"not found","orientation":1,"xmpHeader":"not found",
    },
}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width":width,"height":870}, is_mobile=width==360,
                                  has_touch=width==360, accept_downloads=True)
        page=ctx.new_page()
        writes=[]
        page.on("request", lambda r: writes.append(r.url) if r.method not in ("GET","HEAD","OPTIONS") and not r.url.endswith("/api/analytics") else None)
        for job, known in guides.items():
            path=f"/utilities/guides/{job}"
            assert page.goto(origin+path,wait_until="networkidle").ok
            with page.expect_download() as fixture:
                page.get_by_role("link",name="Download sample JPEG").click()
            data=Path(fixture.value.path()).read_bytes()
            assert data.startswith(b"\xff\xd8")
            page.get_by_role("link",name="Open Inspect JPEG EXIF").click()
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'a[href="{path}"]')).to_be_visible()
            page.locator('input[type="file"]').set_input_files({"name":"personal-name.jpg","mimeType":"image/jpeg","buffer":data})
            page.get_by_role("button",name="Inspect JPEG metadata").click()
            with page.expect_download() as output:
                page.get_by_role("button",name="Download file").click()
            assert output.value.suggested_filename=="pdf-studio-jpeg-exif-report.json"
            raw=Path(output.value.path()).read_text()
            report=json.loads(raw)
            assert "pixels were not checked" in report.pop("scope")
            assert known==report,report
            assert "personal-name" not in raw and "latitude" not in raw and "longitude" not in raw
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.locator('input[type="file"]').set_input_files({"name":"bad.jpg","mimeType":"image/jpeg","buffer":b"not jpeg"})
        page.get_by_role("button",name="Inspect JPEG metadata").click()
        expect(page.get_by_role("alert")).to_contain_text("Choose a JPEG")
        expect(page.get_by_role("button",name="Download report",exact=True)).to_be_disabled()
        page.get_by_role("button",name="Try sample").click()
        expect(page.get_by_role("textbox",name="Result")).to_contain_text('"gpsDirectory": "present"')
        assert not writes,writes
        ctx.close()
        print(f"PASS {width}: both actual guide JPEGs, exact private JSON, invalid recovery and sample.")
    browser.close()
