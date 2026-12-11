"""Check real guide downloads and exact browser-generated PCM on desktop and phone."""
import io
import os
import re
import struct
import sys
import wave
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
cases = [
    ("wav-stereo-pair-builder", "keep-two-microphones-on-separate-stereo-channels", ("mic-left", "mic-right"), "Build stereo WAV", None, ()),
    ("wav-stereo-pair-builder", "leave-quiet-at-the-end-of-a-shorter-mono-stem", ("short-stem", "long-stem"), "Build stereo WAV", None, ()),
    ("wav-channel-delay", "align-stereo-clicks-using-a-known-left-offset", ("marker-stereo",), "Delay channel", "Left", (3,)),
    ("wav-channel-delay", "shift-only-the-right-channel-in-a-fixed-length-test-clip", ("right-cue",), "Delay channel", "Right", (20,)),
    ("wav-quiet-block-attenuator", "reduce-a-quiet-microphone-bed-without-cutting-time", ("quiet-bed",), "Attenuate quiet blocks", None, (-30, 20, 12)),
    ("wav-quiet-block-attenuator", "keep-an-audible-stereo-channel-from-being-gated", ("linked-stereo",), "Attenuate quiet blocks", None, (-30, 10, 6)),
]

def pcm(data):
    with wave.open(io.BytesIO(data)) as audio:
        payload = audio.readframes(audio.getnframes())
        channels = audio.getnchannels()
        return audio.getframerate(), channels, list(struct.iter_unpack("<" + "h" * channels, payload))

def expected(index):
    if index == 0:
        return 2, [(80*i-6400, 3200-40*i) for i in range(160)]
    if index == 1:
        return 2, [((2000*(-1)**i) if i < 160 else 0, 6000*(-1)**i) for i in range(240)]
    if index == 2:
        return 2, [(20000, 20000) if i == 9 else (0, 0) for i in range(80)]
    if index == 3:
        return 2, [(10000, -12000) if i == 35 else (0, 0) for i in range(100)]
    if index == 4:
        return 1, [((-1)**(i+1)*(75 if i < 160 else 12000),) for i in range(320)]
    return 2, [(400, 3000) if i < 80 else (200, 301) for i in range(130)]

with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={"width": width, "height": 800}, has_touch=width == 360, is_mobile=width == 360)
        ctx.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"), lambda route: route.abort())
        page = ctx.new_page()
        leaked = []
        def inspect(request):
            if "private-b09-wave" in request.url + (request.post_data or "") or (request.method not in {"GET", "HEAD", "OPTIONS"} and not request.url.endswith("/api/analytics")):
                leaked.append(request.url)
        page.on("request", inspect)
        for i, (slug, guide, assets, action, side, settings) in enumerate(cases):
            guide_path, tool_path = "/utilities/guides/" + guide, "/utilities/" + slug
            assert page.goto(origin + guide_path).status == 200
            buffers = []
            for name in assets:
                with page.expect_download() as event:
                    page.locator(f'a[download][href="/samples/wav-channel-workflows/{name}.wav"]').click()
                buffers.append(Path(event.value.path()).read_bytes())
            page.locator(f'main a[href="{tool_path}"]').first.click()
            page.wait_for_url(origin + tool_path)
            expect(page.locator(f'main a[href="{guide_path}"]').first).to_be_visible()
            first = page.get_by_label("Left mono WAV", exact=True) if len(buffers) == 2 else page.locator('input[type="file"]')
            first.set_input_files({"name": "private-b09-wave-a.wav", "mimeType": "audio/wav", "buffer": buffers[0]})
            if len(buffers) == 2:
                page.get_by_label("Right mono WAV", exact=True).set_input_files({"name": "private-b09-wave-b.wav", "mimeType": "audio/wav", "buffer": buffers[1]})
            if side:
                page.get_by_label("Channel to delay").select_option(side)
            for control, number in zip(page.get_by_role("spinbutton").all(), settings):
                control.fill(str(number))
            submit = page.get_by_role("button", name=action, exact=True)
            submit.click()
            result = page.get_by_role("textbox", name="Result", exact=True)
            expect(result).not_to_have_value("")
            with page.expect_download() as event:
                page.get_by_role("button", name="Download WAV", exact=True).click()
            assert pcm(Path(event.value.path()).read_bytes()) == (8000, *expected(i))
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            first.set_input_files({"name": "bad.wav", "mimeType": "audio/wav", "buffer": b"bad"})
            expect(result).to_have_value("")
            submit.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role("button", name="Try sample", exact=True).click()
            expect(result).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaked, leaked
        print(f"PASS {width}px: six exact PCM downloads, guide navigation, invalid input, recovery, and no private requests.")
        ctx.close()
    browser.close()
