"""Check real Chromium directory selection, metadata reports and guide navigation."""
import json
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
path = "/utilities/folder-inspector"
with TemporaryDirectory() as directory, sync_playwright() as p:
    root = Path(directory) / "Demo"
    (root / "Docs").mkdir(parents=True)
    (root / "Docs" / "notes.TXT").write_bytes(b"not included in report")
    (root / "empty").write_bytes(b"")
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1280):
        page = browser.new_page(viewport={"width": width, "height": 830}, has_touch=width == 360)
        assert page.goto(origin + path, wait_until="networkidle").status == 200
        writes = []
        page.on("request", lambda req: writes.append(req.url) if req.method not in ("GET", "HEAD", "OPTIONS") else None)
        page.get_by_role("button", name="Try a sample").click()
        expect(page.get_by_text("Example ready: 4 files.")).to_be_visible()
        if width > 360:
            page.locator("input[webkitdirectory]").set_input_files(str(root))
            expect(page.get_by_text("Folder inspected: 2 files.")).to_be_visible()
        with page.expect_download() as pending:
            page.get_by_role("button", name="Download report").click()
        assert pending.value.suggested_filename == "pdf-studio-folder-report.json"
        data = json.loads(Path(pending.value.path()).read_text())
        if width > 360:
            assert data["root"] == "Demo" and data["files"] == 2 and data["totalBytes"] == 22
            assert data["largest"][0] == {"path":"Docs/notes.TXT","bytes":22}
            assert "not included" not in json.dumps(data)
        else:
            assert data["root"] == "Project" and data["files"] == 4 and data["totalBytes"] == 2350
        assert not writes, writes
        guides = page.get_by_role("navigation", name="Worked examples")
        expect(guides.get_by_role("link")).to_have_count(2)
        for name in ("Find the biggest subfolder before archiving a project", "Count image and PDF formats in a batch of scans"):
            guides.get_by_role("link", name=name).click()
            expect(page.get_by_role("heading", name=name)).to_be_visible()
            expect(page.locator(f'main a[href="{path}"]').first).to_be_visible()
            page.locator(f'main a[href="{path}"]').first.click()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.close()
    browser.close()
print("PASS: real directory selection, metadata-only JSON, narrow sample and both guide links without uploads.")
