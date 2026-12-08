"""Run against a served production build: python checks/verify-audio-ui-browser.py [origin]."""
import os
import sys
import wave
from playwright.sync_api import expect, sync_playwright

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8787").rstrip("/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    try:
        for width, height in [(1366, 768), (375, 812)]:
            page = browser.new_page(viewport={"width": width, "height": height}, accept_downloads=True)
            response = page.goto(origin + "/media/wav-repeat")
            assert response and response.ok
            policy = response.headers.get("content-security-policy", "")
            assert "media-src 'self' blob:" in policy, "Use the production security headers"
            page.get_by_role("button", name="Try sample").click()
            expect(page.get_by_text("Example stereo.wav", exact=False)).to_be_visible()
            expect(page.get_by_role("img", name="Audio waveform preview")).to_have_count(1)
            original = page.locator('audio[aria-label="Original audio"]')
            expect(original).to_be_visible()
            page.wait_for_function("() => document.querySelector('audio').readyState >= 2")
            assert abs(original.evaluate("(a) => a.duration") - 2) < .02
            original.evaluate("(a) => a.play()")
            page.wait_for_function("() => document.querySelector('audio').currentTime > 0.1")
            original.evaluate("(a) => a.pause()")
            page.get_by_role("button", name="Process audio").click()
            result = page.locator('audio[aria-label="Processed audio"]')
            expect(result).to_be_visible(timeout=30000)
            page.wait_for_function("() => document.querySelectorAll('audio')[1]?.readyState >= 2")
            assert abs(result.evaluate("(a) => a.duration") - 4) < .02
            with page.expect_download() as dl:
                page.get_by_role("link", name="Download WAV", exact=True).click()
            with wave.open(str(dl.value.path()), "rb") as wav:
                assert wav.getnchannels() == 2
                assert wav.getframerate() == 16000
                assert wav.getnframes() == 64000
            page.get_by_role("button", name="Try sample").click()
            expect(result).to_have_count(0)
            page.wait_for_function("() => document.querySelector('audio').readyState >= 2")
            page.close()
    finally:
        browser.close()
print("PASS: desktop and mobile sample playback, worker result, real WAV download and sample reload.")
