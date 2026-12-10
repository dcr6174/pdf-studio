"""Verify the actual file picker and mobile paste workflows on a served build."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
path = origin + "/utilities/filename-collision-audit"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    desktop = browser.new_page(viewport={"width": 1340, "height": 840}, accept_downloads=True)
    attempted = []
    desktop.on("request", lambda request: attempted.append(request.post_data or ""))
    desktop.goto(origin + "/utilities")
    desktop.wait_for_load_state("networkidle")
    search = desktop.get_by_role("searchbox", name="Search utilities")
    search.fill("Filename Collision Audit")
    card = desktop.get_by_role("link", name="Filename Collision Audit").first
    expect(card).to_be_visible(timeout=25000)
    card.click()
    desktop.wait_for_load_state("networkidle")
    expect(desktop.get_by_role("heading", name="Filename Collision Audit")).to_be_visible()
    with desktop.expect_file_chooser() as chooser:
        desktop.get_by_role("button", name="Choose files").click()
    chooser.value.set_files([
        {"name": "LOCAL-AUDIT-DRAFT.PDF", "mimeType": "application/pdf", "buffer": b"METADATA-ONLY-TEST-A"},
        {"name": "local-audit-draft.pdf", "mimeType": "application/pdf", "buffer": b"METADATA-ONLY-TEST-B"},
    ])
    desktop.get_by_role("button", name="Audit filenames").click()
    expect(desktop.get_by_text("2 names checked · 1 collision group · 0 names with warnings")).to_be_visible()
    with desktop.expect_download() as pending:
        desktop.get_by_role("button", name="Download report").click()
    download = pending.value
    assert download.suggested_filename == "pdf-studio-filename-audit.json"
    result = json.loads(Path(download.path()).read_text())
    assert result["collisions"][0]["key"] == "local-audit-draft.pdf"
    assert [row["name"] for row in result["collisions"][0]["members"]] == ["LOCAL-AUDIT-DRAFT.PDF", "local-audit-draft.pdf"]
    assert not any("METADATA-ONLY-TEST-" in payload or "local-audit-draft" in payload.lower() for payload in attempted)
    for guide in ("flatten-a-folder-list", "review-windows-export-names"):
        assert desktop.goto(path + "/guides/" + guide).ok
        expect(desktop.get_by_text("Read the result")).to_be_visible()
    phone = browser.new_page(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True)
    phone.goto(path)
    phone.wait_for_load_state("networkidle")
    mobile_input = phone.get_by_role("textbox", name="Filenames")
    phone.get_by_role("button", name="Try sample").click()
    expect(phone.get_by_text("4 names checked · 1 collision group · 3 names with warnings")).to_be_visible()
    mobile_input.fill("résumé.docx\nre\u0301sume\u0301.DOCX")
    expect(phone.get_by_role("heading", name="Audit results")).to_have_count(0)
    phone.get_by_role("button", name="Audit filenames").click()
    expect(phone.get_by_text("2 names checked · 1 collision group · 0 names with warnings")).to_be_visible()
    assert phone.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    browser.close()
print("PASS: desktop utility discovery, real picker and JSON download; two guide routes and mobile sample/edit/audit.")
