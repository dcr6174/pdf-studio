"""Verify the exact six media preflight guide examples through a built Worker."""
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
bias = "wav-dc-bias-report"
matrix = "wav-mid-side-matrix"
wrap = "srt-line-wrap"
cases = [
    (bias, "check-whether-a-mono-reference-is-centered-before-delivery", "voice-center.wav", "Measure bias", None, "Download JSON report"),
    (bias, "compare-opposite-stereo-bias-before-checking-a-recording-interface", "stereo-interface.wav", "Measure bias", None, "Download JSON report"),
    (matrix, "prepare-summed-mid-and-difference-side-tracks-from-a-room-recording", "stereo-room.wav", "Convert channels", "Left/right → Mid/side", "Download WAV"),
    (matrix, "decode-a-matrix-capture-and-check-overload-before-delivery", "matrix-capture.wav", "Convert channels", "Mid/side → Left/right", "Download WAV"),
    (wrap, "wrap-a-long-interview-caption-without-changing-speaker-lines", "interview.srt", "Wrap caption lines", 24, "Download SRT"),
    (wrap, "check-emoji-word-boundaries-and-preserve-styled-subtitle-lines", "bilingual.srt", "Wrap caption lines", 13, "Download SRT"),
]
outputs = [
    {"sampleRate": 8000, "frames": 4, "stats": [{"channel": "Mono", "mean": 0, "percentFullScale": 0}]},
    {"sampleRate": 16000, "frames": 4, "stats": [{"channel": "Left", "mean": 8192, "percentFullScale": 25}, {"channel": "Right", "mean": -4096, "percentFullScale": -12.5}]},
    [(4000, 2000), (1000, 0), (-4000, -2000), (1001, 1)],
    [(6500, 3500), (-3500, -6500), (32767, 16000), (-250, 250)],
    "003\n00:00:01,080 --> 00:00:04,123\nWait near the station\nuntil the lights switch\noff.\n\n010\n00:00:04,300 --> 00:00:07,400\n- We can wait.\n- It is getting dark.\n",
    "11\n00:00:00,250 --> 00:00:02,500\nCafé 👩🏽‍💻 notes\nmade simple.\n\n12\n00:00:03,000 --> 00:00:03,900\n<i>Music continues under the dialogue.</i>\n\n15\n00:00:07,000 --> 00:00:09,000\nMeet at\nAntidisestablishmentarianism\ntoday.\n",
]

def verify(index, raw):
    if index < 2:
        actual = json.loads(raw)
    elif index < 4:
        with wave.open(io.BytesIO(raw)) as wav:
            assert (wav.getnchannels(), wav.getsampwidth(), wav.getframerate(), wav.getnframes()) == (2, 2, 16000, 4)
            actual = list(struct.iter_unpack("<hh", wav.readframes(4)))
    else:
        actual = raw.decode("utf-8")
    assert actual == outputs[index], actual

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=width==360, has_touch=width==360)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"), lambda route: route.abort())
        page = ctx.new_page()
        leaks = []
        def record(req):
            ident = req.url + (req.post_data or "")
            if any(s in ident for s in ("private-b12-media", "Wait near the station", "Music continues under the dialogue")) or (req.method not in {"GET", "OPTIONS", "HEAD"} and not req.url.endswith("/api/analytics")):
                leaks.append(req.url)
        page.on("request", record)
        for index, (slug, guide, filename, action, value, downloader) in enumerate(cases):
            path, guide_path, sample = "/utilities/" + slug, "/utilities/guides/" + guide, "/samples/media-preflight/" + filename
            assert page.goto(origin + guide_path).status == 200
            with page.expect_download() as dl:
                page.locator(f'a[download][href="{sample}"]').click()
            payload = {"name": "private-b12-media-" + filename, "mimeType": "application/x-subrip" if slug == wrap else "audio/wav", "buffer": Path(dl.value.path()).read_bytes()}
            page.locator(f'main a[href="{path}"]').first.click()
            page.wait_for_url(origin + path)
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            result = page.get_by_role("textbox", name="Result", exact=True)
            sample_button = page.get_by_role("button", name="Try sample", exact=True)
            sample_button.click()
            expect(result).not_to_have_value("")
            chooser = page.locator('input[type="file"]')
            chooser.set_input_files(payload)
            if slug == wrap:
                page.get_by_role("spinbutton", name="Target characters per line").fill(str(value))
            elif slug == matrix:
                page.get_by_role("combobox", name="Matrix direction").select_option(label=value)
            run = page.get_by_role("button", name=action, exact=True)
            run.click()
            expect(result).not_to_have_value("")
            with page.expect_download() as dl:
                page.get_by_role("button", name=downloader, exact=True).click()
            verify(index, Path(dl.value.path()).read_bytes())
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            chooser.set_input_files({**payload, "buffer": b"broken"})
            expect(result).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            sample_button.click()
            expect(result).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks, leaks
        print(f"PASS: six media guide examples at {width}px, exact WAV/SRT/JSON downloads, private inputs, error and recovery.")
        ctx.close()
    browser.close()
