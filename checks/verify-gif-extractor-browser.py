"""Verify real decoded GIF frames, duration CSV, ZIP and existing AVIF routes."""
import csv
import io
import os
import re
import sys
import zipfile

from PIL import Image, ImageDraw
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    desktop=browser.new_page(viewport={"width":1366,"height":840},accept_downloads=True)
    response=desktop.goto(origin+"/lab/gif-frame-extractor")
    assert response and response.status==200
    desktop.wait_for_load_state("networkidle")
    expect(desktop.get_by_role("heading",name="GIF Frame Extractor")).to_be_visible()
    desktop.get_by_role("button",name="Try sample").click()
    expect(desktop.get_by_role("status")).to_contain_text("3 frames ready")
    desktop.get_by_role("combobox",name="Preview frame").select_option("1")
    expect(desktop.get_by_text("160 × 96 px · 2 of 3 · 240 ms")).to_be_visible()
    with desktop.expect_download() as png:
        desktop.get_by_role("button",name="Download this frame").click()
    assert png.value.suggested_filename=="pdf-studio-frame-002.png"
    with Image.open(png.value.path()) as image:
        assert image.size==(160,96) and image.convert("RGB").getpixel((100,50))==(23,121,216)
    for guide in ("gif-frame-extractor","read-gif-frame-timing"):
        assert desktop.request.get(origin+"/lab/guides/"+guide).status==200
    phone=browser.new_page(viewport={"width":360,"height":780}, is_mobile=True,has_touch=True,accept_downloads=True)
    phone.goto(origin+"/lab/gif-frame-extractor");phone.wait_for_load_state("networkidle")
    sample=phone.request.get(origin+"/samples/pdf-studio-gif-frames-v1.gif")
    assert sample.status==200 and sample.body().startswith(b"GIF89a")
    phone.locator("input[type=file]").set_input_files({"name":"gif-test.gif","mimeType":"image/gif","buffer":sample.body()})
    expect(phone.get_by_role("status")).to_contain_text("3 frames ready")
    assert phone.evaluate("document.documentElement.scrollWidth")<=360
    phone.get_by_label("First frame").fill("2")
    with phone.expect_download() as dl:
        phone.get_by_role("button",name="Download frame ZIP").click()
    assert dl.value.suggested_filename=="pdf-studio-gif-frames.zip"
    with zipfile.ZipFile(dl.value.path()) as z:
        assert z.testzip() is None
        assert z.namelist()==["pdf-studio-frame-002.png","pdf-studio-frame-003.png","frame-timing.csv"]
        data=list(csv.DictReader(io.StringIO(z.read("frame-timing.csv").decode())))
        assert [x["duration_ms"] for x in data]==["240","360"]
        with Image.open(io.BytesIO(z.read("pdf-studio-frame-003.png"))) as image:
            assert image.size==(160,96) and image.convert("RGB").getpixel((110,55))==(22,149,84)
    phone.locator("input[type=file]").set_input_files({"name":"fake.gif","mimeType":"image/gif","buffer":b"not GIF"})
    expect(phone.get_by_role("alert")).to_contain_text("valid GIF")

    avif=io.BytesIO()
    artwork=Image.new("RGBA",(240,160),(0,0,0,0))
    ImageDraw.Draw(artwork).rectangle((80,50,180,120),fill=(232,27,59,255))
    artwork.save(avif,format="AVIF",quality=90)
    for path,button,mime,suffix in (("jpg-to-png","Convert to PNG","PNG",".png"),("png-to-jpg","Convert to JPG","JPEG",".jpg")):
        session=browser.new_page(viewport={"width":1280,"height":840},accept_downloads=True)
        session.goto(origin+"/lab/"+path)
        session.wait_for_load_state("networkidle")
        session.locator('input[type=file][accept*="image/avif"]').set_input_files({"name":"sample.avif","mimeType":"image/avif","buffer":avif.getvalue()})
        run=session.get_by_role("button",name=button,exact=True)
        expect(run).to_be_enabled()
        run.click()
        result=session.locator(f'a[download$="{suffix}"]').first
        expect(result).to_be_visible()
        with session.expect_download() as converted:
            result.click()
        with Image.open(converted.value.path()) as image:
            assert image.format==mime and image.size==(240,160)
            assert image.convert("RGB").getpixel((120,90))[0]>200
            if mime=="PNG":
                assert image.convert("RGBA").getpixel((0,0))[3]==0
            else:
                assert min(image.convert("RGB").getpixel((0,0)))>230
        session.close()
    browser.close()
    print("PASS real GIF individual PNG, phone ZIP and unequal timings, validation, guides, and actual AVIF conversion on both existing routes.")
