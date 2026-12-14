"""HEIC upload and all new still-image downloads. Requires Playwright, Pillow, pillow-heif."""
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image
import pillow_heif
from playwright.sync_api import sync_playwright

pillow_heif.register_heif_opener()
with TemporaryDirectory() as root, sync_playwright() as pw:
    folder = Path(root)
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width": 390, "height": 850})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(sys.argv[1].rstrip("/") + "/convert", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_selector("html[data-ready]", timeout=120000)
    ui = page.locator(".uc")
    for source in ("heic", "heif", "jpg", "webp", "png"):
        original = folder / ("portrait." + source)
        photo = Image.new("RGB", (117, 203), (250, 30, 60))
        photo.paste((20, 220, 10), (0, 0, 80, 45))
        if source == "jpg":
            exif = Image.Exif()
            exif[274] = 6
            for tag in (270, 271, 272, 315):
                exif[tag] = "private-camera-marker"
            photo.transpose(Image.Transpose.ROTATE_90).save(original, quality=95, exif=exif)
            assert b"private-camera-marker" in original.read_bytes()
        else:
            photo.save(original, quality=95)
        ui.locator("input[type=file]").set_input_files(original)
        ui.locator(".uc-row").wait_for()
        for target in (["jpg", "png", "webp"] if source in ("heic","heif") else ["gif","bmp","tiff"]):
            ui.locator(".uc-summary .uc-select").click()
            ui.locator('[data-format="' + target + '"]').first.click()
            ui.locator(".uc-actions .uc-primary").first.click()
            ui.locator(".uc-done, .uc-error").first.wait_for(timeout=90000)
            assert not ui.locator(".uc-error").count(), ui.locator(".uc-row").inner_text()
            with page.expect_download() as d:
                ui.locator(".uc-download").first.click()
            with Image.open(d.value.path()) as result:
                assert result.size == (117, 203), result.size
                # A baseline TIFF may explicitly mark the already-rotated pixels as top-left.
                tags = result.getexif()
                assert not set(tags) & {270, 271, 272, 305, 306, 315, 34665, 34853}, dict(tags)
                assert b"private-camera-marker" not in Path(d.value.path()).read_bytes()
                if target == "tiff":
                    print("TIFF orientation, bits, compression", tags.get(274), tags.get(258), tags.get(259))
                    assert tags.get(274, 1) == 1
                    assert all(bits == 8 for bits in tags[258])
                if target != "tiff":
                    assert not result.getexif()
                assert result.format == ("JPEG" if target == "jpg" else target.upper())
                pixels = result.convert("RGB")
                assert pixels.getpixel((20,20))[1] > 175
                assert pixels.getpixel((100,150))[0] > 205
            if os.getenv("SCREEN_DIR") and source == "heic" and target == "jpg":
                (Path(os.environ["SCREEN_DIR"]) / "phone-photo.jpg").write_bytes(Path(d.value.path()).read_bytes())
            print("PASS",source,target,flush=True)
        ui.locator('[aria-label="Clear all"]').first.click()
    invalid = folder / "invalid.heic"
    invalid.write_bytes(b"\0\0\0\x14ftypheicbad")
    ui.locator("input[type=file]").set_input_files(invalid)
    ui.locator(".uc-error").first.wait_for()
    assert not ui.locator(".uc-download").count()
    assert not errors, errors
    print("PASS Invalid HEIC rejection")
    browser.close()
