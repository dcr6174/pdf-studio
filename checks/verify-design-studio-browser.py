"""Check both browser-only design workspaces and the actual PNGs they export."""
import io
import os
import sys
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip("/")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    desktop=browser.new_page(viewport={"width":1366,"height":840},accept_downloads=True)
    desktop.goto(origin+"/lab/screenshot-studio")
    desktop.wait_for_load_state("networkidle")
    expect(desktop.get_by_role("button",name="Download PNG")).to_be_disabled()
    desktop.get_by_role("button",name="Try sample").click()
    desktop.get_by_role("combobox",name="Canvas size",exact=True).select_option("square")
    desktop.get_by_label("Window title",exact=True).fill("Customer preview")
    desktop.get_by_role("combobox",name="Backdrop",exact=True).select_option("ocean")
    expect(desktop.get_by_role("link",name="Help for this tool")).to_have_attribute("href","/lab/guides/screenshot-studio")
    expect(desktop.get_by_role("link",name="Prepare a support screenshot")).to_have_attribute("href","/lab/guides/prepare-screenshot-support-ticket")
    with desktop.expect_download() as screen:
        desktop.get_by_role("button",name="Download PNG").click()
    assert screen.value.suggested_filename=="pdf-studio-screenshot-studio.png"
    with Image.open(screen.value.path()) as pic:
        assert pic.size==(1080,1080) and pic.format=="PNG"
        center=pic.convert("RGB").getpixel((540,540))
        assert min(center)>140
        assert max(pic.convert("RGB").getpixel((4,4)))<140
    desktop.get_by_role("checkbox",name="Add a window frame").uncheck()
    expect(desktop.get_by_label("Window title",exact=True)).to_have_count(0)
    desktop.locator('input[type="file"]').set_input_files({"name":"fake.png","mimeType":"image/png","buffer":b"not an image"})
    expect(desktop.get_by_role("alert")).to_contain_text("supported still PNG")
    expect(desktop.get_by_role("button",name="Download PNG")).to_be_disabled()
    phone=browser.new_page(viewport={"width":360,"height":790},is_mobile=True,has_touch=True,accept_downloads=True)
    phone.goto(origin+"/lab/social-image-maker")
    phone.wait_for_load_state("networkidle")
    expect(phone.get_by_role("link",name="Design a link preview")).to_have_attribute("href","/lab/guides/create-link-preview-image")
    phone.get_by_label("Headline",exact=True).fill("Take the scenic route")
    phone.get_by_label("Supporting line",exact=True).fill("A weekend without a timetable")
    phone.get_by_role("combobox",name="Canvas size",exact=True).select_option("story")
    photo=io.BytesIO()
    Image.new("RGB",(320,160),(229,82,33)).save(photo,format="PNG")
    phone.locator('input[type="file"]').set_input_files({"name":"photo.png","mimeType":"image/png","buffer":photo.getvalue()})
    expect(phone.get_by_role("status")).to_contain_text("Image ready")
    with phone.expect_download() as story:
        phone.get_by_role("button",name="Download PNG").click()
    with Image.open(story.value.path()) as pic:
        assert pic.size==(1080,1920)
        img=pic.convert("RGB")
        assert img.getpixel((30,30))[0]>200
        assert img.getpixel((30,1880))[0]<70
        assert any(min(img.getpixel((x,y)))>230 for x in range(80,980,15) for y in range(1300,1840,12))
    assert phone.evaluate("() => document.documentElement.scrollWidth <= innerWidth + 1")
    phone.get_by_role("button",name="Clear",exact=True).click()
    expect(phone.get_by_role("button",name="Download PNG")).to_be_disabled()
    browser.close()
print("PASS: real framed PNG download, validation, social story PNG and phone width, crop/shade and headline, reset.")
