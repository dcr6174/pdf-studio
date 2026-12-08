"""Download and inspect actual caption and overlay PNGs on desktop and mobile."""
import io
import os
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    desktop = browser.new_page(viewport={"width": 1366, "height": 840}, accept_downloads=True)
    response = desktop.goto(origin + "/lab/add-text-to-photo")
    assert response and response.status == 200
    desktop.wait_for_load_state("networkidle")
    expect(desktop.get_by_role("heading", name="Add Text to a Photo")).to_be_visible()
    export = desktop.get_by_role("button", name="Download PNG")
    expect(export).to_be_disabled()
    assert desktop.request.get(origin + "/lab/guides/add-text-to-photo").status == 200
    assert desktop.request.get(origin + "/lab/guides/add-caption-bar-to-photo").status == 200
    desktop.get_by_role("button",name="Try sample").click()
    expect(desktop.get_by_role("textbox",name="Caption text")).to_have_value("Planning notes for the weekend")
    artwork=io.BytesIO()
    Image.new("RGB",(640,400),"#36a6e1").save(artwork,format="PNG")
    file={"name":"caption-sample.png","mimeType":"image/png","buffer":artwork.getvalue()}
    desktop.locator("input[type=file]").set_input_files(file)
    expect(desktop.get_by_text("Photo ready.",exact=True)).to_be_visible()
    desktop.get_by_role("textbox",name="Caption text").fill("Weekend plans\nDay one")
    desktop.get_by_role("combobox",name="Placement").select_option("bar-top")
    with desktop.expect_download() as dl:
        export.click()
    assert dl.value.suggested_filename == "pdf-studio-captioned-photo.png"
    with Image.open(dl.value.path()) as result:
        image=result.convert("RGB")
        assert image.width==640 and image.height>400
        assert image.getpixel((0,0))==(29,35,58)
        assert image.getpixel((5,image.height-5))==(54,166,225)
        assert any(min(pixel)>235 for pixel in image.crop((30,5,610,image.height-400)).getdata())

    phone = browser.new_page(viewport={"width":360,"height":790}, has_touch=True,is_mobile=True,accept_downloads=True)
    phone.goto(origin + "/lab/add-text-to-photo")
    phone.wait_for_load_state("networkidle")
    phone.locator("input[type=file]").set_input_files(file)
    expect(phone.get_by_text("Photo ready.",exact=True)).to_be_visible()
    phone.get_by_role("textbox",name="Caption text").fill("On the trail")
    phone.get_by_role("combobox",name="Placement").select_option("overlay-bottom")
    phone.get_by_role("combobox",name="Color style").select_option("paper")
    assert phone.evaluate("document.documentElement.scrollWidth")<=360
    with phone.expect_download() as dl2:
        phone.get_by_role("button",name="Download PNG").click()
    with Image.open(dl2.value.path()) as result:
        image=result.convert("RGB")
        assert image.size==(640,400)
        assert image.getpixel((5,5))==(54,166,225)
        assert image.getpixel((21,370))==(255,244,223)
        assert any(max(pixel)<70 for pixel in image.crop((180,320,460,384)).getdata())
    phone.locator("input[type=file]").set_input_files({"name":"fake.png","mimeType":"image/png","buffer":b"not PNG"})
    expect(phone.get_by_role("alert")).to_contain_text("supported still")
    expect(phone.get_by_role("button",name="Download PNG")).to_be_disabled()
    browser.close()
    print("PASS real desktop caption bar and phone overlay: dimensions, background and drawn text pixels, guide routes and invalid input.")
