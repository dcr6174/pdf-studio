"""Run six real worked guide files at desktop and touch on the production Worker."""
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
GUIDES = json.loads((ROOT / "lib/data-b37-guides.ts").read_text().split("=", 1)[1].strip().rstrip(";"))
CONFIG = {
    "browser-bookmarks-to-csv": ("Export bookmarks", "Download CSV", "bookmarks.csv", "text/html",
        "Unsupported markup", b'<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><p><iframe src="https://privateb37.invalid">x</iframe></DL>'),
    "csv-coordinate-points-to-geojson": ("Build GeoJSON", "Download GeoJSON", "coordinate-points.geojson",
        "text/csv", "outside the accepted range", b'longitude,latitude,label\r\n180.0000000001,0,PrivateB37\r\n'),
    "xml-record-attributes-to-csv": ("Export record attributes", "Download CSV", "xml-attributes.csv",
        "application/xml", "well-formed XML", b'<root><item id="PrivateB37"/></wrong>'),
}
XML_ATTEMPTS = [
    ("without DTDs", b'<!DOCTYPE root SYSTEM "https://privateb37.invalid/x"><root/>'),
    ("without DTDs", b'<?privateb37 test?><root><item id="1"/></root>'),
]

def verify(name, out):
    text = out.decode("utf-8")
    if name in ("markers.csv", "meridian.csv"):
        obj = json.loads(text)
        expected_coords = [[77.5,17.4],[-0.125,51.5]] if name == "markers.csv" else [[179.999,0],[-180,-12.25]]
        expected_props = [{"label":"East"},{"label":"West"}] if name == "markers.csv" else [{},{}]
        assert obj["type"] == "FeatureCollection"
        assert obj["features"] == [{"type":"Feature","properties":p,"geometry":{"type":"Point","coordinates":v}}
            for p,v in zip(expected_props,expected_coords)]
        assert not any(x in text.lower() for x in ("privateb37", "notes", "do not export", "tag"))
        return
    rows = list(csv.reader(io.StringIO(text,newline="")))
    if name == "reading-export.html":
        assert rows == [["folder_path","title","url"],[r"Archive/Reading \/ 2026","News & notes","https://fiction.invalid/guide?a=1&b=2"]]
    elif name == "mixed-links.html":
        assert rows == [["folder_path","title","url"],["","'=Room list","https://fiction.invalid/rooms"]]
    elif name == "shelves.xml":
        assert rows == [["id","status"],["007","ready"],["008",""]]
    elif name == "catalog.xml":
        assert rows == [["id","status"],["A","'=Hold"],["B","తెలుగు"]]
    else:
        raise AssertionError(name)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 840}, has_touch=width == 360,
                                  is_mobile=width == 360, service_workers="block")
        page = ctx.new_page()
        page.set_default_timeout(20000)
        leaked = []

        def inspect(route):
            req = route.request
            trace = unquote(req.url + str(req.headers) + (req.post_data or "")).lower()
            if any(x in trace for x in ("privateb37", "fiction.invalid", "prior-sentinel")):
                leaked.append("fixture data reached a network request")
            if urlsplit(req.url).netloc != urlsplit(BASE).netloc:
                allowed = re.fullmatch(r"https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+", req.url)
                if not allowed or req.method != "GET" or req.post_data:
                    leaked.append("unexpected external request: " + urlsplit(req.url).netloc)
                return route.abort()
            return route.continue_()

        ctx.route("**/*", inspect)
        for g in GUIDES:
            tool, slug = g["tool"], g["slug"]
            link = "/utilities/" + tool
            guide = "/utilities/guides/" + slug
            asset = g["sampleAsset"]
            filename = asset.rsplit("/", 1)[1]
            assert page.goto(BASE + guide, timeout=90000).status == 200
            with page.expect_download() as d:
                page.locator(f'a[download][href="{asset}"]').click()
            sample = Path(d.value.path()).read_bytes()
            assert sample == (ROOT / "public" / asset.lstrip("/")).read_bytes()
            page.locator(f'main a[href="{link}"]').first.click()
            page.wait_for_url(BASE + link)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            run_title, download_title, out_name, mime, error, bad = CONFIG[tool]
            run = page.get_by_role("button", name=run_title, exact=True)
            download = page.get_by_role("button", name=download_title, exact=True)
            picker = page.locator('main input[type="file"]').first
            area = page.get_by_role("textbox", name="Result", exact=True)
            extension = "." + filename.rsplit(".", 1)[1]
            assert extension in picker.get_attribute("accept")
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(area).not_to_have_value("")
            page.get_by_role("button", name="Clear", exact=True).click()
            expect(area).to_have_value("")
            if filename == "markers.csv":
                page.get_by_label("Property columns", exact=True).fill("label")
            if filename == "catalog.xml":
                page.get_by_label("Namespace URI", exact=True).fill("urn:example:stock")
            fixture = {"name": "PrivateB37" + extension, "mimeType": mime, "buffer": sample}

            def positive():
                with page.expect_file_chooser() as event:
                    page.get_by_role("button", name=re.compile(r"^(Select file|Choose a different file)")).click()
                event.value.set_files(fixture)
                expect(page.get_by_text(fixture["name"], exact=True).first).to_be_visible()
                run.click()
                expect(area).not_to_have_value("")
                with page.expect_download() as result:
                    download.click()
                assert result.value.suggested_filename == "pdf-studio-" + out_name
                verify(filename, Path(result.value.path()).read_bytes())

            positive()
            for msg, rejected in [(error, bad)] + (XML_ATTEMPTS if tool.startswith("xml-") else []):
                picker.set_input_files({**fixture, "buffer": rejected})
                expect(area).to_have_value("")
                run.click()
                expect(page.get_by_role("alert")).to_contain_text(msg)
                expect(download).to_be_disabled()
            positive()
            assert not leaked, leaked
            print("PASS", width, slug, flush=True)
        ctx.close()
    browser.close()
