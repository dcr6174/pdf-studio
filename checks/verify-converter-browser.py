"""Run with a local server, Python Playwright, Pillow, PyMuPDF, openpyxl and ffmpeg."""
import csv
import io
import json
import os
import subprocess
import sys
import tempfile
import wave
import zipfile
from pathlib import Path

import fitz
from openpyxl import load_workbook
from PIL import Image
from playwright.sync_api import sync_playwright, expect

origin = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173").rstrip("/")
assets = Path(__file__).resolve().parents[1] / "public/test-fixtures"
expect.set_options(timeout=30000)
pairs = {
    "png": ["jpg", "webp", "pdf"], "jpg": ["webp", "png", "pdf"], "webp": ["jpg", "png", "pdf"],
    "pdf": ["txt", "png", "jpg", "docx"], "docx": ["pdf", "txt"], "txt": ["pdf"],
    "csv": ["json", "xlsx"], "xlsx": ["csv"], "json": ["csv"],
    "mp3": ["wav", "png"], "wav": ["png"],
    "webm": ["png", "pdf", "gif"], "mp4": ["png", "pdf", "gif"],
}


def generate(folder):
    def path(ext):
        return folder / ("private-uc-3751." + ext)

    for ext in ("jpg", "png", "webp"):
        Image.new("RGB", (102, 86), "green").save(path(ext))
    for ext in ("docx", "xlsx"):
        path(ext).write_bytes((assets / ("source." + ext)).read_bytes())
    with fitz.open() as doc:
        doc.new_page().insert_text((45, 60), "Private text 9834")
        doc.save(path("pdf"))
        doc.new_page().insert_text((45, 60), "Page two")
        doc.save(folder / "two.pdf")
    path("csv").write_text("key,name\n007,Fern\n")
    path("txt").write_text("Private text 9834")
    path("json").write_text('[{"key":"007","name":"=SUM(1)"}]')
    for ext in ("mp3", "wav", "webm", "mp4"):
        args = (["sine=frequency=440:duration=1"] if ext in ("mp3", "wav") else
                ["testsrc2=size=160x96:duration=1.5:rate=12", "-c:v", "libvpx-vp9", "-threads", "1"])
        subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", *args, str(path(ext))], check=True)
    return path


def verify(src, dst, data):
    assert data
    if dst in ("jpg", "webp", "gif", "png"):
        with Image.open(io.BytesIO(data)) as im:
            im.load()
            assert im.format == ("JPEG" if dst == "jpg" else dst.upper())
            if dst == "gif":
                assert im.n_frames > 1
            if src in ("jpg", "webp", "png"):
                assert im.size == (102, 86)
    elif dst == "pdf":
        with fitz.open(stream=data, filetype="pdf") as doc:
            assert doc.page_count >= 1
            if src == "txt":
                assert "Private text 9834" in doc[0].get_text()
            elif src != "docx":
                assert doc[0].get_images()
    elif dst == "docx":
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            assert b"Private" in archive.read("word/document.xml")
    elif dst == "xlsx":
        book = load_workbook(io.BytesIO(data), read_only=True)
        assert book.active["A2"].value == "007"
        book.close()
    elif dst == "csv":
        rows = list(csv.reader(io.StringIO(data.decode("utf-8-sig"))))
        assert rows
        if src == "json":
            assert rows[1] == ["007", "'=SUM(1)"]
    elif dst == "json":
        assert json.loads(data) == [{"key": "007", "name": "Fern"}]
    elif dst == "wav":
        with wave.open(io.BytesIO(data)) as audio:
            assert audio.getframerate() == 44100 and audio.getnframes() > 40000
    elif dst == "txt":
        assert data.decode().strip()
        if src == "pdf":
            assert b"Private text" in data


