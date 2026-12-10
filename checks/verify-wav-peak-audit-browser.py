"""Exercise the catalog, WAV upload and per-channel JSON exports."""
import io
import json
import os
from pathlib import Path
import struct
import sys
import wave
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
payload=io.BytesIO()
with wave.open(payload,"wb") as wav:
    wav.setparams((2,2,8000,5,"NONE","not compressed"))
    wav.writeframes(struct.pack("<10h",0,0,32767,-16384,32767,-32768,-32768,0,0,-32768))

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(accept_downloads=True,viewport={"width":width,"height":820},has_touch=width==360,is_mobile=width==360)
        assert page.goto(origin+"/media").ok
        page.wait_for_load_state("networkidle")
        page.get_by_role("link",name="WAV Peak & Clipping Audit",exact=False).click()
        expect(page.get_by_role("heading",name="WAV Peak & Clipping Audit",exact=True)).to_be_visible()
        page.wait_for_load_state("networkidle")
        page.get_by_role("button", name="Mono rail example").click()
        expect(page.get_by_role("heading", name="Mono channel")).to_be_visible()
        expect(page.get_by_text("0.000250 s", exact=True)).to_be_visible()
        page.get_by_role("button", name="Stereo channel example").click()
        expect(page.get_by_role("heading", name="Right channel")).to_be_visible()
        expect(page.get_by_text("-6.02 dBFS", exact=True).first).to_be_visible()
        with page.expect_file_chooser() as chooser:
            page.get_by_role("button",name="Choose a WAV file",exact=False).click()
        chooser.value.set_files({"name":"stereo.wav","mimeType":"audio/wav","buffer":payload.getvalue()})
        expect(page.get_by_text("Audit ready.")).to_be_visible()
        expect(page.get_by_role("heading",name="Right channel")).to_be_visible()
        with page.expect_download() as result:
            page.get_by_role("button",name="Download JSON report").click()
        assert result.value.suggested_filename=="pdf-studio-wav-peak-audit.json"
        report=json.loads(Path(result.value.path()).read_text())
        assert report["sampleRate"]==8000 and report["frames"]==5 and "fileName" not in report
        left,right=report["channels"]
        assert [left["railSamples"],left["railRuns"],left["longestRunSamples"],left["firstRailSeconds"]]==[3,2,2,.000125]
        assert [right["railSamples"],right["railRuns"],right["longestRunSamples"],right["firstRailSeconds"]]==[2,2,1,.00025]
        page.locator("input[type=file]").set_input_files({"name":"bad.wav","mimeType":"audio/wav","buffer":b"bad"})
        expect(page.get_by_role("alert")).to_be_visible()
        expect(page.get_by_role("button",name="Download JSON report")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        for slug in ("locate-overloaded-wav-microphone","compare-left-right-wav-peak-headroom"):
            assert page.request.get(origin+"/media/guides/"+slug).ok
        print(f"PASS: {width}px audit, exact stereo JSON, rejected malformed input and both guides",flush=True)
