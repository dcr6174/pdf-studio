"""Verify all six media guide workflows on the built local site."""
import io
import json
import os
import re
import struct
import sys
import wave
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
punch, quantize, audit = "wav-punch-in-replace", "wav-sample-quantizer", "srt-cue-number-integrity"
cases = [
    (punch, "replace-a-flub-without-moving-the-remaining-voiceover", ["dialogue-base.wav","dialogue-take.wav"], "Replace WAV frames", "Replace starting at frame", "2", (1,[1,2,30,40,5,6])),
    (punch, "retake-the-last-two-frames-of-a-stereo-export", ["room-base.wav","room-take.wav"], "Replace WAV frames", "Replace starting at frame", "1", (2,[30,40,101,201,102,202])),
    (quantize, "preview-a-coarse-amplitude-grid-on-a-loudness-ramp", ["mono-ramp.wav"], "Quantize samples", "Target precision (bits)", "3", (1,[-32768,-24576,0,0,8192,16384,24576])),
    (quantize, "check-the-positive-edge-in-a-stereo-bit-effect", ["stereo-proof.wav"], "Quantize samples", "Target precision (bits)", "2", (2,[16384,-16384,16384,0,16384,16384,16384,16384])),
    (audit, "find-missing-and-repeated-numbers-in-merged-captions", ["numbered-copy.srt"], "Audit cue numbers", None, None, {"cueCount":3,"uniqueCount":2,"duplicates":[{"id":"1","rows":[1,3]}],"descendingPairs":[{"previousRow":2,"currentRow":3,"previousId":"4","currentId":"1"}],"missingRanges":[{"firstId":"2","lastId":"3","count":"2"}]}),
    (audit, "check-a-high-numbered-caption-excerpt-without-flagging-early-ids", ["numbered-excerpt.srt"], "Audit cue numbers", None, None, {"cueCount":3,"uniqueCount":3,"duplicates":[],"descendingPairs":[],"missingRanges":[{"firstId":"9007199254740991","lastId":"9007199254740991","count":"1"}]}),
]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
    for width in (1366,360):
        ctx = browser.new_context(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"),lambda r:r.abort())
        page = ctx.new_page()
        leaks = []
        def record(req):
            content = req.url + (req.post_data or "")
            if "private-b14-media" in content or "Private read-through wording" in content or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request",record)
        for i,(slug,guide,filenames,action,field,value,expected) in enumerate(cases):
            path,guide_path = "/utilities/"+slug,"/utilities/guides/"+guide
            assert page.goto(origin+guide_path,timeout=30000).status==200
            payloads = []
            for fn in filenames:
                with page.expect_download() as dl:
                    page.locator(f'a[download][href="/samples/media-correction/{fn}"]').click()
                payloads.append({"name":"private-b14-media-"+fn,"mimeType":"application/x-subrip" if slug==audit else "audio/wav","buffer":Path(dl.value.path()).read_bytes()})
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(origin+path)
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            output = page.get_by_role("textbox",name="Result",exact=True)
            try_sample = page.get_by_role("button",name="Try sample",exact=True)
            try_sample.click()
            expect(output).not_to_have_value("")
            inputs = page.locator('input[type="file"]')
            for n,payload in enumerate(payloads):
                inputs.nth(n).set_input_files(payload)
            expect(output).to_have_value("")
            if field:
                page.get_by_role("spinbutton",name=field,exact=True).fill(value)
            run = page.get_by_role("button",name=action,exact=True)
            run.click()
            expect(output).not_to_have_value("")
            with page.expect_download() as dl:
                page.get_by_role("button",name="Download JSON report" if slug==audit else "Download WAV",exact=True).click()
            raw=Path(dl.value.path()).read_bytes()
            if slug==audit:
                assert json.loads(raw)==expected,(slug,raw)
            else:
                with wave.open(io.BytesIO(raw),"rb") as wav:
                    assert (wav.getsampwidth(),wav.getframerate())==(2,8000)
                    assert wav.getnchannels()==expected[0]
                    pcm=wav.readframes(wav.getnframes())
                assert list(struct.unpack("<"+"h"*(len(pcm)//2),pcm))==expected[1],(slug,pcm)
            if i==1:
                page.get_by_role("spinbutton",name=field,exact=True).fill("2")
                expect(output).to_have_value("")
                run.click()
                expect(page.get_by_role("alert")).to_contain_text("must fit")
                page.get_by_role("spinbutton",name=field,exact=True).fill(value)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            inputs.last.set_input_files({**payloads[-1],"buffer":b"broken"})
            expect(output).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            try_sample.click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        print(f"PASS {width}px: six media correction workflows, exact downloads, local error recovery, no observed input egress.")
        ctx.close()
    browser.close()
