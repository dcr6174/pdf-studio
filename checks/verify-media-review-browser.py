"""Verify the six media review guides through an actual built Worker."""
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
clean, loop, revisions = "wav-metadata-clean-copy", "wav-loop-boundary-audit", "srt-text-revision-compare"
d = "/samples/media-review/"
cases = [
    (clean, "clean-container-title-before-sharing-a-wav-reference", ["/samples/media-delivery/mono-8k-tagged.wav"], "Create clean WAV", ()),
    (clean, "share-a-stereo-audio-copy-without-cue-markers", [d+"stereo-notes.wav"], "Create clean WAV", ()),
    (loop, "compare-an-even-waveform-transition-across-a-repeated-cycle", [d+"loop-cycle.wav"], "Audit loop", (0,8)),
    (loop, "locate-a-loop-discontinuity-on-one-side-of-a-stereo-bed", [d+"stereo-seam.wav"], "Audit loop", (2,8)),
    (revisions, "review-caption-wording-while-ignoring-a-retime", [d+"wording-reference.srt",d+"wording-candidate.srt"], "Compare cue text", ()),
    (revisions, "check-punctuation-and-styling-edits-in-a-bilingual-caption-handoff", [d+"bilingual-reference.srt",d+"bilingual-candidate.srt"], "Compare cue text", ()),
]

def verify(i, data):
    if i < 2:
        with wave.open(io.BytesIO(data)) as wav:
            assert wav.getframerate() == (8000 if i == 0 else 16000) and wav.getsampwidth() == 2
            nch = wav.getnchannels()
            assert nch == (1 if i == 0 else 2)
            pcm = list(struct.iter_unpack("<" + "h"*nch,wav.readframes(wav.getnframes())))
        assert pcm == ([(j*200-8000,) for j in range(80)] if i == 0 else [(j*25,-j*25) for j in range(8)])
        assert data[:4] == b"RIFF" and data[8:16] == b"WAVEfmt " and data[36:40] == b"data"
        assert len(data) == 44 + len(pcm)*nch*2
        return
    report = json.loads(data)
    if i == 2:
        assert report["loopFrames"] == 8 and report["stats"] == [{"channel":"Mono","jump":500,"jumpPercentFullScale":500/32768*100,"incomingToSeamSlopeChange":0,"seamToOutgoingSlopeChange":0}]
    elif i == 3:
        assert report["loopFrames"] == 6 and report["startFrame"] == 2 and report["endFrameExclusive"] == 8
        assert [(s["channel"],s["jump"],s["incomingToSeamSlopeChange"],s["seamToOutgoingSlopeChange"]) for s in report["stats"]] == [("Left",0,500,300),("Right",4000,5000,5000)]
    elif i == 4:
        assert report == {"referenceCueCount":3,"candidateCueCount":3,"unchangedCueCount":1,"changedCueIds":["2"],"removedCueIds":["6"],"addedCueIds":["14"]}
    else:
        assert report == {"referenceCueCount":3,"candidateCueCount":3,"unchangedCueCount":1,"changedCueIds":["1","3"],"removedCueIds":[],"addedCueIds":[]}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366,360):
        ctx = browser.new_context(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"),lambda route:route.abort())
        page = ctx.new_page()
        leaks = []
        def note(req):
            content = req.url + (req.post_data or "")
            if any(x in content for x in ("private-b11-media","Float the slate","Please review")) or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request",note)
        for i,(slug,guide,paths,label,values) in enumerate(cases):
            tool_path,gpath = "/utilities/"+slug,"/utilities/guides/"+guide
            assert page.goto(origin+gpath).status == 200
            payload = []
            for index,path in enumerate(paths):
                with page.expect_download() as dl:
                    page.locator(f'a[download][href="{path}"]').click()
                payload.append({"name":f"private-b11-media-{index}.{'srt' if slug==revisions else 'wav'}","mimeType":"application/x-subrip" if slug==revisions else "audio/wav","buffer":Path(dl.value.path()).read_bytes()})
            page.locator(f'main a[href="{tool_path}"]').first.click()
            page.wait_for_url(origin+tool_path)
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(page.get_by_role('textbox',name='Result',exact=True)).not_to_have_value('')
            expect(page.locator(f'main a[href="{gpath}"]').first).to_be_visible()
            file_input = page.locator('input[type="file"]')
            file_input.set_input_files(payload)
            for control,num in zip(page.get_by_role("spinbutton").all(),values):
                control.fill(str(num))
            action = page.get_by_role("button",name=label,exact=True)
            action.click()
            result = page.get_by_role("textbox",name="Result",exact=True)
            expect(result).not_to_have_value("")
            with page.expect_download() as dl:
                page.get_by_role("button",name="Download WAV" if slug==clean else "Download JSON report",exact=True).click()
            verify(i,Path(dl.value.path()).read_bytes())
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            file_input.set_input_files([{**entry,"buffer":b"broken"} for entry in payload])
            expect(result).to_have_value("")
            action.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button",name="Try sample",exact=True).click()
            expect(result).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        print(f"PASS {width}px: six media review guides, exact PCM and JSON downloads, invalid-input recovery and privacy.")
        ctx.close()
    browser.close()
