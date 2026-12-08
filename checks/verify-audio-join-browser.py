"""Run against a built PDF Studio URL. Verifies real locally downloaded WAV."""
import io, os, struct, sys, wave
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip("/")
def clip(value):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setparams((1, 2, 44100, 0, "NONE", "not compressed"))
        w.writeframes(struct.pack("<h", value) * 4410)
    return buf.getvalue()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or "/usr/bin/chromium", args=["--no-sandbox"])
    for width in (360, 1280):
        page = browser.new_page(viewport={"width": width, "height": 800})
        writes = []
        page.on("request", lambda request: writes.append(request.url) if request.method in {"POST","PUT","PATCH"} else None)
        response = page.goto(base + "/media/audio-joiner", wait_until="networkidle")
        assert response and response.ok
        page.locator('input[type=file]').set_input_files([
            {"name":"first.wav","mimeType":"audio/wav","buffer":clip(4096)},
            {"name":"second.wav","mimeType":"audio/wav","buffer":clip(-8192)},
        ])
        page.get_by_role("button", name="Move clip 2 up").click()
        page.get_by_label("Between clips").select_option("gap")
        page.get_by_label("Silence in seconds").fill("0.05")
        page.get_by_role("button", name="Join audio", exact=True).click()
        download_link = page.get_by_role("link", name="Download WAV")
        download_link.wait_for(timeout=15000)
        with page.expect_download() as downloaded:
            download_link.click()
        with wave.open(str(downloaded.value.path()), "rb") as result:
            assert result.getparams()[:4] == (2,2,44100,11025)
            samples = struct.unpack("<" + "h" * 22050, result.readframes(11025))
        assert samples[400:402] == (-8192, -8192)
        assert samples[10000:10002] == (0, 0)
        assert all(abs(v-4096) <= 1 for v in samples[18000:18002])
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not writes, writes
        for slug in ("join-interview-audio-clips", "crossfade-two-audio-clips"):
            assert page.get_by_role("link").and_(page.locator(f'[href="/media/guides/{slug}"]')).count() == 1
            assert page.request.get(base + "/media/guides/" + slug).ok
        page.close()
    browser.close()
print("PASS: desktop and mobile audio reorder, silent gap, offline processing, PCM WAV and both guides.")
