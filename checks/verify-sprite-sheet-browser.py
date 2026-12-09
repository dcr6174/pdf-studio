"""Check real canvas pixels and ZIP files on phone and desktop Chromium."""
import io
import json
import os
import sys
import zipfile
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")

def file(name, fmt, size, rgb):
    payload=io.BytesIO()
    Image.new("RGB",size,rgb).save(payload,format=fmt,lossless=True)
    return {"name":name,"mimeType":"image/"+fmt.lower().replace("jpg","jpeg"),"buffer":payload.getvalue()}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(accept_downloads=True,viewport={"width":width,"height":800},has_touch=width==360,is_mobile=width==360)
        assert page.goto(origin+"/lab/sprite-sheet-generator").status==200
        page.wait_for_load_state("networkidle")
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        upload=page.locator("input[type=file]")
        png=file("red.png","PNG",(5,3),(255,0,0))
        webp=file("green.webp","WEBP",(2,4),(0,255,0))
        jpg=file("blue.jpg","JPEG",(2,2),(0,0,255))
        upload.set_input_files([png,webp,jpg])
        expect(page.get_by_role("button",name="Download ZIP")).to_be_enabled()
        page.get_by_role("button",name="Remove blue.jpg").click()
        page.get_by_role("button",name="Move green.webp earlier").click()
        upload.set_input_files({"name":"bad.png","mimeType":"image/png","buffer":b"bad"})
        expect(page.get_by_role("alert")).to_be_visible()
        expect(page.get_by_text("green.webp",exact=True)).to_be_visible()
        with page.expect_download() as result:
            page.get_by_role("button",name="Download ZIP").click()
        assert result.value.suggested_filename=="pdf-studio-sprite-sheet.zip"
        with zipfile.ZipFile(result.value.path()) as z:
            assert z.testzip() is None
            assert set(z.namelist())=={"sprite-sheet.png","sprite-sheet.json","sprite-sheet.css"}
            manifest=json.loads(z.read("sprite-sheet.json"))
            assert (manifest["width"],manifest["height"])==(13,8)
            assert manifest["frames"]==[{"key":"green","x":2,"y":2,"width":2,"height":4},{"key":"red","x":6,"y":2,"width":5,"height":3}]
            assert "background-position: -6px -2px" in z.read("sprite-sheet.css").decode()
            zipped_png=z.read("sprite-sheet.png")
            bitmap=Image.open(io.BytesIO(zipped_png)).convert("RGBA")
            assert bitmap.getpixel((0,0))[3]==0
            assert bitmap.getpixel((2,2))==(0,255,0,255)
            assert bitmap.getpixel((6,2))==(255,0,0,255)
        with page.expect_download() as result:
            page.get_by_role("button",name="Download PNG").click()
        assert result.value.path().read_bytes()==zipped_png
        for slug in ("sprite-sheet-generator","use-css-sprites"):
            assert page.request.get(origin+"/lab/guides/"+slug).status==200
        assert page.evaluate("document.documentElement.scrollWidth")<=width
        page.close()
        print(f"PASS: {width}px ZIP, PNG, exact pixels, reordering, malformed input and guide routes")
