"""Verify all six media guide workflows on the built local site."""
import io
import os
import re
import struct
import sys
import wave
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
dual, bridge, renumber = "wav-mono-to-dual-mono", "wav-interpolate-gap", "srt-renumber-cues"
cases = [
 (dual, "put-a-single-voice-on-both-stereo-channels", "mono-voice.wav", "Make dual mono", {}, (8000,2,[-32768,-32768,0,0,32767,32767])),
 (dual, "prepare-a-mono-field-clip-for-a-stereo-delivery", "mono-field.wav", "Make dual mono", {}, (16000,2,[12,12,-12,-12,100,100,-100,-100])),
 (bridge, "bridge-a-short-click-between-clean-voice-samples", "clipped-transient.wav", "Bridge gap", {"First frame to replace":"1","Frames to replace":"2"}, (8000,1,[100,300,500,700,1100])),
 (bridge, "bridge-one-stereo-dropout-without-moving-a-take", "stereo-dropout.wav", "Bridge gap", {"First frame to replace":"1","Frames to replace":"1"}, (8000,2,[-120,600,0,200,120,-200,300,-900])),
 (renumber,"repair-repeated-cue-ids-without-sorting-a-reel","duplicate-reel.srt","Renumber cues",{"First cue ID":"1"},"1\n00:00:03,000 --> 00:00:04,000\n<i>Late cue</i>\n\n2\n00:00:01,000 --> 00:00:02,000\nEarly cue\n\n3\n00:00:05,100 --> 00:00:06,000\nThird cue\n"),
 (renumber,"continue-cue-numbering-after-an-earlier-chapter","second-chapter.srt","Renumber cues",{"First cue ID":"118"},"118\n00:00:01,000 --> 00:00:02,250\nతెలుగు\n\n119\n00:00:02,000 --> 00:00:03,000\nEnglish\n"),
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
            if "private-b16-media" in content or "<i>Late cue</i>" in content or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request",record)
        for slug,guide,filename,action,fields,expected in cases:
            path,guide_path = "/utilities/"+slug,"/utilities/guides/"+guide
            assert page.goto(origin+guide_path,timeout=30000).status==200
            with page.expect_download() as dl:
                page.locator(f'a[download][href="/samples/media-repair/{filename}"]').click()
            payload = {"name":"private-b16-media-"+filename,"mimeType":"application/x-subrip" if slug==renumber else "audio/wav","buffer":Path(dl.value.path()).read_bytes()}
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(origin+path)
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            output = page.get_by_role("textbox",name="Result",exact=True)
            try_sample = page.get_by_role("button",name="Try sample",exact=True)
            try_sample.click()
            expect(output).not_to_have_value("")
            inputs = page.locator('input[type="file"]')
            inputs.first.set_input_files(payload)
            expect(output).to_have_value("")
            for name,value in fields.items():
                page.get_by_role("spinbutton",name=name,exact=True).fill(value)
            run = page.get_by_role("button",name=action,exact=True)
            run.click()
            expect(output).not_to_have_value("")
            with page.expect_download() as dl:
                page.get_by_role("button",name="Download SRT" if slug==renumber else "Download WAV",exact=True).click()
            raw=Path(dl.value.path()).read_bytes()
            if slug==renumber:
                assert raw.decode()==expected,(slug,raw)
            else:
                with wave.open(io.BytesIO(raw),"rb") as wav:
                    assert (wav.getsampwidth(),wav.getframerate())==(2,expected[0])
                    assert wav.getnchannels()==expected[1]
                    pcm=wav.readframes(wav.getnframes())
                assert list(struct.unpack("<"+"h"*(len(pcm)//2),pcm))==expected[2],(slug,pcm)
            if slug==bridge:
                start=page.get_by_role("spinbutton",name="First frame to replace",exact=True)
                start.fill("100")
                expect(output).to_have_value("")
                run.click()
                expect(page.get_by_role("alert")).to_contain_text("Choose a gap")
                start.fill(fields["First frame to replace"])
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            inputs.last.set_input_files({**payload,"buffer":b"broken"})
            expect(output).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            try_sample.click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        print(f"PASS {width}px: six media repair and delivery workflows, exact downloads, local error recovery, no observed input egress.")
        ctx.close()
    browser.close()