def run(browser, folder):
    path = generate(folder)
    context = browser.new_context(viewport={"width": 1360, "height": 900})
    page = context.new_page()
    requests, errors = [], []
    page.on("request", lambda req: requests.append(req))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(origin + "/convert", wait_until="domcontentloaded", timeout=90000)
    page.wait_for_selector("html[data-ready]", timeout=90000)
    ui = page.locator(".uc")

    def click(selector):
        ui.locator(selector).first.click()

    def pick(ext):
        click('[data-format="' + ext + '"]')

    def save(selector=".uc-download"):
        with page.expect_download() as saved:
            click(selector)
        assert "pdf-studio" in saved.value.suggested_filename
        return saved.value.path().read_bytes()

    def add(paths):
        ui.locator("input[type=file]").set_input_files(paths)
        ui.locator(".uc-row").first.wait_for()

    click(".uc-format")
    ui.locator("input[type=search]").fill(".png")
    page.keyboard.press("Enter")
    click(".uc-format:last-child")
    expect(ui.locator(".uc-choice[data-format]")).to_have_count(3)
    pick("jpg")
    click(".uc-swap")
    expect(ui.locator(".uc-format").first).to_contain_text("JPG")
    click(".uc-sample")
    click(".uc-format:last-child")
    pick("gif")
    click(".uc-format")
    expect(ui.locator(".uc-choice[data-format]")).to_have_count(2)
    page.keyboard.press("Escape")
    click(".uc-sample")
    print("Search, filtered outputs, swap and target-first selection passed")

    failures = []
    for src, outputs in pairs.items():
        add(path(src))
        for dst in outputs:
            try:
                click(".uc-summary .uc-select")
                pick(dst)
                click(".uc-actions .uc-primary")
                ui.locator(".uc-done,.uc-error").first.wait_for(timeout=60000)
                assert not ui.locator(".uc-error").count(), ui.locator(".uc-row").inner_text()
                verify(src, dst, save())
                print(src, "->", dst, "ok")
            except Exception as e:
                print("FAILED", src, dst, repr(e)[:350])
                failures.append((src, dst))
        click('[aria-label="Clear all"]')

    click('[aria-label="JPG to PDF"]')
    (folder / "bad.xls").write_bytes(b"invalid")
    add([path("png"), path("png"), folder / "bad.xls"])
    expect(ui.locator(".uc-error")).to_have_count(1)
    expect(ui.locator(".uc-row").first).to_contain_text("Detected PNG")
    click(".uc-actions .uc-primary")
    expect(ui.locator(".uc-done")).to_have_count(2)
    with zipfile.ZipFile(io.BytesIO(save(".uc-actions .uc-primary"))) as archive:
        assert len(set(archive.namelist())) == 2
        assert all(archive.read(f).startswith(b"%PDF") for f in archive.namelist())
    click('[aria-label="Clear all"]')
    add(folder / "two.pdf")
    click(".uc-summary .uc-select")
    pick("png")
    click(".uc-actions .uc-primary")
    with zipfile.ZipFile(io.BytesIO(save())) as archive:
        assert len(archive.namelist()) == 2
    click('[aria-label="Clear all"]')
    for width in (320, 390, 768, 1024):
        page.set_viewport_size({"width": width, "height": 820})
        assert page.evaluate("document.documentElement.scrollWidth") <= width
    page.set_viewport_size({"width": 390, "height": 820})
    for mode in ("drop", "paste"):
        page.evaluate("""mode=>{
          const data = new DataTransfer();
          data.items.add(new File(['Private text 9834'], 'private-uc-3751.txt', {type:'text/plain'}));
          window.dispatchEvent(mode==='drop'?new DragEvent(mode,{dataTransfer:data}):new ClipboardEvent(mode,{clipboardData:data}));
        }""", mode)
        expect(ui.locator(".uc-row")).to_contain_text("private-uc-3751.txt")
        click('[aria-label="Clear all"]')
    click(".uc-sample")
    click(".uc-summary .uc-select")
    pick("jpg")
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    click(".uc-actions .uc-primary")
    expect(ui.locator(".uc-done")).to_have_count(1)
    assert not page.locator(".site-ad").count()
    for req in requests:
        if req.url.startswith(("blob:", "data:")):
            continue
        packet = req.url.encode() + (req.post_data_buffer or b"")
        assert b"private-uc-3751" not in packet and b"Private text 9834" not in packet
    print("Batch ZIP, page ZIP, bad types, responsive views, drop, paste, sample and network markers passed")
    assert not errors, errors
    assert not failures, failures
    context.close()


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    chromium = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
    run(chromium, Path(tmp))
    chromium.close()
