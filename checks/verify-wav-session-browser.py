"""Exercise actual production WAV edit routes and both guides for each tool."""
import io
import os
import re
import struct
import sys
import wave
import zipfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
cases = [
    ("wav-overlay-mixer","place-a-quiet-cue-over-a-bed","bed","cue","Mix tracks",(100,50),2800),
    ("wav-overlay-mixer","extend-an-ending-overlay-without-truncating-it","stereo","stereo-cue","Mix tracks",(300,100),5200),
    ("wav-split-at-time","split-a-clip-at-a-handoff-point","bed",None,"Split WAV",(125,),1000),
    ("wav-split-at-time","separate-a-short-stereo-intro-and-main-recording","stereo",None,"Split WAV",(40,),320),
    ("wav-mute-interval","mute-a-noise-event-without-shifting-the-timeline","bed",None,"Mute interval",(100,200),800),
    ("wav-mute-interval","silence-a-stereo-tail-and-retain-the-slot","stereo",None,"Mute interval",(425,500),600),
]

def pcm(data):
    with wave.open(io.BytesIO(data)) as wav:
        frames = wav.readframes(wav.getnframes())
        return wav.getframerate(),wav.getnchannels(),list(struct.unpack("<"+"h"*(len(frames)//2),frames))

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
    for width in (1366,360):
        ctx=browser.new_context(viewport={"width":width,"height":800},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"),lambda r:r.abort())
        page=ctx.new_page()
        leaked=[]
        def inspect(r):
            if "private-091-wave" in r.url+" "+(r.post_data or "") or (r.method not in {"GET","HEAD","OPTIONS"} and not r.url.endswith("/api/analytics")):
                leaked.append(r.url)
        page.on("request",inspect)
        for slug,guide,base,overlay,action,values,frames in cases:
            path="/utilities/"+slug
            guide_path="/utilities/guides/"+guide
            assert page.goto(origin+guide_path).status==200
            assets=[]
            for name in [base]+([overlay] if overlay else []):
                with page.expect_download() as dl:
                    page.locator(f'a[download][href="/samples/wav-session/{name}.wav"]').click()
                assets.append(Path(dl.value.path()).read_bytes())
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(origin+path)
            page.wait_for_load_state("networkidle")
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            input1=page.get_by_label("Base WAV",exact=True) if overlay else page.locator('input[type="file"]')
            input1.set_input_files({"name":"private-091-wave-a.wav","mimeType":"audio/wav","buffer":assets[0]})
            if overlay:
                page.get_by_label("Overlay WAV",exact=True).set_input_files({"name":"private-091-wave-b.wav","mimeType":"audio/wav","buffer":assets[1]})
            for control,number in zip(page.get_by_role("spinbutton").all(),values):
                control.fill(str(number))
            submit=page.get_by_role("button",name=action,exact=True)
            submit.click()
            output=page.get_by_role("textbox",name="Result",exact=True)
            expect(output).to_have_value(re.compile(r"\b"+str(frames)+r" frames\b"))
            label="Download ZIP" if slug=="wav-split-at-time" else "Download WAV"
            with page.expect_download() as dl:
                page.get_by_role("button",name=label,exact=True).click()
            data=Path(dl.value.path()).read_bytes()
            rate,channels,samples=pcm(assets[0])
            if overlay:
                assert pcm(data)[:2]==(rate,channels)
                added=pcm(assets[1])[2]
                skip=round(rate*values[0]/1000)*channels
                expected=[]
                for i in range(frames*channels):
                    a=samples[i] if i<len(samples) else 0
                    b=added[i-skip] if 0<=i-skip<len(added) else 0
                    expected.append(max(-32768,min(32767,a+(b*values[1]+50)//100)))
                assert pcm(data)[2]==expected
            elif slug=="wav-split-at-time":
                with zipfile.ZipFile(io.BytesIO(data)) as archive:
                    assert archive.testzip() is None
                    assert pcm(archive.read("pdf-studio-part-01.wav"))==(rate,channels,samples[:frames*channels])
                    assert pcm(archive.read("pdf-studio-part-02.wav"))==(rate,channels,samples[frames*channels:])
            else:
                start,end=(round(rate*value/1000)*channels for value in values)
                samples[start:end]=[0]*(end-start)
                assert pcm(data)==(rate,channels,samples)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            input1.set_input_files({"name":"invalid.wav","mimeType":"audio/wav","buffer":b"not audio"})
            expect(output).to_have_value("")
            submit.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button",name="Try sample",exact=True).click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaked,leaked
        print(f"PASS {width}px: six diagnostic edits using real guide assets, independent WAV/ZIP oracle, invalid/recovery and private files.")
        ctx.close()
    browser.close()
