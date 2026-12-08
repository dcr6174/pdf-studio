"""Drive the real app icon export and inspect platform assets independently."""
import io
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

from PIL import Image, ImageDraw
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    desktop = browser.new_page(viewport={"width": 1320, "height": 820}, accept_downloads=True)
    response = desktop.goto(origin + "/lab/app-icon-generator")
    assert response and response.status == 200
    desktop.wait_for_load_state("networkidle")
    expect(desktop.get_by_role("heading", name="App Icon Generator")).to_be_visible()
    expect(desktop.get_by_role("button", name="Download icon ZIP")).to_be_disabled()
    desktop.get_by_role("button", name="Try sample").click()
    expect(desktop.get_by_role("img", name="Android circular icon approximation")).to_be_visible()
    expect(desktop.get_by_role("link", name="Install your icon pack")).to_have_attribute("href", "/lab/guides/app-icon-generator")
    expect(desktop.get_by_role("link", name="Check small icon sizes")).to_have_attribute("href", "/lab/guides/check-app-icon-masks")
    for guide in ("app-icon-generator", "check-app-icon-masks"):
        assert desktop.request.get(origin + "/lab/guides/" + guide).status == 200
    with desktop.expect_download() as dl:
        desktop.get_by_role("button", name="Download icon ZIP").click()
    assert dl.value.suggested_filename == "pdf-studio-app-icons-both.zip"
    with zipfile.ZipFile(dl.value.path()) as z:
        assert z.testzip() is None and len([n for n in z.namelist() if not n.endswith("/")]) == 15
        root = "iOS/Assets.xcassets/AppIcon.appiconset/"
        apple = json.loads(z.read(root + "Contents.json"))
        assert apple["images"][0]["size"] == "1024x1024"
        img = Image.open(io.BytesIO(z.read(root + "AppIcon.png")))
        assert img.mode == "RGB" and img.size == (1024, 1024)
        assert img.getpixel((0, 0)) == (37, 55, 102)
        res = "Android/res/"
        for density, classic, adaptive in (("mdpi",48,108),("hdpi",72,162),("xhdpi",96,216),("xxhdpi",144,324),("xxxhdpi",192,432)):
            folder = res + "mipmap-" + density + "/"
            flat = Image.open(io.BytesIO(z.read(folder + "ic_launcher.png")))
            fore = Image.open(io.BytesIO(z.read(folder + "ic_launcher_foreground.png")))
            assert flat.size == (classic, classic) and fore.size == (adaptive, adaptive)
            alpha = fore.convert("RGBA").getchannel("A")
            assert alpha.getpixel((0,0)) == 0 and alpha.getbbox() and min(alpha.getbbox()) >= int(adaptive*.18)
        xml = ET.fromstring(z.read(res + "mipmap-anydpi-v26/ic_launcher.xml"))
        ns = "{http://schemas.android.com/apk/res/android}drawable"
        assert xml.tag == "adaptive-icon" and xml.find("foreground").attrib[ns] == "@mipmap/ic_launcher_foreground"
        assert ET.fromstring(z.read(res+"values/pdf_studio_launcher_colors.xml")).find("color").text == "#253766"
    phone = browser.new_page(viewport={"width":360,"height":760}, has_touch=True, is_mobile=True, accept_downloads=True)
    phone.goto(origin + "/lab/app-icon-generator")
    phone.wait_for_load_state("networkidle")
    source = Image.new("RGBA",(1200,800))
    ImageDraw.Draw(source).rectangle((170,140,1030,660),fill="#fb593a")
    payload = io.BytesIO()
    source.save(payload,format="PNG")
    phone.locator("input[type=file]").set_input_files({"name":"my-mark.png","mimeType":"image/png","buffer":payload.getvalue()})
    expect(phone.get_by_text("Artwork ready.",exact=False)).to_be_visible()
    phone.get_by_role("combobox",name="Platforms").select_option("ios")
    phone.get_by_label("Background color").fill("#371a52")
    expect(phone.get_by_role("img", name="Android circular icon approximation")).to_have_count(0)
    expect(phone.get_by_role("slider",name="Artwork padding")).to_be_visible()
    assert phone.evaluate("document.documentElement.scrollWidth") <= 360
    with phone.expect_download() as single:
        phone.get_by_role("button",name="Download icon ZIP").click()
    with zipfile.ZipFile(single.value.path()) as z:
        assert all(not name.startswith("Android/") for name in z.namelist())
        img=Image.open(io.BytesIO(z.read(root+"AppIcon.png")))
        assert img.getpixel((0,0))==(55,26,82) and img.getpixel((512,512))==(251,89,58)
    phone.locator("input[type=file]").set_input_files({"name":"broken.png","mimeType":"image/png","buffer":b"not a PNG"})
    expect(phone.get_by_role("alert")).to_contain_text(re.compile("supported still"))
    expect(phone.get_by_role("button",name="Download icon ZIP")).to_be_disabled()
    browser.close()
    print("PASS: real mobile and desktop ZIP exports, both guide pages, platform manifests, opaque Apple asset, Android alpha and file validation.")
