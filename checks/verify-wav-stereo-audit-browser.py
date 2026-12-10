"""Validate local file input and both downloadable worked examples."""
import io
import json
import math
import os
from pathlib import Path
import struct
import sys
import wave
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
def fixture(samples,channels):
    payload=io.BytesIO()
    with wave.open(payload,"wb") as wav:
        wav.setparams((channels,2,8000,len(samples)//channels,"NONE","not compressed"))
        wav.writeframes(struct.pack("<"+"h"*len(samples),*samples))
    return {"name":"recording.wav","mimeType":"audio/wav","buffer":payload.getvalue()}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(accept_downloads=True,viewport={"width":width,"height":820},has_touch=width==360,is_mobile=width==360)
        assert page.goto(origin+"/media").ok
        page.wait_for_load_state("networkidle")
        page.get_by_role("link",name="WAV Stereo & Mono Check",exact=False).click()
        expect(page.get_by_role("heading",name="WAV Stereo & Mono Check",exact=True)).to_be_visible()
        page.wait_for_load_state("networkidle")
        def report():
            expect(page.get_by_text("Stereo report ready.")).to_be_visible()
            with page.expect_download() as download:
                page.get_by_role("button",name="Download JSON report").click()
            assert download.value.suggested_filename=="pdf-studio-wav-stereo-audit.json"
            return json.loads(Path(download.value.path()).read_text())
        with page.expect_file_chooser() as choose:
            page.get_by_role("button",name="Choose a stereo WAV",exact=False).click()
        choose.value.set_files(fixture([8192,8192,-8192,-8192],2))
        first=report()
        assert first["correlation"]==1 and first["monoChangeDb"]==0 and first["frames"]==2
        assert "fileName" not in first and "samples" not in first
        page.get_by_role("button",name="Opposite polarity example").click()
        cancel=report()
        assert cancel["correlation"]==-1 and cancel["monoRmsDbfs"] is None and cancel["foldState"]=="complete-cancellation"
        page.get_by_role("button",name="One active channel example").click()
        balance=report()
        assert balance["correlation"] is None and balance["rightRmsDbfs"] is None and math.isclose(balance["monoChangeDb"],10*math.log10(.5))
        page.locator("input[type=file]").set_input_files(fixture([8192,-8192],1))
        expect(page.get_by_role("alert")).to_contain_text("stereo PCM16")
        expect(page.get_by_role("button",name="Download JSON report")).to_have_count(0)
        for slug in ("find-inverted-stereo-microphone-in-mono","compare-one-sided-wav-level-in-mono"):
            assert page.request.get(origin+"/media/guides/"+slug).ok
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        print(f"PASS: {width}px stereo WAV upload, both worked samples, downloadable exact metrics, mono rejection and guide routes",flush=True)
