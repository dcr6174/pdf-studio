"""Verify the six batch 26 audio, subtitle and timer guide workflows."""
import io
import json
import os
import struct
import sys
import wave
from pathlib import Path
from urllib.parse import unquote

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
cases = json.loads(Path(__file__).with_name("media-workflow-b26-cases.json").read_text())
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=width == 360, has_touch=width == 360)
        page = ctx.new_page()
        clock_installed = False
        leaks = []
        def record(req):
            data = unquote(req.url + (req.post_data or ""))
            if "private-b26-media" in data or "PrivateB26Caption" in data or (
                req.method not in {"GET", "OPTIONS", "HEAD"} and not req.url.endswith("/api/analytics")
            ):
                leaks.append(req.url)
        page.on("request", record)
        for c in cases:
            tool = c["tool"]
            workspace = "/utilities/" + tool
            guide = "/utilities/guides/" + c["slug"]
            assert page.goto(origin + guide, timeout=30000).status == 200
            inputs = []
            for asset in c.get("assets", []):
                with page.expect_download() as dl:
                    page.locator(f'a[download][href="/samples/media-b26/{asset}"]').click()
                inputs.append(Path(dl.value.path()).read_bytes())
            page.locator(f'main a[href="{workspace}"]').first.click()
            page.wait_for_url(origin + workspace)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            if tool == "pomodoro-timer":
                if not clock_installed:
                    page.clock.install()
                    clock_installed = True
                for label, value in zip(("Focus (minutes)", "Short break (minutes)", "Long break (minutes)", "Focus rounds before long break"), c["settings"]):
                    page.get_by_label(label, exact=True).fill(str(value))
                page.get_by_role("button", name="Apply settings", exact=True).click()
                timer = page.get_by_role("timer")
                status = page.get_by_role("status").filter(has_text="focus session(s)")
                expect(timer).to_have_text(c["start"])
                start = page.get_by_role("button", name="Start", exact=True)
                start.click()
                expect(status).to_contain_text("Running")
                if "pause" in c:
                    page.clock.fast_forward(c["pause"] * 60000)
                    page.get_by_role("button", name="Pause", exact=True).click()
                    expect(timer).to_have_text(c["remaining"])
                    page.clock.fast_forward(90000)
                    expect(timer).to_have_text(c["remaining"])
                    start.click()
                    page.clock.fast_forward(18 * 60000 + 200)
                    expect(status).to_contain_text("Short break")
                else:
                    for i in range(4):
                        page.clock.fast_forward(40 * 60000 + 200)
                        expect(status).to_contain_text(f"{i+1} focus session(s)")
                        if i < 3:
                            expect(timer).to_have_text(c["short"])
                            start.click()
                            page.clock.fast_forward(8 * 60000 + 200)
                            expect(timer).to_have_text(c["start"])
                            start.click()
                    expect(status).to_contain_text("Long break")
                expect(timer).to_have_text(c["next"])
                expect(status).to_contain_text("Ready or paused")
                page.get_by_role("button", name="Reset", exact=True).click()
                expect(timer).to_have_text(c["start"])
                expect(status).to_contain_text("0 focus session(s)")
                page.get_by_label("Focus (minutes)", exact=True).fill("0")
                page.get_by_role("button", name="Apply settings", exact=True).click()
                expect(page.get_by_role("alert")).to_contain_text("Focus minutes")
                continue
            if tool == "wav-shorten-pauses":
                pick = page.locator('input[type="file"]').first
                payload = dict(name="private-b26-media.wav", mimeType="audio/wav", buffer=inputs[0])
                pick.set_input_files(payload)
                for label, value in zip(("Quiet threshold (PCM units)", "Minimum pause (ms)", "Keep per pause (ms)"), c["settings"]):
                    page.get_by_label(label, exact=True).fill(str(value))
                ext, verb = "WAV", "Shorten internal pauses"
            else:
                pick = page.get_by_label("Bottom subtitle track", exact=True)
                top = dict(name="private-b26-media-top.srt", mimeType="application/x-subrip", buffer=inputs[0])
                payload = dict(name="private-b26-media-bottom.srt", mimeType="application/x-subrip", buffer=inputs[1])
                page.get_by_label("Top subtitle track", exact=True).set_input_files(top)
                pick.set_input_files(payload)
                ext, verb = "SRT", "Stack subtitle tracks"
            out = page.get_by_role("textbox", name="Result", exact=True)
            run = page.get_by_role("button", name=verb, exact=True)
            run.click()
            expect(out).not_to_have_value("")
            with page.expect_download() as dl:
                page.get_by_role("button", name=f"Download {ext}", exact=True).click()
            outbytes = Path(dl.value.path()).read_bytes()
            assert dl.value.suggested_filename == "pdf-studio-" + tool + "." + ext.lower()
            if ext == "WAV":
                expected = [sample for n, frame in c["outputRuns"] for _ in range(n) for sample in frame]
                with wave.open(io.BytesIO(outbytes), "rb") as wav:
                    assert (wav.getnchannels(), wav.getframerate(), wav.getsampwidth()) == (len(c["outputRuns"][0][1]), 8000, 2)
                    assert wav.readframes(wav.getnframes()) == struct.pack("<"+"h"*len(expected), *expected)
            else:
                assert outbytes.decode() == c["output"]
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            pick.set_input_files({**payload, "buffer": b"PrivateB26Caption malformed"})
            expect(out).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(out).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks, leaks
        ctx.close()
        print(f"PASS B26 media/timer guide flows at {width}px: native downloads, clocks, validation and no observed egress.")
    browser.close()
