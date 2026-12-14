"""Exercise all caption pairs through the visible converter and inspect actual downloads."""
import io
import json
import os
import sys
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image
from playwright.sync_api import expect, sync_playwright

base = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173").rstrip("/")
cases = json.loads(Path(__file__).with_name("converter-caption-cases.json").read_text(encoding="utf8"))
expected_starts = {
    "srt": "00:00:01,500 --> 00:00:03,500",
    "vtt": "00:00:01.500 --> 00:00:03.500",
    "sbv": "00:00:01.500,00:00:03.500",
    "ass": "Dialogue: 0,0:00:01.50,0:00:03.50,",
    "ttml": 'begin="00:00:01.500" end="00:00:03.500"',
    "lrc": "[00:01.50]",
}


def verify(src, target, content):
    data = content.decode("utf-8")
    assert data.count("नमस्ते, café") == data.count("తెలుగు") == 1, data[:320]
    expected = expected_starts[target]
    if src == "lrc":
        expected = expected.replace("03.", "04.").replace("03,", "04,")
    assert expected in data, (src, target, data[:180])
    if target == "ttml":
        root = ElementTree.fromstring(data)
        assert len(root.findall(".//{http://www.w3.org/ns/ttml}p")) == 2
    if target == "vtt":
        assert data.startswith("WEBVTT\n\n")


def test(browser):
    page = browser.new_page(viewport={"width": 390, "height": 850}, reduced_motion="reduce")
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda r: requests.append(r))
    page.goto(base + "/convert", wait_until="domcontentloaded")
    page.wait_for_selector("html[data-ready]", timeout=90000)
    ui = page.locator(".uc")
    page.set_default_timeout(45000)

    def upload(name, data):
        ui.locator("input[type=file]").set_input_files({
            "name": name, "mimeType": "application/octet-stream", "buffer": data})
        ui.locator(".uc-row").first.wait_for()

    def clear():
        ui.get_by_label("Clear all", exact=True).click()

    def pick(dst):
        ui.locator(".uc-summary .uc-select").first.click()
        ui.locator('[data-format="' + dst + '"]').click()

    def submit():
        ui.locator(".uc-actions .uc-primary").click()
        ui.locator(".uc-error,.uc-done").first.wait_for(timeout=95000)

    def download():
        assert not ui.locator(".uc-error").count(), ui.locator(".uc-row").inner_text()
        with page.expect_download() as saved:
            ui.locator(".uc-download").first.click()
        assert "pdf-studio" in saved.value.suggested_filename
        return saved.value.path().read_bytes()

    count = 0
    for src, value in cases.items():
        suffix = {"microdvd": "sub", "jacosub": "jss", "realtext": "rt", "sami": "smi"}.get(src, src)
        upload("private-captions." + suffix, value.encode("utf8"))
        for target in expected_starts:
            if target == src or (src not in expected_starts and target == "lrc"):
                continue
            pick(target)
            ui.get_by_label("Move captions 0.5 seconds later").click()
            expect(ui.locator(".uc-cue")).to_contain_text("00:00:01.500")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            submit()
            verify(src, target, download())
            count += 1
        clear()
        print(src, count, "verified downloads", flush=True)
    assert count == 60
    upload("multiline.srt", "1\n00:00:01,000 --> 00:00:02,000\nA & B\nC < D\n".encode())
    pick("vtt")
    ui.get_by_label("Shift all captions (ms)").fill("-1500")
    submit()
    expect(ui.locator(".uc-error")).to_contain_text("before the video")
    ui.get_by_label("Reset timing").click()
    submit()
    assert b"A &amp; B\nC &lt; D" in download()
    clear()
    upload("invalid.srt", b"1\n00:00:02,000 --> 00:00:01,000\nInvalid")
    expect(ui.locator(".uc-error")).to_have_count(1)
    clear()
    upload("many-labels.lrc", b"[00:01.00]" * 10001 + b"word")
    expect(ui.locator(".uc-error")).to_contain_text("10,000 lyrics")
    clear()
    upload("frames.sub", b"{24}{72}Opening|Line two")
    pick("srt")
    ui.get_by_label("Video frame rate").select_option("24")
    expect(ui.locator(".uc-cue")).to_contain_text("00:00:01.000")
    submit()
    assert b"00:00:01,000 --> 00:00:03,000\nOpening\nLine two" in download()
    clear()
    # The ordinary PNG path should also support the new cursor writer.
    stream = io.BytesIO()
    Image.new("RGB", (128, 64), "green").save(stream, format="PNG")
    upload("private-cursor.png", stream.getvalue())
    pick("cur")
    ui.get_by_label("Maximum icon size").select_option("32")
    ui.get_by_label("Cursor click point").select_option("center")
    submit()
    cursor = download()
    assert cursor[10:14] == b"\x10\0\x08\0"
    with Image.open(io.BytesIO(cursor)) as im:
        im.load()
        assert im.format == "CUR" and im.size == (32, 16)
    clear()
    assert not errors, errors
    for req in requests:
        if req.url.startswith(("blob:", "data:")):
            continue
        packet = req.url.encode() + (req.post_data_buffer or b"")
        assert not any(key in packet for key in (b"private-captions", b"private-cursor", "తెలుగు".encode()))
    print("60 caption pairs, negative shift, recovery, multiline, bad times, cursor and privacy checks passed")
    page.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
    test(browser)
    browser.close()
