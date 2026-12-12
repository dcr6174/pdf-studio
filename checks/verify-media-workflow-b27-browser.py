"""Verify six real Batch 27 media guide flows on the integrated Worker."""
import io
import json
import os
import struct
import sys
import wave
import zipfile
from pathlib import Path
from urllib.parse import unquote

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
cases = json.loads(Path(__file__).with_name("media-workflow-b27-cases.json").read_text())
runs = {
    "wav-match-reference-rms": "Match reference level",
    "wav-difference-monitor": "Make difference WAV",
    "srt-split-at-cut": "Split into two SRTs",
}
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=width == 360, has_touch=width == 360)
        page = ctx.new_page()
        leaks = []

        def record(req):
            url = unquote(req.url + (req.post_data or ""))
            if "private-b27-media" in url or "PrivateB27Caption" in url or (
                req.method not in {"GET", "OPTIONS", "HEAD"} and not req.url.endswith("/api/analytics")
            ):
                leaks.append(req.url)

        page.on("request", record)
        for c in cases:
            tool = c["tool"]
            is_srt = "parts" in c
            workspace, guide = "/utilities/" + tool, "/utilities/guides/" + c["slug"]
            assert page.goto(origin + guide, timeout=30000).status == 200
            assets = []
            for i, asset in enumerate(c["assets"]):
                with page.expect_download() as staged:
                    page.locator(f'a[download][href="/samples/media-b27/{asset}"]').click()
                assets.append(dict(
                    name=f"private-b27-media-{i}." + ("srt" if is_srt else "wav"),
                    mimeType="application/x-subrip" if is_srt else "audio/wav",
                    buffer=Path(staged.value.path()).read_bytes(),
                ))
            page.locator(f'main a[href="{workspace}"]').first.click()
            page.wait_for_url(origin + workspace)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            pick = page.locator('input[type="file"]').first
            pick.set_input_files(assets)
            if "peak" in c:
                page.get_by_label("Peak ceiling (PCM units)", exact=True).fill(str(c["peak"]))
            if is_srt:
                page.get_by_label("Cut time (ms)", exact=True).fill(str(c["cut"]))
            out = page.get_by_role("textbox", name="Result", exact=True)
            run = page.get_by_role("button", name=runs[tool], exact=True)
            run.click()
            expect(out).not_to_have_value("")
            assert c["summary"] in out.input_value()
            ext = "ZIP" if is_srt else "WAV"
            with page.expect_download() as dl:
                page.get_by_role("button", name=f"Download {ext}", exact=True).click()
            assert dl.value.suggested_filename == "pdf-studio-" + tool + "." + ext.lower()
            blob = Path(dl.value.path()).read_bytes()
            if is_srt:
                with zipfile.ZipFile(io.BytesIO(blob)) as zip_file:
                    assert zip_file.namelist() == ["part-1.srt", "part-2.srt"]
                    assert [zip_file.read(x).decode("utf-8") for x in zip_file.namelist()] == c["parts"]
            else:
                pcm = [x for frame in range(3200) for x in c["pcm"][frame // 20 % 2]]
                with wave.open(io.BytesIO(blob), "rb") as wav:
                    assert (wav.getnchannels(), wav.getframerate(), wav.getsampwidth(), wav.getnframes()) == (len(c["pcm"][0]), 8000, 2, 3200)
                    assert wav.readframes(3200) == struct.pack("<" + "h" * len(pcm), *pcm)
            malformed = [{**assets[0], "buffer": b"PrivateB27Caption malformed"}, *assets[1:]]
            pick.set_input_files(malformed)
            expect(out).to_have_value("")
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(out).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks, leaks
        ctx.close()
        print(f"PASS all six B27 media workflows at {width}px: guide navigation, exact PCM/ZIP downloads, recovery and no observed egress.")
    browser.close()
