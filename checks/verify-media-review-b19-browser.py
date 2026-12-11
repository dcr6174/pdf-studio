"""Run the six batch 19 media guide cases in desktop/mobile Chromium."""
import json
import os
import sys
from pathlib import Path
from urllib.parse import unquote

from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
cases=json.loads(Path(__file__).with_name("media-review-b19-cases.json").read_text())
actions={"wav-sample-jump-audit":"Find sample jumps","srt-shift-from-cue":"Shift selected cues","srt-inline-style-audit":"Check inline styles"}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
    for width in (1366,360):
        ctx=browser.new_context(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360)
        page=ctx.new_page()
        leaks=[]
        def record(req):
            data=unquote(req.url+(req.post_data or ""))
            if any(k in data for k in ("private-b19-media","PRIVATE_DELAYED_OUTRO","PRIVATE_STYLES","తెలుగు పాట")) or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request",record)
        for c in cases:
            tool=c["tool"]
            path,guide="/utilities/"+tool,"/utilities/guides/"+c["slug"]
            assert page.goto(origin+guide,timeout=30000).status==200
            with page.expect_download() as dl:
                page.locator(f'a[download][href="{c["sampleAsset"]}"]').click()
            asset=c["sampleAsset"]
            content=Path(dl.value.path()).read_bytes()
            payload=dict(name="private-b19-media-"+Path(asset).name,mimeType="audio/wav" if asset.endswith(".wav") else "application/x-subrip",buffer=content)
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(origin+path)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            out=page.get_by_role("textbox",name="Result",exact=True)
            sample=page.get_by_role("button",name="Try sample",exact=True)
            sample.click()
            expect(out).not_to_have_value("")
            picker=page.locator('input[type="file"]').first
            picker.set_input_files(payload)
            expect(out).to_have_value("")
            s=c["settings"]
            labels={"threshold":"Minimum difference (PCM units)","first":"First affected source row","offset":"Signed offset (ms)"}
            for key,value in s.items():
                page.get_by_role("spinbutton",name=labels[key],exact=True).fill(value)
            run=page.get_by_role("button",name=actions[tool],exact=True)
            run.click()
            expect(out).not_to_have_value("")
            is_srt=tool=="srt-shift-from-cue"
            with page.expect_download() as dl:
                page.get_by_role("button",name="Download SRT" if is_srt else "Download JSON report",exact=True).click()
            report=Path(dl.value.path()).read_bytes()
            assert dl.value.suggested_filename=="pdf-studio-"+tool+(".srt" if is_srt else ".json")
            assert report.endswith(b"\n")
            assert (report.decode() if is_srt else json.loads(report))==c["report"]
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            picker.set_input_files({**payload,"buffer":b"broken"})
            expect(out).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            sample.click()
            expect(out).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        print(f"PASS {width}px: six media guide downloads, malformed/stale recovery, no observed input egress.")
        ctx.close()
    browser.close()
