"""Exercise the actual no-upload page and reopen each file outside Chromium."""
import io
import os
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")

def fixture(name, color):
    data = io.BytesIO()
    Image.new("RGB", (28, 28), color).save(data, "PNG")
    return {"name": name, "mimeType": "image/png", "buffer": data.getvalue()}

def render(page):
    page.get_by_role("button", name="Create contact sheet", exact=True).click()
    link = page.locator('a[download^="contact-sheet - pdf-studio.in - "][download$=".png"]:visible').first
    with page.expect_download() as download:
        link.click()
    with Image.open(Path(download.value.path())) as out:
        assert out.format == "PNG"
        return out.convert("RGB")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (360, 1366):
        page = browser.new_page(viewport={"width": width, "height": 900}, has_touch=width==360, is_mobile=width==360, accept_downloads=True)
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") and r.request.method in ("GET","HEAD") else r.abort())
        assert page.goto(origin + "/lab/image-contact-sheet").ok
        page.wait_for_load_state("networkidle")
        writes=[]
        page.on("request",lambda req:writes.append(req.url) if req.method not in ("GET","HEAD","OPTIONS") else None)
        chooser=page.locator('input[type="file"][multiple]')
        chooser.set_input_files([fixture("Private original red.png","red"),fixture("Confidential green.png","green")])
        def settings(open):
            if width==360:
                page.get_by_role("button",name="Settings",exact=True).click() if open else page.get_by_role("button",name="Close settings").click()
        expect(page.locator(".iw-stage-top")).to_contain_text("Private original red.png")
        settings(True)
        caption=page.get_by_role("combobox",name="Captions",exact=True)
        expect(caption).to_have_value("filenames")
        expect(page.get_by_label("Tile width (px)",exact=True)).to_have_value("400")
        page.get_by_label("Columns",exact=True).fill("2")
        page.get_by_label("Tile width (px)",exact=True).fill("120")
        page.get_by_label("Background color",exact=True).fill("#121212")
        settings(False)
        files=render(page)
        assert files.size==(240,152)
        assert files.getpixel((0,151))==(18,18,18)
        assert any(min(px)>240 for px in files.crop((8,120,115,145)).getdata()),"Unreadable filename on dark background"
        settings(True)
        caption.select_option("numbers")
        settings(False)
        expect(page.locator('a[download^="contact-sheet - pdf-studio.in - "][download$=".png"]:visible')).to_have_count(0)
        numbered=render(page)
        assert numbered.size==(240,152)
        assert numbered.getpixel((60,60))[0]==255 and numbered.getpixel((180,60))[1]==128
        assert files.crop((0,120,240,152)).tobytes()!=numbered.crop((0,120,240,152)).tobytes()
        chooser.set_input_files([fixture("Name A.png","red"),fixture("Name B.png","green")])
        expect(page.locator(".iw-stage-top")).to_contain_text("Name A.png")
        settings(True)
        page.get_by_label("Tile width (px)",exact=True).fill("120")
        expect(caption).to_have_value("numbers")
        settings(False)
        renamed=render(page)
        assert renamed.tobytes()==numbered.tobytes(),"Numbered PNG changes with original names"
        page.get_by_role("button",name="Move Name B.png earlier").click()
        reordered=render(page)
        assert reordered.getpixel((60,60))[1]==128 and reordered.getpixel((180,60))[0]==255
        assert reordered.crop((0,120,240,152)).tobytes()==numbered.crop((0,120,240,152)).tobytes(),"Numbers did not follow visible order"
        settings(True)
        page.get_by_label("Background color",exact=True).fill("#f6f6f6")
        settings(False)
        light=render(page)
        assert light.getpixel((0,151))==(246,246,246)
        assert any(max(px)<15 for px in light.crop((8,120,115,145)).getdata()),"Unreadable label on light background"
        settings(True)
        caption.select_option("none")
        settings(False)
        plain=render(page)
        assert plain.size==(240,120)
        page.get_by_role("button",name="Remove Name A.png",exact=True).click()
        expect(page.locator('a[download^="contact-sheet - pdf-studio.in - "][download$=".png"]:visible')).to_have_count(0)
        trimmed=render(page)
        assert trimmed.getpixel((60,60))[1]==128 and trimmed.getpixel((180,60))==(246,246,246)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert not writes,writes
        print(f"PASS {width}px: dark and light captions, filename-free numbering, reordered photos, uncaptioned PNG, and no writes",flush=True)
        page.close()
    browser.close()
