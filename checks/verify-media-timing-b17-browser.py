"""Drive each of the six guide downloads through the real local Worker UI."""
import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
wav, grid, drop = "wav-flatline-audit", "srt-snap-frame-grid", "srt-drop-duplicate-cues"
cases = [
 (wav,"find-a-held-nonzero-sample-in-an-interview","held-interview.wav","Find flatlines","3",(8000,1,12,[(1,3,6,802),(1,8,12,-7)])),
 (wav,"review-each-channel-of-a-stereo-feed-for-held-samples","stereo-feed.wav","Find flatlines","3",(16000,2,6,[(1,0,3,12),(2,1,4,-33)])),
 (grid,"preflight-caption-edges-for-a-25-fps-edit","editor-grid.srt","Snap cue edges","25","7\n00:00:00,000 --> 00:00:00,120\nVoice enters\n\n21\n00:00:00,160 --> 00:00:00,240\nSlide advances\n"),
 (grid,"retain-a-caption-that-would-collapse-on-a-24-fps-grid","short-cue.srt","Snap cue edges","24","009\n00:00:02,003 --> 00:00:02,009\n<i>Knock</i>\n\n12\n00:00:02,000 --> 00:00:02,083\nతెలుగు\n"),
 (drop,"remove-a-repeated-block-from-a-stitched-caption-reel","stitched-reel.srt","Drop duplicate cues",None,"2\n00:00:01,000 --> 00:00:02,000\nOpen the door\n\n8\n00:00:04,000 --> 00:00:05,000\nLater block\n"),
 (drop,"keep-genuine-repeated-dialogue-while-removing-an-exact-copy","repeated-dialogue.srt","Drop duplicate cues",None,"003\n00:00:04,100 --> 00:00:05,090\n<i>Ready?</i>\n\n004\n00:00:05,090 --> 00:00:06,000\n<i>Ready?</i>\n\n007\n00:00:04,100 --> 00:00:05,090\nReady?\n"),
]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
    for width in (1366,360):
        ctx = browser.new_context(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"),lambda r:r.abort())
        page = ctx.new_page()
        leaks = []
        def record(req):
            data = req.url + (req.post_data or "")
            if any(s in data for s in ["private-b17-media","Voice enters","Voice%20enters","Open the door","Open%20the%20door","<i>Knock</i>"]) or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request",record)
        for slug,guide,filename,action,value,expected in cases:
            path,guide_path = "/utilities/"+slug,"/utilities/guides/"+guide
            assert page.goto(origin+guide_path,timeout=30000).status==200
            with page.expect_download() as dl:
                page.locator(f'a[download][href="/samples/media-timing/{filename}"]').click()
            payload = {"name":"private-b17-media-"+filename,"mimeType":"audio/wav" if slug==wav else "application/x-subrip","buffer":Path(dl.value.path()).read_bytes()}
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(origin+path)
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            output = page.get_by_role("textbox",name="Result",exact=True)
            sample = page.get_by_role("button",name="Try sample",exact=True)
            sample.click()
            expect(output).not_to_have_value("")
            inputs = page.locator('input[type="file"]')
            inputs.first.set_input_files(payload)
            expect(output).to_have_value("")
            if slug==wav:
                page.get_by_role("spinbutton",name="Minimum consecutive frames",exact=True).fill(value)
            if slug==grid:
                page.get_by_role("combobox",name="Frames per second",exact=True).select_option(value)
            run = page.get_by_role("button",name=action,exact=True)
            run.click()
            expect(output).not_to_have_value("")
            with page.expect_download() as dl:
                page.get_by_role("button",name="Download JSON report" if slug==wav else "Download SRT",exact=True).click()
            raw=Path(dl.value.path()).read_bytes()
            if slug==wav:
                rate,channels,frames,runs=expected
                assert json.loads(raw)=={"rateHz":rate,"channels":channels,"frames":frames,"minimumFrames":3,"totalRuns":len(runs),"omittedRuns":0,"runs":[{"channel":c,"startFrame":a,"endFrameExclusive":b,"frameCount":b-a,"sampleValue":v} for c,a,b,v in runs]}
            else:
                assert raw.decode()==expected,(slug,raw)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            inputs.first.set_input_files({**payload,"buffer":b"broken"})
            expect(output).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            sample.click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        print(f"PASS {width}px: six exact media timing guides, downloads, stale/error recovery and no observed input egress.")
        ctx.close()
    browser.close()
