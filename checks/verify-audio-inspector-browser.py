"""Verify the Audio Inspector from the media catalogue through a downloaded JSON report."""
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
with TemporaryDirectory() as directory, sync_playwright() as pw:
    wav=Path(directory)/"take.wav"
    mp3=Path(directory)/"preview.mp3"
    ffmpeg=["ffmpeg","-v","error","-f","lavfi","-i","sine=frequency=440:sample_rate=48000","-t","1","-metadata","title=Take Three"]
    def block(kind,payload):
        return kind+struct.pack("<I",len(payload))+payload+b"\0"*(len(payload)%2)
    body=b"WAVE"+block(b"fmt ",struct.pack("<HHIIHH",1,2,48000,288000,6,24))
    body+=block(b"LIST",b"INFO"+block(b"INAM",b"Take Three\0"))+block(b"data",bytes(288000))
    wav.write_bytes(b"RIFF"+struct.pack("<I",len(body))+body)
    subprocess.run(ffmpeg+["-c:a","libmp3lame","-b:a","128k","-id3v2_version","3",str(mp3)],check=True)
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(accept_downloads=True,viewport={"width":width,"height":820},has_touch=width==360,is_mobile=width==360)
        assert page.goto(origin+"/media").status==200
        page.wait_for_load_state("networkidle")
        page.get_by_role("link",name="Audio Inspector",exact=False).click()
        expect(page.get_by_role("heading",name="Audio Inspector",exact=True)).to_be_visible()
        page.wait_for_load_state("networkidle")
        chooser=page.locator("input[type=file]")
        with page.expect_file_chooser() as event:
            page.get_by_role("button",name="Choose WAV or MP3",exact=False).click()
        event.value.set_files(wav)
        expect(page.get_by_text("Report ready.")).to_be_visible()
        expect(page.get_by_text("2304.0 kbps",exact=True)).to_be_visible()
        expect(page.get_by_text("Take Three",exact=True)).to_be_visible()
        def download():
            with page.expect_download() as result:
                page.get_by_role("button",name="Download JSON report").click()
            assert result.value.suggested_filename=="pdf-studio-audio-report.json"
            return json.loads(Path(result.value.path()).read_text())
        report=download()
        assert (report["format"],report["sampleRate"],report["channels"],report["bitDepth"],report["duration"])==("WAV",48000,2,24,1)
        assert report["tags"]["Title"]=="Take Three"
        chooser.set_input_files(mp3)
        expect(page.get_by_text("Average audio bitrate")).to_be_visible()
        report=download()
        assert report["format"]=="MP3" and report["tags"]["Title"]=="Take Three" and abs(report["bitrate"]-128000)<1000 and 1<=report["duration"]<1.1
        chooser.set_input_files({"name":"bad.wav","mimeType":"audio/wav","buffer":b"bad"})
        expect(page.get_by_role("alert")).to_be_visible()
        expect(page.get_by_role("button",name="Download JSON report")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        for slug in ("check-wav-export-settings","check-mp3-tags-and-bitrate"):
            assert page.request.get(origin+"/media/guides/"+slug).status==200
        page.close()
        print(f"PASS: {width}px WAV and MP3 reports, tags and exact fields, error, guides and no overflow")
