"""Exercise real WAV input, exact timings, exported JSON and related guides."""
import io
import json
import os
import struct
import sys
import wave

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
workspace_only = "--workspace-only" in sys.argv
tool_path = "/media/wav-quiet-audit"
guides = [
    "/media/guides/locate-an-interior-wav-pause-in-a-narration-take",
    "/media/guides/review-stereo-room-tone-without-missing-one-active-channel",
]

def external_wav():
    """Independent 44.1 kHz mono fixture with a half-second bounded quiet run."""
    samples = [8192] * 4410 + [15] * 22050 + [-8192] * 4410
    result = io.BytesIO()
    with wave.open(result, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(44100)
        wav.writeframes(struct.pack("<"+"h"*len(samples), *samples))
    return result.getvalue()

def json_download(page):
    with page.expect_download() as event:
        page.get_by_role("button", name="Download JSON report").click()
    result = event.value
    assert result.suggested_filename == "pdf-studio-wav-quiet-ranges.json"
    raw = result.path().read_text()
    assert "private-audio.wav" not in raw and '"samples"' not in raw
    return json.loads(raw)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (360, 1366):
        page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=width == 360, accept_downloads=True)
        writes = []
        page.on("request", lambda request: writes.append(request.url) if request.method not in ["HEAD", "GET"] else None)
        assert page.goto(origin+tool_path).status == 200
        expect(page.get_by_role("button", name="Find quiet passages")).to_be_disabled()
        page.get_by_role("button", name="Narration pause example").click()
        expect(page.get_by_text("1 internal quiet range found.")).to_be_visible()
        expect(page.get_by_role("cell", name="1.0000 s")).to_be_visible()
        first = json_download(page)
        assert first["excludedLeadingFrames"] == first["excludedTrailingFrames"] == 2400
        assert first["ranges"] == [{"startFrame": 8000, "endFrameExclusive": 14400, "durationFrames": 6400,
                                     "startSeconds": 1, "endSeconds": 1.8, "durationSeconds": 0.8}]
        page.get_by_label("Minimum duration (ms)").fill("900")
        expect(page.get_by_role("button", name="Download JSON report")).to_have_count(0)
        page.get_by_role("button", name="Find quiet passages").click()
        expect(page.get_by_text("0 internal quiet ranges found.")).to_be_visible()
        page.get_by_role("button", name="Stereo room-tone example").click()
        expect(page.get_by_role("cell", name="0.5000 s")).to_be_visible()
        assert json_download(page)["ranges"][0]["endFrameExclusive"] == 6400
        page.get_by_label("Quiet threshold (dBFS)").fill("-50")
        page.get_by_role("button", name="Find quiet passages").click()
        expect(page.get_by_text("0 internal quiet ranges found.")).to_be_visible()
        page.locator('input[type="file"]').set_input_files({"name":"private-audio.wav","mimeType":"audio/wav","buffer":external_wav()})
        page.get_by_role("button", name="Find quiet passages").click()
        expect(page.get_by_role("cell", name="0.6000 s")).to_be_visible()
        assert json_download(page)["ranges"] == [{"startFrame":4410,"endFrameExclusive":26460,"durationFrames":22050,
                                                  "startSeconds":0.1,"endSeconds":0.6,"durationSeconds":0.5}]
        page.locator('input[type="file"]').set_input_files({"name":"invalid.wav","mimeType":"audio/wav","buffer":b"x"*44})
        page.get_by_role("button", name="Find quiet passages").click()
        expect(page.get_by_role("alert")).to_have_text("Only little-endian RIFF/WAVE files are supported.")
        expect(page.get_by_role("button", name="Download JSON report")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert writes == [], writes
        if not workspace_only:
            expect(page.locator("link[rel=canonical]")).to_have_attribute("href","https://pdf-studio.in"+tool_path)
            for i, path in enumerate(guides):
                page.get_by_role("navigation", name="Pause finder worked guides").locator(f'a[href="{path}"]').click()
                expect(page.locator("link[rel=canonical]")).to_have_attribute("href","https://pdf-studio.in"+path)
                expect(page.locator(f'article a[href="{guides[1-i]}"]')).to_be_visible()
                page.get_by_role("link", name="Back to WAV Pause Finder").click()
                expect(page.get_by_role("heading", name="WAV Pause Finder")).to_be_visible()
        page.close()
    browser.close()
print("PASS: Chromium mono + stereo samples, threshold and minimum changes, independent 44.1 kHz input, JSON bytes, invalid files and no write requests at mobile and desktop." + ("" if workspace_only else " Both guide routes and reciprocal links passed."))
