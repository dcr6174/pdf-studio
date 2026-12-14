"""Exercise local exports through the converter UI, then use independent readers.
Run against a local dev server with Playwright, Pillow, ffmpeg and ffprobe.
Use --matrix to run every added direction and same-format edit.
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

origin = sys.argv[1].rstrip("/")
video = dict(mp4="h264", webm="vp8", mov="h264", mkv="h264", avi="mpeg4", flv="flv1")
audio = dict(wav="pcm_s16le", mp3="mp3", ogg="vorbis", m4a="aac", flac="flac")
matrix = "--matrix" in sys.argv
marker = "private-test-22290"


def ff(*args):
    return subprocess.check_output(["ffmpeg", "-v", "error", "-xerror", "-y", *args])


def inspect(path):
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-of", "json", "-show_streams", "-show_format", path]))
    ff("-i", path, "-f", "null", "-")
    return info["streams"], float(info["format"]["duration"])


def fixtures(folder):
    def src(ext):
        return folder / (marker + "." + ext)

    tone = "sine=frequency=440:sample_rate=44100:duration=2"
    image = Image.new("RGBA", (65, 47), (224, 56, 13, 255))
    image.putpixel((1, 1), (0, 0, 0, 0))
    image.save(src("png"))
    image.convert("RGB").save(src("jpg"))
    image.save(src("webp"), lossless=True)
    ff("-f", "lavfi", "-i", tone, "-ac", "2", src("wav"))
    for ext in [*audio, "aac"]:
        if ext != "wav":
            ff("-i", src("wav"), src(ext))
    for ext in video:
        ff("-f", "lavfi", "-i", "testsrc2=size=160x90:rate=10:duration=2",
           "-f", "lavfi", "-i", tone, "-threads", "1", src(ext))
    # A long clip, rotated by the display matrix, with two distinct timed cues.
    ff("-f", "lavfi", "-i", "testsrc2=s=160x90:r=10:d=45",
       "-f", "lavfi", "-i", "sine=f=838:d=45",
       "-af", "volume='if(between(t,1,1.5)+between(t,43,43.5),1,0)':eval=frame",
       "-c:v", "libx264", "-threads", "1", "-c:a", "aac", folder / "base.mp4")
    ff("-display_rotation:v:0", "90", "-i", folder / "base.mp4", "-c", "copy", folder / "phone.mov")
    tracks, _ = inspect(folder / "phone.mov")
    assert tracks[0]["side_data_list"][0]["rotation"] == 90
    ff("-i", src("mp4"), "-c", "copy", "-an", folder / "silent.mp4")
    return src


def run(browser, folder):
    src = fixtures(folder)
    page = browser.new_page(viewport={"width": 1440, "height": 960}, reduced_motion="reduce")
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: requests.append((req.url, req.method)))
    page.goto(origin + "/convert", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_selector("html[data-ready]", timeout=120000)
    ui = page.locator(".uc")

    def clear():
        ui.locator('[aria-label="Clear all"]').first.click()
        ui.locator(".uc-row").first.wait_for(state="hidden")

    def choose(target):
        ui.locator(".uc-summary .uc-select").first.click()
        ui.locator('[data-format="' + target + '"]').first.click()

    def load(file):
        ui.locator("input[type=file]").set_input_files(file)
        ui.locator(".uc-row").first.wait_for()

    def export(ext, expect_error=False):
        ui.locator(".uc-actions .uc-primary").first.click()
        ui.locator(".uc-done, .uc-error").first.wait_for(timeout=180000)
        if expect_error:
            assert ui.locator(".uc-error").count() and not ui.locator(".uc-download").count()
            return
        assert not ui.locator(".uc-error").count(), ui.locator(".uc-row").inner_text()
        with page.expect_download() as download:
            ui.locator(".uc-download").first.click()
        assert "pdf-studio" in download.value.suggested_filename
        assert download.value.suggested_filename.endswith("." + ext)
        result = folder / ("export." + ext)
        download.value.save_as(result)
        return result

    load(folder / "phone.mov")
    choose("mp4")
    for width in [360, 390, 768, 1440]:
        page.set_viewport_size({"width": width, "height": 930})
        page.emulate_media(color_scheme="dark" if width == 390 else "light")
        page.wait_for_timeout(200)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert ui.locator(".uc-cut button:visible").evaluate_all(
            "els=>els.every(e=>e.offsetHeight>=44 && e.offsetWidth>=44)")
        if os.getenv("SCREEN_DIR"):
            ui.locator(".uc-row").screenshot(path=os.environ["SCREEN_DIR"] + "/clip-%s.png" % width)
    if os.getenv("SCREEN_DIR"):
        page.screenshot(path=os.path.join(os.environ["SCREEN_DIR"], "editor-desktop.png"))
    out = export("mp4")
    streams, length = inspect(out)
    assert abs(length - 45) < .15
    assert [(s["width"], s["height"]) for s in streams if s["codec_type"] == "video"] == [(90, 160)]
    assert sum(s["codec_name"] == "aac" for s in streams) == 1
    pcm = ff("-i", out, "-ac", "1", "-ar", "8000", "-f", "s16le", "-")
    for cue in (1, 43):
        def peak(t):
            return max(abs(x) for x in memoryview(pcm[int(t*16000):int(t*16000)+3200]).cast("h"))
        assert peak(cue + .1) > 1500 and peak(cue - .4) < 400
    if os.getenv("SCREEN_DIR"):
        (Path(os.environ["SCREEN_DIR"]) / "portrait.mp4").write_bytes(out.read_bytes())
    print("PASS 45 second portrait MOV → MP4 with timed audio and layout checks")
    clear()
    load(src("mp4"))
    choose("webm")
    ui.get_by_label("Start (s)", exact=True).fill("0.5")
    ui.get_by_label("End (s)", exact=True).fill("1.5")
    ui.get_by_role("combobox", name="Sound").select_option("mute")
    streams, length = inspect(export("webm"))
    assert [s["codec_type"] for s in streams] == ["video"] and abs(length - 1) < .15
    clear()
    load(folder / "silent.mp4")
    choose("mp3")
    export("mp3", True)
    choose("mov")
    streams, length = inspect(export("mov"))
    assert [s["codec_type"] for s in streams] == ["video"]
    clear()
    bad = folder / "bad.wav"
    bad.write_bytes(b"RIFF1234WAVEinvalid")
    load(bad)
    choose("mp3")
    export("mp3", True)
    clear()
    print("PASS mute, timed cut, silent source, recovery and corrupt input")
    # Variable frame rate, two distinguishable tracks and a manual output size.
    dynamic = folder / "variable.mp4"
    ff("-f", "lavfi", "-i", "testsrc2=s=320x180:r=24:d=4",
       "-f", "lavfi", "-i", "sine=f=440:d=4",
       "-f", "lavfi", "-i", "sine=f=880:d=4",
       "-map", "0:v", "-map", "1:a", "-map", "2:a",
       "-vf", "select='if(lt(t,2),not(mod(n,2)),1)'", "-fps_mode", "vfr",
       "-c:v", "libx264", "-threads", "1", "-c:a", "aac", dynamic)
    load(dynamic)
    choose("mp4")
    ui.get_by_role("combobox", name="Resolution").select_option("-1")
    ui.get_by_label("Longest edge (px)", exact=True).fill("160")
    ui.get_by_role("combobox", name="Video quality").select_option("31")
    ui.locator(".uc-adjust summary").click()
    ui.get_by_label("Target MiB (approx.)", exact=True).fill("0.2")
    ui.locator(".uc-actions .uc-primary").first.click()
    ui.locator('.uc-row button[title="Cancel this file"]').click()
    ui.get_by_role("button", name="Retry this file").click()
    ui.locator(".uc-done").wait_for(timeout=180000)
    with page.expect_download() as retry:
        ui.locator(".uc-download").first.click()
    compressed = retry.value.path()
    streams, length = inspect(compressed)
    assert [(s["width"], s["height"]) for s in streams if s["codec_type"] == "video"] == [(160, 90)]
    assert sum(s["codec_type"] == "audio" for s in streams) == 1
    assert abs(length - 4) < .2 and compressed.stat().st_size < .3 * 1048576
    print("PASS variable-rate resize, cancellation, retry and size budget", compressed.stat().st_size)
    choose("wav")
    if not ui.get_by_label("Audio track", exact=True).is_visible():
        ui.locator(".uc-adjust summary").click()
    ui.get_by_label("Audio track", exact=True).fill("2")
    ui.get_by_label("Start (s)", exact=True).fill("1")
    ui.get_by_label("End (s)", exact=True).fill("2")
    track = export("wav")
    samples = memoryview(ff("-i", track, "-ac", "1", "-ar", "16000", "-f", "s16le", "-")).cast("h")
    crossings = sum(a <= 0 < b for a, b in zip(samples, samples[1:]))
    assert abs(len(samples) - 16000) < 80 and abs(crossings - 880) < 10
    print("PASS selected track 2, trimmed 1 s", len(samples), crossings)
    clear()
    odd = folder / "odd.mkv"
    ff("-f", "lavfi", "-i", "testsrc=s=161x93:r=10:d=1", "-c:v", "libx264",
       "-pix_fmt", "yuv444p", "-threads", "1", odd)
    load(odd)
    choose("mp4")
    streams, length = inspect(export("mp4"))
    assert (streams[0]["width"], streams[0]["height"]) == (160, 92)
    clear()
    broken = folder / "broken.mov"
    broken.write_bytes((folder / "phone.mov").read_bytes()[:128])
    load(broken)
    choose("mp4")
    export("mp4", True)
    clear()
    print("PASS odd dimensions and truncated MOV")
    for source in [*video, *audio, "aac"]:
        if not matrix and source not in ["wav", "webm"]:
            continue
        load(src(source))
        targets = [*video, *audio] if source in video else list(audio)
        for target in targets:
            choose(target)
            out = export(target)
            streams, length = inspect(out)
            names = [s["codec_name"] for s in streams]
            assert (video | audio)[target] in names, names
            assert sum(s["codec_type"] == "audio" for s in streams) == 1
            assert sum(s["codec_type"] == "video" for s in streams) == int(target in video)
            assert abs(length - 2) < .35, length
            if source == "wav" and target == "flac":
                assert ff("-i", src(source), "-f", "s16le", "-") == ff("-i", out, "-f", "s16le", "-")
            if os.getenv("SCREEN_DIR") and source == "wav" and target == "mp3":
                (Path(os.environ["SCREEN_DIR"]) / "tone.mp3").write_bytes(out.read_bytes())
            print("PASS", source, target, names, length)
        clear()
    for source in ["png", "jpg", "webp"]:
        load(src(source))
        for target in ["bmp", "gif", "tiff"]:
            choose(target)
            with Image.open(export(target)) as image:
                assert image.size == (65, 47)
                assert image.format.lower() == target
                sample = image.convert("RGBA")
                r, g, b, a = sample.getpixel((30, 25))
                assert r > 190 and g < 90 and b < 60 and a == 255
                if source != "jpg":
                    assert sample.getpixel((1, 1))[3] == (0 if target == "tiff" else 255)
            print("PASS", source, target)
        clear()
    assert not errors, errors
    assert all(marker not in url and method == "GET" for url, method in requests), requests[-8:]


with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    run(browser, Path(folder))
    browser.close()
