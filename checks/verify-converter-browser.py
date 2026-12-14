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
    offered = set(ui.locator(".uc-choice[data-format]").evaluate_all("els=>els.map(el=>el.dataset.format)"))
    assert {"jpg", "webp", "pdf", "tiff", "avif"} <= offered and "png" not in offered
    pick("jpg")
    click(".uc-swap")
    expect(ui.locator(".uc-format").first).to_contain_text("JPG")
    click(".uc-sample")
    click(".uc-format:last-child")
    pick("gif")
    click(".uc-format")
    offered = set(ui.locator(".uc-choice[data-format]").evaluate_all("els=>els.map(el=>el.dataset.format)"))
    assert {"mp4", "webm", "jpg", "png"} <= offered and "gif" not in offered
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

    def submit():
        click(".uc-actions .uc-primary")
        expect(ui.locator(".uc-done")).to_have_count(1)

    def select(ext):
        click(".uc-summary .uc-select")
        pick(ext)

    def clear():
        click('[aria-label="Clear all"]')

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not ui.locator("button:visible").evaluate_all(
            "els=>els.some(el=>el.offsetHeight<44||el.offsetWidth<44)")

    page.set_viewport_size({"width": 320, "height": 740})
    page.evaluate("document.documentElement.setAttribute('data-theme','dark')")
    alpha = folder / "alpha.png"
    picture = Image.new("RGBA", (534, 534), (200, 12, 15, 0))
    picture.paste((12, 90, 208, 255), (128, 128, 400, 400))
    picture.save(alpha)
    add(alpha)
    select("webp")
    ui.get_by_label("Longest edge").select_option("512")
    fits()
    submit()
    with Image.open(io.BytesIO(save())) as im:
        assert im.format == "WEBP" and im.size == (512, 512)
        assert im.getpixel((5, 5))[3] == 0 and im.getpixel((256, 256))[3] == 255
    expect(ui.locator(".uc-preview img")).to_be_visible()
    fits()
    ui.get_by_text("Convert again", exact=True).click()
    expect(ui.get_by_label("Longest edge")).to_have_value("512")
    ui.get_by_text("Restore previous result", exact=True).click()
    ui.get_by_text("Use as input", exact=True).click()
    expect(ui.locator(".uc-row")).to_have_count(2)
    expect(ui.locator(".uc-row").last).to_contain_text("WEBP")
    expect(ui.locator(".uc-done")).to_have_count(1)
    fits()
    clear()
    add(alpha)
    select("jpg")
    ui.get_by_label("Background").fill("#2266aa")
    submit()
    with Image.open(io.BytesIO(save())) as im:
        assert all(abs(a-b) < 4 for a, b in zip(im.getpixel((4, 4)), (34, 102, 170)))
    clear()
    print("Transparent 534 px WebP, resize, JPEG matte, restore and chained input passed")
    page.evaluate("document.documentElement.setAttribute('data-theme','light')")
    page.set_viewport_size({"width": 1024, "height": 880})
    assert not any("magick.wasm" in r.url for r in requests)
    click(".uc-discover")
    find = ui.get_by_label("Find a conversion")
    find.fill("tif to jpeg")
    fits()
    find.press("Enter")
    expect(ui.locator(".uc-format").first).to_contain_text("TIFF")
    expect(ui.locator(".uc-format").last).to_contain_text("JPG")
    expect(ui.locator(".uc-discover")).to_have_attribute("aria-expanded", "false")
    tiff = folder / "two-images.tif"
    first = Image.new("RGB", (75, 63), "red")
    first.save(tiff, save_all=True, append_images=[Image.new("RGB", (75, 63), "blue")])
    add(tiff)
    expect(ui.locator(".uc-actions .uc-primary")).to_be_disabled()
    ui.locator(".uc-ack input").check()
    submit()
    with Image.open(io.BytesIO(save())) as im:
        assert im.format == "JPEG" and im.size == (75, 63) and im.getpixel((1, 1))[0] > 240
    clear()
    page.set_viewport_size({"width": 320, "height": 740})
    add(alpha)
    fits()
    select("tiff")
    ui.get_by_label("Longest edge").select_option("512")
    submit()
    with Image.open(io.BytesIO(save())) as im:
        assert im.format == "TIFF" and im.size == (512, 512)
        assert im.convert("RGBA").getpixel((4, 4))[3] == 0
    expect(ui.locator(".uc-preview img")).to_be_visible()
    ui.get_by_text("Use as input", exact=True).click()
    expect(ui.locator(".uc-row").last).to_contain_text("TIFF")
    fits()
    clear()
    invalid = folder / "not-an-image.psd"
    invalid.write_bytes(b"This is plain text")
    add(invalid)
    expect(ui.locator(".uc-error")).to_have_count(1)
    clear()
    page.set_viewport_size({"width": 1024, "height": 880})
    print("Lazy image engine, alias search, multipage consent, alpha, resize, chaining and rejection passed")
    exif = Image.Exif()
    exif[274] = 6
    rotated = folder / "rotated.jpeg"
    Image.new("RGB", (80, 40), "blue").save(rotated, exif=exif)
    add(rotated)
    select("png")
    submit()
    with Image.open(io.BytesIO(save())) as im:
        assert im.size == (40, 80)
    select("pdf")
    ui.get_by_label("Orientation").select_option("landscape")
    ui.get_by_label("Paper size").select_option("letter")
    ui.get_by_label("Margins").select_option("48")
    submit()
    with fitz.open(stream=save(), filetype="pdf") as doc:
        assert doc[0].rect == fitz.Rect(0, 0, 792, 612)
        assert abs(doc[0].get_image_info()[0]["bbox"][1] - 48) < 0.2
    expect(ui.locator(".uc-preview small")).to_contain_text("Page 1 of 1")
    clear()
    add(folder / "two.pdf")
    select("png")
    ui.get_by_label("Pages", exact=True).fill("2")
    ui.get_by_label("Resolution").select_option("72")
    submit()
    with Image.open(io.BytesIO(save())) as im:
        assert im.size == (595, 842)
    clear()
    print("EXIF orientation, page size, margins, PDF preview, page range and resolution passed")
    csv_file = folder / "quoted.csv"
    csv_file.write_text('id;name;description\n007;"Leaf;Fern";"first\nsecond"\n')
    add(csv_file)
    select("json")
    expect(ui.get_by_label("Separator")).to_have_value(";")
    expect(ui.locator(".uc-headings")).to_contain_text("description")
    submit()
    assert json.loads(save()) == [{"id": "007", "name": "Leaf;Fern", "description": "first\nsecond"}]
    clear()
    binary = folder / "binary.txt"
    binary.write_bytes(b"\x00invalid\xff")
    huge = folder / "oversized.png"
    data = bytearray(alpha.read_bytes())
    data[16:20] = (54000).to_bytes(4, "big")
    huge.write_bytes(data)
    add([binary, huge])
    expect(ui.locator(".uc-error")).to_have_count(2)
    assert not ui.locator(".uc-actions .uc-primary").count()
    clear()
    print("CSV quoting, embedded newline, leading zeros and pre-decode rejection passed")

    # Intercept the first image worker until cancellation. This avoids a timing race on fast machines.
    page.evaluate("""() => {
      window.actualWorker = window.Worker;
      window.Worker = class extends window.actualWorker {
        postMessage(...args) {
          if (!window.delayedJob && args[0].from === 'png') {
            window.delayedJob = args[0].jobId;
            return;
          }
          super.postMessage(...args);
        }
      };
    }""")
    add([path("png"), alpha, csv_file, path("pdf")])
    for n, choice in enumerate(["jpg","webp","json","txt"]):
        ui.locator(".uc-row").nth(n).locator(".uc-select").click()
        pick(choice)
    click(".uc-actions .uc-primary")
    page.wait_for_function("()=>window.delayedJob")
    ui.locator(".uc-row").first.get_by_role("button", name="Cancel private").click()
    expect(ui.locator(".uc-done")).to_have_count(3)
    expect(ui.locator(".uc-row").first).to_contain_text("Cancelled")
    page.evaluate("() => { window.Worker = window.actualWorker; }")
    ui.get_by_role("button", name="Retry this file").click()
    expect(ui.locator(".uc-done")).to_have_count(4)
    with zipfile.ZipFile(io.BytesIO(save(".uc-actions .uc-primary"))) as archive:
        manifest = json.loads(archive.read("manifest.json"))["files"]
        assert len(manifest) == 4
        for item, src, dst in zip(manifest, ["png","png","csv","pdf"], ["jpg","webp","json","txt"]):
            raw = archive.read(item["name"])
            if dst == "webp":
                assert Image.open(io.BytesIO(raw)).size == (534, 534)
            elif dst == "json":
                assert json.loads(raw)[0]["id"] == "007"
            else:
                verify(src, dst, raw)
    clear()
    print("Mixed image, table and document batch, individual cancellation, retry and ZIP contents passed")
    click('[aria-label="JPG to PDF"]')
    (folder / "bad.xls").write_bytes(b"invalid")
    add([path("png"), path("png"), folder / "bad.xls"])
    expect(ui.locator(".uc-error")).to_have_count(1)
    expect(ui.locator(".uc-row").first).to_contain_text("Detected PNG")
    click(".uc-actions .uc-primary")
    expect(ui.locator(".uc-done")).to_have_count(2)
    with zipfile.ZipFile(io.BytesIO(save(".uc-actions .uc-primary"))) as archive:
        manifest = json.loads(archive.read('manifest.json'))['files']
        assert len(manifest) == 2 and len(set(archive.namelist())) == 3
        assert all(len(archive.read(item['name'])) == item['bytes'] for item in manifest)
        assert all(archive.read(f).startswith(b"%PDF") for f in archive.namelist() if f != 'manifest.json')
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
