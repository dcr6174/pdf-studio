"""Validate six guide-to-output flows in Chromium desktop and touch."""
import csv
import io
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = sys.argv[1].rstrip("/")
GUIDES = json.loads((ROOT / "lib/data-b38-guides.ts").read_text().split("=", 1)[1].strip().rstrip(";"))
RANGES = "csv-expand-integer-ranges"
TABLE = "html-table-grid-to-csv"
PATCH = "json-patch-generator-local"
CONFIG = {
    RANGES: ("Expand ranges", "Download CSV", "expanded-integer-ranges.csv", "text/csv", "ascending",
             b"start,end,label\n3,1,PrivateB38\n"),
    TABLE: ("Export table CSV", "Download CSV", "table-grid.csv", "text/html", "Unsupported table markup",
            b'<table><tr><td><img src="https://privateb38.invalid/i"></td></tr></table>'),
    PATCH: ("Generate patch", "Download JSON Patch", "json-patch.json", "application/json", "Duplicate",
            b'{"PrivateB38":1,"PrivateB38":2}'),
}

def verify(name, result, downloaded):
    text = result.decode("utf-8")
    if name.endswith(".json"):
        old, new = [json.loads(b) for b in downloaded]
        ops = json.loads(text)
        if name == "station-old.json":
            assert [(x["op"], x["path"]) for x in ops] == [
                ("remove", "/a~1b/retired"), ("replace", "/a~1b/~0mode"), ("add", "/a~1b/threshold")]
        else:
            assert [(x["op"], x["path"]) for x in ops] == [("replace", "")]
        for op in ops:
            if not op["path"]:
                old = op["value"]
                continue
            *parts, key = [v.replace("~1", "/").replace("~0", "~") for v in op["path"][1:].split("/")]
            current = old
            for part in parts:
                current = current[part]
            if op["op"] == "remove":
                del current[key]
            else:
                current[key] = op["value"]
        assert old == new and "9007199254740993" in text
        return
    rows = list(csv.reader(io.StringIO(text, newline="")))
    expected = {
        "rack-ids.csv": [["section","start","end","expanded_value"],["Blue","3","5","3"],["Blue","3","5","4"],["Blue","3","5","5"],["Teal","9","9","9"]],
        "calibration-steps.csv": [["label","start","end","expanded_value"],
            *[["'=Review","'-2","0",str(v)] for v in (-2,-1,0)],
            *[["Archive","9007199254740993","9007199254740994",str(v)] for v in (9007199254740993,9007199254740994)]],
        "class-grid.html": [["Group & room","Group & room","Seats"],["Art","A1","12"],["Art","A2","15"]],
        "exhibit-grid.html": [["Section","Work"],["'=Check","తెలుగు"],["'=Check","🖼"]],
    }
    assert rows == expected[name]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        def activate(control):
            if width==360:control.tap()
            else:control.click()
        ctx = browser.new_context(viewport={"width": width, "height": 840}, has_touch=width == 360,
                                  is_mobile=width == 360, service_workers="block", accept_downloads=True)
        page = ctx.new_page()
        page.set_default_timeout(20000)
        leaked = []

        def inspect(route):
            req = route.request
            trace = unquote(req.url + str(req.headers) + (req.post_data or "")).lower()
            if "privateb38" in trace:
                leaked.append("fixture data reached a network request")
            if urlsplit(req.url).netloc != urlsplit(BASE).netloc:
                ad = re.fullmatch(r"https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+", req.url)
                if not ad or req.method != "GET" or req.post_data:
                    leaked.append("unexpected external request: " + urlsplit(req.url).netloc)
                return route.abort()
            return route.continue_()

        ctx.route("**/*", inspect)
        for g in GUIDES:
            tool = g["tool"]
            route = "/utilities/" + tool
            guide = "/utilities/guides/" + g["slug"]
            assert page.goto(BASE + guide, timeout=90000).status == 200
            assets = [g["sampleAsset"]] + ([g["sampleAsset2"]] if "sampleAsset2" in g else [])
            samples = []
            for asset in assets:
                with page.expect_download() as dl:
                    activate(page.locator(f'a[download][href="{asset}"]'))
                sample = Path(dl.value.path()).read_bytes()
                assert sample == (ROOT / "public" / asset.lstrip("/")).read_bytes()
                samples.append(sample)
            activate(page.locator(f'main a[href="{route}"]').first)
            page.wait_for_url(BASE + route)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            run_title, dl_title, file_name, mime, error, invalid = CONFIG[tool]
            run = page.get_by_role("button", name=run_title, exact=True)
            download = page.get_by_role("button", name=dl_title, exact=True)
            area = page.get_by_role("textbox", name="Result", exact=True)
            suffix = "." + assets[0].rsplit(".", 1)[1]
            picker = page.locator('main input[type="file"]').first
            assert suffix in picker.get_attribute("accept")

            def choose(index, content):
                selector = (r"^(Select file|Choose a different file)" if tool != PATCH else
                            r"^Choose "+("updated" if index else "original")+" JSON")
                with page.expect_file_chooser() as chooser:
                    activate(page.get_by_role("button", name=re.compile(selector)))
                chooser.value.set_files({"name": f"PrivateB38-{index}"+suffix, "mimeType": mime, "buffer": content})

            def result():
                activate(run)
                expect(area).not_to_have_value("")
                with page.expect_download() as saved:
                    activate(download)
                assert saved.value.suggested_filename == "pdf-studio-" + file_name
                verify(assets[0].rsplit("/",1)[1],Path(saved.value.path()).read_bytes(), samples)

            for idx, data in enumerate(samples):
                choose(idx, data)
            result()
            choose(0, invalid)
            expect(area).to_have_value("")
            activate(run)
            expect(page.get_by_role("alert")).to_contain_text(error)
            expect(download).to_be_disabled()
            choose(0, samples[0])
            result()
            assert not leaked, leaked
            print("PASS B38 DATA", width, g["slug"], flush=True)
        ctx.close()
    browser.close()
