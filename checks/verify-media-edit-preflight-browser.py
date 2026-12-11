"""Exercise six media edit guides against the actual built local Worker."""
import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
onset, cut, index = "wav-onset-alignment-audit", "wav-zero-cut-finder", "srt-cue-index-csv"
cases = [
    (onset, "measure-a-clap-on-each-side-before-aligning-stereo", "stereo-claps.wav", "Measure channel onsets", None, "Download JSON report"),
    (onset, "ignore-isolated-clicks-when-marking-a-mono-take-start", "mono-interruptions.wav", "Measure channel onsets", None, "Download JSON report"),
    (cut, "choose-the-nearest-sign-change-to-a-proposed-mono-cut", "mono-edit.wav", "Find cut frame", ("First", "4"), "Download JSON report"),
    (cut, "pick-the-earlier-zero-edge-when-a-stereo-cut-ties-on-the-right", "right-bed.wav", "Find cut frame", ("Second", "3"), "Download JSON report"),
    (index, "send-caption-timing-for-a-review-without-sharing-dialogue", "rough-cut.srt", "Build cue index", None, "Download CSV"),
    (index, "spot-a-caption-block-that-was-pasted-out-of-time-order", "review-order.srt", "Build cue index", None, "Download CSV"),
]
header = "file_order,cue_id,start_ms,end_ms,duration_ms,gap_after_previous_ms\r\n"
expected = [
    {"sampleRate":8000,"sourceFrames":9,"thresholdPcmUnits":1000,"sustainFrames":3,"found":[{"channel":"Left","firstFrame":3,"seconds":.000375},{"channel":"Right","firstFrame":5,"seconds":.000625}],"rightMinusLeftFrames":2},
    {"sampleRate":8000,"sourceFrames":9,"thresholdPcmUnits":1000,"sustainFrames":3,"found":[{"channel":"Mono","firstFrame":5,"seconds":.000625}],"rightMinusLeftFrames":None},
    {"sampleRate":8000,"sourceFrames":9,"channel":"Mono","targetBeforeFrame":4,"searchedBeforeFrames":[2,6],"nearest":{"beforeFrame":5,"seconds":.000625,"distanceFrames":1,"kind":"sign-change"}},
    {"sampleRate":8000,"sourceFrames":8,"channel":"Right","targetBeforeFrame":3,"searchedBeforeFrames":[1,5],"nearest":{"beforeFrame":2,"seconds":.00025,"distanceFrames":1,"kind":"touches-zero"}},
    header + "1,001,1000,2500,1500,\r\n2,004,2000,3100,1100,-500\r\n3,004,5000,6500,1500,1900\r\n",
    header + "1,9,10000,11250,1250,\r\n2,2,6000,6900,900,-5250\r\n3,8,6900,8000,1100,0\r\n",
]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366,360):
        ctx = browser.new_context(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"),lambda route:route.abort())
        page = ctx.new_page()
        leaks = []
        def record(req):
            content = req.url + (req.post_data or "")
            if "private-b13-media" in content or "Dialogue hidden from report." in content or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request",record)
        for n,(slug,guide,filename,action,opts,download) in enumerate(cases):
            path,gpath,sample = "/utilities/"+slug,"/utilities/guides/"+guide,"/samples/media-edit-preflight/"+filename
            assert page.goto(origin+gpath).status == 200
            with page.expect_download() as dl:
                page.locator(f'a[download][href="{sample}"]').click()
            payload = {"name":"private-b13-media-"+filename,"mimeType":"application/x-subrip" if slug==index else "audio/wav","buffer":Path(dl.value.path()).read_bytes()}
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(origin+path)
            expect(page.locator(f'main a[href="{gpath}"]').first).to_be_visible()
            output = page.get_by_role("textbox",name="Result",exact=True)
            sample_btn = page.get_by_role("button",name="Try sample",exact=True)
            sample_btn.click()
            expect(output).not_to_have_value("")
            field = page.locator('input[type="file"]')
            field.set_input_files(payload)
            if opts:
                page.get_by_role("combobox",name="Channel to inspect").select_option(label=opts[0])
                page.get_by_role("spinbutton",name="Target cut before frame").fill(opts[1])
                page.get_by_role("spinbutton",name="Search radius (frames)").fill("2")
            btn = page.get_by_role("button",name=action,exact=True)
            btn.click()
            expect(output).not_to_have_value("")
            with page.expect_download() as dl:
                page.get_by_role("button",name=download,exact=True).click()
            binary = Path(dl.value.path()).read_bytes()
            assert (binary.decode("utf-8") if slug==index else json.loads(binary)) == expected[n], n
            if n==3:
                page.get_by_role("combobox",name="Channel to inspect").select_option(label="First")
                expect(output).to_have_value("")
                btn.click()
                expect(output).to_have_value(re.compile("No sign change"))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            field.set_input_files({**payload,"buffer":b"broken"})
            expect(output).to_have_value("")
            btn.click()
            expect(page.get_by_role("alert")).to_be_visible()
            sample_btn.click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        print(f"PASS {width}px: six media edit guides, exact WAV audit JSON / SRT CSV, no observed input egress, error and recovery.")
        ctx.close()
    browser.close()
