#!/usr/bin/env python3
"""Desktop and touch guide flows using real output blobs and local file inputs."""
import csv
import io
import json
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4188").rstrip("/")
cases = json.loads(Path(__file__).with_name("data-b29-cases.json").read_text())
sentinel = "private-b29-data-sentinel"
ad_url = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1116637142188934"

def request_body(r):
    try:
        return r.post_data or ""
    except Exception:
        return ""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or "/usr/bin/chromium", args=["--no-sandbox"])
    for width in (1366, 360):
        c = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=(width == 360),
                                has_touch=(width == 360), accept_downloads=True)
        c.route(re.compile(r"^https?://"), lambda route: route.continue_() if route.request.url.startswith(base + "/") else route.abort())
        page = c.new_page()
        observed, errors = [], []
        page.on("request", lambda r: observed.append((r.method, r.url, request_body(r), r.all_headers())))
        page.on("pageerror", lambda err: errors.append(str(err)))
        for index, case in enumerate(cases):
            tool_path, guide_path = "/utilities/" + case["tool"], "/utilities/guides/" + case["guide"]
            assert page.goto(base + guide_path).ok
            expect(page.locator("main h1")).to_be_visible()
            page.locator(f'main a[href="{tool_path}"]').first.click()
            page.wait_for_url(base + tool_path)
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            work = page.locator(".data-b28")
            expect(work.locator("fieldset")).to_be_enabled()
            assert work.evaluate("(e)=>e.scrollWidth<=e.clientWidth+2")
            first = work.get_by_role("textbox", name=case["labels"][0], exact=True)
            action = work.get_by_role("button", name=case["action"], exact=True)
            label = "Download " + case["ext"].upper()
            if case.get("mode"):
                work.get_by_label("Header alignment", exact=True).select_option(case["mode"])
            if len(case["labels"]) > 1:
                work.get_by_role("textbox", name=case["labels"][1], exact=True).fill(case["second"])
            first.fill(case["invalid"])
            action.click()
            expect(work.get_by_role("alert")).to_have_text(re.compile(case["alert"]))
            expect(work.get_by_role("button", name=label, exact=True)).to_have_count(0)
            if index % 2 == 1:
                upload = work.get_by_label("Load " + case["labels"][0].lower() + " file", exact=True)
                upload.set_input_files({"name": sentinel+"."+case["ext"], "mimeType":"text/plain", "buffer":case["first"].encode()})
                expect(first).to_have_value(case["first"])
            else:
                first.fill(case["first"])
            action.click()
            expect(work.get_by_role("textbox", name="Output", exact=True)).to_have_value(case["expected"])
            with page.expect_download() as e:
                work.get_by_role("button", name=label, exact=True).click()
            download = e.value
            assert download.suggested_filename == "pdf-studio-" + case["tool"] + "." + case["ext"]
            raw = Path(download.path()).read_text(encoding="utf8")
            assert raw == case["expected"],(case["guide"],raw)
            if case["ext"] == "csv":
                left, right, merged = [list(csv.reader(io.StringIO(s))) for s in (case["first"], case["second"], raw)]
                fields = list(dict.fromkeys(left[0] + right[0]))
                expected = [fields]+[[dict(zip(side[0],row)).get(k,"") for k in fields] for side in (left,right) for row in side[1:]]
                assert merged == expected
            elif case["ext"] == "json":
                payload = json.loads(raw)
                assert all(isinstance(v,str) for sec in [payload["globals"],*payload["sections"].values()] for v in sec.values())
                # Output and URL-like input are rendered solely as text.
                first.fill("url=https://" + sentinel + ".invalid/no-load")
                action.click()
                expect(work.get_by_role("textbox", name="Output", exact=True)).to_have_value(re.compile(sentinel))
            work.get_by_role("button", name="Clear", exact=True).click()
            expect(first).to_have_value("")
            expect(work.get_by_role("button", name=label, exact=True)).to_have_count(0)
            assert page.url == base + tool_path
        assert not errors,errors
        assert all(sentinel not in (url + "\n" + body + "\n" + json.dumps(headers)).lower() for _,url,body,headers in observed)
        outside=[(method,url,body) for method,url,body,_ in observed if not url.startswith((base + "/", "blob:"))]
        assert all(e == ("GET",ad_url,"") for e in outside),outside
        writes=[(method,url) for method,url,_,_ in observed if method not in {"GET","HEAD","OPTIONS"}]
        assert all(x == ("POST",base + "/api/analytics") for x in writes),writes
        print(f"PASS {width}px: six Data B29 guides, reciprocal navigation, local UTF-8 inputs and downloads, recovery and no observed private egress.", flush=True)
        c.close()
    browser.close()
