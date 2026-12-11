"""Verify media delivery and SRT speaker review on a built Worker."""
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
resample, compare, speakers = "wav-sample-rate-converter", "wav-pcm-compare", "srt-speaker-label-inventory"
cases = [
    (resample, "resample-stereo-to-a-smaller-rate-without-speeding-it-up", ["stereo-48k.wav"], "Resample WAV", "24000"),
    (resample, "match-a-mono-delivery-rate-by-interpolating-new-samples", ["mono-8k.wav"], "Resample WAV", "16000"),
    (compare, "verify-two-wav-exports-after-removing-container-notes", ["mono-8k.wav", "mono-8k-tagged.wav"], "Compare PCM", None),
    (compare, "find-a-stereo-edit-and-extra-tail-in-an-export", ["stereo-48k.wav", "stereo-48k-alt.wav"], "Compare PCM", None),
    (speakers, "find-missing-interview-speaker-labels-before-review", ["interview-labels.srt"], "Inventory speaker labels", None),
    (speakers, "inventory-uppercase-role-labels-in-a-bilingual-caption-file", ["workshop-labels.srt"], "Inventory speaker labels", None),
]

def pcm(data):
    with wave.open(io.BytesIO(data)) as wav:
        channels = wav.getnchannels()
        return wav.getframerate(), channels, list(struct.iter_unpack("<" + "h" * channels, wav.readframes(wav.getnframes())))

def verify(case, data):
    if case == 0:
        assert pcm(data) == (24000, 2, [(80*i-9580, 5990-40*i) for i in range(240)])
    elif case == 1:
        assert pcm(data) == (16000, 1, [(min(i, 158)*100-8000,) for i in range(160)])
    else:
        report = json.loads(data)
        if case == 2:
            assert report["samePcm"] and report["sharedFrames"] == 80 and report["firstChangedFrame"] is None
        elif case == 3:
            assert not report["samePcm"] and report["firstChangedFrame"] == 17 and report["unpairedTailFrames"] == 20
            assert report["channels"][1]["maxAbsoluteDelta"] == 300
        elif case == 4:
            assert report["labels"] == [{"label": "HOST", "cues": 2, "lines": 2, "firstCue": "1"}, {"label": "GUEST", "cues": 1, "lines": 1, "firstCue": "2"}]
            assert report["unlabelledCueIds"] == ["3"] and report["multipleLabelCueIds"] == ["2"]
            assert "One question" not in data.decode()
        else:
            assert report["labels"] == [{"label": "ÉDITRICE", "cues": 1, "lines": 2, "firstCue": "5"}, {"label": "INTERPRÈTE", "cues": 1, "lines": 1, "firstCue": "8"}]
            assert report["unlabelledCueIds"] == ["12"] and not report["multipleLabelCueIds"]
            assert "తెలుగు" not in data.decode()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=width == 360, has_touch=width == 360)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"), lambda route: route.abort())
        page = ctx.new_page()
        leaks = []
        def observe(req):
            if req.method in {"GET", "OPTIONS", "HEAD"}:
                payload = req.url
            else:
                payload = req.url + "\n" + (req.post_data or "")
                if not req.url.endswith("/api/analytics"):
                    leaks.append(req.url)
            if any(marker in payload for marker in ("private-b10-media", "Commençons", "One question")):
                leaks.append(req.url)
        page.on("request", observe)
        for idx, (slug, guide, files, action, rate) in enumerate(cases):
            gpath, tpath = "/utilities/guides/" + guide, "/utilities/" + slug
            assert page.goto(origin + gpath).status == 200
            chooser_data = []
            for k, name in enumerate(files):
                with page.expect_download() as event:
                    page.locator(f'a[download][href="/samples/media-delivery/{name}"]').click()
                chooser_data.append({"name": f"private-b10-media-{k}-{name}", "mimeType": "audio/wav" if name.endswith(".wav") else "application/x-subrip", "buffer": Path(event.value.path()).read_bytes()})
            page.locator(f'main a[href="{tpath}"]').first.click()
            page.wait_for_url(origin + tpath)
            expect(page.locator(f'main a[href="{gpath}"]').first).to_be_visible()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(page.get_by_role("textbox",name="Result",exact=True)).not_to_have_value("")
            picker = page.locator('input[type="file"]')
            picker.set_input_files(chooser_data)
            if rate:
                page.get_by_label("Output sample rate (Hz)").select_option(rate)
            process = page.get_by_role("button", name=action, exact=True)
            process.click()
            result = page.get_by_role("textbox", name="Result", exact=True)
            expect(result).not_to_have_value("")
            with page.expect_download() as event:
                page.get_by_role("button", name="Download WAV" if rate else "Download JSON report", exact=True).click()
            verify(idx, Path(event.value.path()).read_bytes())
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            picker.set_input_files([{**d, "buffer": b"broken"} for d in chooser_data])
            expect(result).to_have_value("")
            process.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(result).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks, leaks
        print(f"PASS {width}px: six media guide downloads, independent WAV/JSON outputs, recovery, no private requests.")
        ctx.close()
    browser.close()
