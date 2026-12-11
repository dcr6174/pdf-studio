"""Exercise the six worked examples and actual exports at desktop and phone widths."""
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
setup = 'import {structuredExportGuides as g} from "./lib/structured-export-guides.ts";console.log(JSON.stringify(g))'
guides = json.loads(subprocess.check_output(["node", "--experimental-strip-types", "--input-type=module", "-e", setup]))
selectors = {
    "json-schema-generator": ("Sample JSON", "Infer schema", "JSON"),
    "json-pointer-flatten": ("Nested JSON", "Flatten JSON", "JSON"),
    "csv-to-sqlite-inserts": ("CSV with headers", "Generate INSERT statements", "SQL"),
}
with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 810}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"), lambda route: route.abort())
        page = ctx.new_page()
        requests = []
        page.on("request", lambda req: requests.append((req.method, req.url, req.post_data or "")))
        for index, g in enumerate(guides):
            tool = g["tool"]
            url = "/utilities/" + tool
            guide = "/utilities/guides/" + g["slug"]
            assert page.goto(origin + guide).status == 200
            page.locator(f'main a[href="{url}"]').first.click()
            page.wait_for_url(origin + url)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            name, action, ext = selectors[tool]
            source = page.get_by_role("textbox", name=name, exact=True)
            data = g["input"]
            if ext == "SQL":
                table, data = data.split("\n", 1)
                page.get_by_label("SQLite table name").fill(table)
            page.locator('main input[type="file"]').set_input_files({"name": "b07-private-nonce.txt", "mimeType": "text/plain", "buffer": data.encode()})
            expect(source).to_have_value(data)
            page.get_by_role("button", name=action, exact=True).click()
            output = page.get_by_role("textbox", name="Result", exact=True)
            expect(output).to_have_value(g["expected"])
            with page.expect_download() as download:
                page.get_by_role("button", name="Download " + ext, exact=True).click()
            assert download.value.suggested_filename == "pdf-studio-" + tool + "." + ext.lower()
            blob = Path(download.value.path()).read_bytes().decode()
            assert blob == g["expected"]
            if ext == "SQL":
                with sqlite3.connect(":memory:") as db:
                    if index == 4:
                        db.execute("CREATE TABLE inventory (code TEXT, note TEXT)")
                        db.executescript(blob)
                        assert db.execute("SELECT code,note from inventory ORDER BY rowid").fetchall() == [("001","Owner's copy"),("009","")]
                    else:
                        db.execute("CREATE TABLE handover (shift TEXT, note TEXT)")
                        db.executescript(blob)
                        assert db.execute("SELECT shift,note from handover ORDER BY rowid").fetchall() == [("B","Keep at desk\nSign out, please"),("C","Ready")]
            else:
                assert json.loads(blob) == json.loads(g["expected"])
            source.fill("b07-private-nonce")
            expect(output).to_have_value("")
            expect(page.get_by_role("button", name="Download " + ext, exact=True)).to_be_disabled()
            page.get_by_role("button", name=action, exact=True).click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(output).not_to_have_value("")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert not [r for r in requests if any("b07-private-nonce" in field for field in r) or r[0] not in {"GET","HEAD","OPTIONS"}], requests
        ctx.close()
        print(f"PASS {width}: six actual worked examples, SQLite import oracle, exact downloads, invalid recovery and private inputs.")
    browser.close()
