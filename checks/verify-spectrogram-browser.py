"""Serve the production worker build and run this against its origin."""
import io
import math
import os
import struct
import sys
import wave
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
def stereo_wave():
    output = io.BytesIO()
    with wave.open(output, "wb") as stream:
        stream.setparams((2, 2, 8192, 0, "NONE", "not compressed"))
        stream.writeframes(b"".join(struct.pack("<hh", 0, round(19000 * math.sin(2 * math.pi * 1024 * i / 8192))) for i in range(8192)))
    return output.getvalue()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    try:
        for width in (1366, 360):
            page = browser.new_page(viewport={"width": width, "height": 820}, is_mobile=width < 500, has_touch=width < 500, accept_downloads=True)
            response = page.goto(origin + "/media", wait_until="domcontentloaded")
            assert response and response.ok
            page.get_by_role("link", name="WAV spectrogram").click()
            page.wait_for_load_state("networkidle")
            expect(page.get_by_role("heading", name="WAV spectrogram", exact=True)).to_be_visible()
            page.get_by_role("button", name="Try sample").click()
            graph = page.get_by_role("img", name="Spectrogram for Sample tones.wav", exact=False)
            expect(graph).to_be_visible()
            expect(page.locator(".spectrogram-result")).to_contain_text("3.00 s")
            expect(page.locator(".spectrogram-explore")).to_contain_text("Strongest non-DC bin: 438 Hz")
            page.get_by_label("Inspect a time window").press("End")
            expect(page.locator(".spectrogram-explore")).to_contain_text("1,961 Hz")
            assert page.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1")
            with page.expect_download() as event:
                page.get_by_role("button", name="Download PNG").click()
            assert event.value.suggested_filename == "pdf-studio-spectrogram.png"
            with Image.open(event.value.path()) as png:
                assert png.size == (1110, 482)
                assert max(png.getpixel((185, y))[0] for y in range(398, 406)) > 150
            picker = page.locator('input[type="file"]')
            picker.set_input_files({"name": "not-a-wav.wav", "mimeType": "audio/wav", "buffer": b"not audio"})
            expect(page.get_by_role("alert")).to_contain_text("PCM16 WAV")
            expect(graph).to_have_count(0)
            picker.set_input_files({"name": "right-only.wav", "mimeType": "audio/wav", "buffer": stereo_wave()})
            expect(page.get_by_role("status")).to_have_text("Spectrogram ready.")
            page.get_by_role("combobox", name="Channel").select_option("right")
            page.get_by_role("combobox", name="Window size").select_option("4096")
            expect(page.locator(".spectrogram-result")).to_have_count(0)
            page.get_by_role("button", name="Analyze WAV").click()
            expect(page.get_by_role("status")).to_have_text("Spectrogram ready.")
            expect(page.locator(".spectrogram-result")).to_contain_text("1.00 s")
            page.get_by_role("button", name="Clear").click()
            expect(page.get_by_role("button", name="Analyze WAV")).to_be_disabled()
            page.close()
    finally:
        browser.close()
print("PASS desktop and phone: Media link, worker-rendered sample, PNG contents, stereo reanalysis, invalid input, no overflow")
