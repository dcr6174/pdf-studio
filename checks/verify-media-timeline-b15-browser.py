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
center, silence, sort = "wav-center-dc-offset", "wav-insert-silence", "srt-sort-start-time"
cases = [
 (center, "center-a-short-biased-mono-mic-take", "mic-shift.wav", "Center WAV", {}, (1,[-50,0,50])),
 (center, "preserve-headroom-while-centering-a-stereo-take", "stereo-rail.wav", "Center WAV", {}, (2,[-32768,100,10000,0,30000,-100])),
 (silence, "make-room-for-a-later-mono-voiceover", "edit-mono.wav", "Insert silence", {"Insert before frame":"1","Silent frames to add":"2"}, (1,[123,0,0,-234,456])),
 (silence, "append-an-exact-stereo-silent-tail", "tail-stereo.wav", "Insert silence", {"Insert before frame":"2","Silent frames to add":"3"}, (2,[100,-100,200,-200,0,0,0,0,0,0])),
 (sort, "sort-captions-after-a-block-was-pasted-up-high", "pasted-captions.srt", "Sort cues", {}, "1\n00:00:00,100 --> 00:00:01,000\nOpening\n\n19\n00:00:02,000 --> 00:00:03,500\nPrivate read-through wording\n\n003\n00:00:03,200 --> 00:00:04,500\n<i>Credits</i>\n"),
 (sort, "retain-translation-order-when-two-cues-start-together", "equal-starts.srt", "Sort cues", {}, "007\n00:00:01,000 --> 00:00:02,050\nOpening\n\n08\n00:00:02,000 --> 00:00:03,000\nతెలుగు\n\n04\n00:00:02,000 --> 00:00:02,750\nEnglish\n"),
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
            if "private-b15-media" in content or "Private read-through wording" in content or (req.method not in {"GET","OPTIONS","HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request",record)
        for slug,guide,filename,action,fields,expected in cases:
            path,guide_path = "/utilities/"+slug,"/utilities/guides/"+guide
            assert page.goto(origin+guide_path,timeout=30000).status==200
            with page.expect_download() as dl:
                page.locator(f'a[download][href="/samples/media-timeline/{filename}"]').click()
            payload = {"name":"private-b15-media-"+filename,"mimeType":"application/x-subrip" if slug==sort else "audio/wav","buffer":Path(dl.value.path()).read_bytes()}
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
                page.get_by_role("button",name="Download SRT" if slug==sort else "Download WAV",exact=True).click()
            raw=Path(dl.value.path()).read_bytes()
            if slug==sort:
                assert raw.decode()==expected,(slug,raw)
            else:
                with wave.open(io.BytesIO(raw),"rb") as wav:
                    assert (wav.getsampwidth(),wav.getframerate())==(2,8000)
                    assert wav.getnchannels()==expected[0]
                    pcm=wav.readframes(wav.getnframes())
                assert list(struct.unpack("<"+"h"*(len(pcm)//2),pcm))==expected[1],(slug,pcm)
            if slug==silence:
                position=page.get_by_role("spinbutton",name="Insert before frame",exact=True)
                position.fill("100")
                expect(output).to_have_value("")
                run.click()
                expect(page.get_by_role("alert")).to_contain_text("Choose a position")
                position.fill(fields["Insert before frame"])
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            inputs.last.set_input_files({**payload,"buffer":b"broken"})
            expect(output).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            try_sample.click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        print(f"PASS {width}px: six media timeline workflows, exact downloads, local error recovery, no observed input egress.")
        ctx.close()
    browser.close()
