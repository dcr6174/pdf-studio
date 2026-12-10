"""Assert actual PNG download and distinct stereo traces at two viewport widths."""
import io, math, os, struct, sys, wave
from PIL import Image
from playwright.sync_api import sync_playwright, expect

base=sys.argv[1].rstrip("/")
data=io.BytesIO()
with wave.open(data,"wb") as file:
    file.setparams((2,2,24000,0,"NONE","not compressed"))
    file.writeframes(b"".join(struct.pack("<hh",round(15500*math.sin(i*math.tau*440/24000)) if i<12000 else 0,round(11000*math.sin(i*math.tau*220/24000)) if i>=12000 else 0) for i in range(24000)))

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or "/usr/bin/chromium",args=["--no-sandbox"])
    for width in (360,1280):
        page=browser.new_page(viewport={"width":width,"height":780})
        uploads=[]
        page.on("request",lambda r: uploads.append(r.url) if r.method in {"POST","PUT","PATCH"} else None)
        assert page.goto(base+"/media/audio-waveform",wait_until="networkidle").ok
        picker=page.locator('input[type=file]')
        picker.set_input_files({"name":"bad.wav","mimeType":"audio/wav","buffer":b"not audio"})
        expect(page.get_by_role("alert")).to_contain_text("could not decode")
        picker.set_input_files({"name":"stereo.wav","mimeType":"audio/wav","buffer":data.getvalue()})
        expect(page.get_by_role("img",name="Two waveform rows: left and right channels")).to_be_visible()
        page.get_by_label("Waveform color").select_option("berry")
        page.get_by_label("Transparent background").check()
        with page.expect_download() as d:
            page.get_by_role("button",name="Download PNG").click()
        image=Image.open(d.value.path()).convert("RGBA")
        assert image.size==(1040,384)
        assert image.getpixel((0,0))[3]==0
        def berry(region):
            return sum(1 for r,g,b,a in image.crop(region).getdata() if a>200 and r>100 and g<65 and 35<b<110)
        assert berry((85,55,400,95))>200  # left signal in first half
        assert berry((610,215,945,255))>200  # right signal in second half
        assert berry((610,55,945,95))==0  # left is silent in second half
        assert berry((85,215,400,255))==0  # right is silent in first half
        assert not uploads and page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for guide in ("find-a-pause-in-recorded-audio","export-a-stereo-waveform-graphic"):
            assert page.request.get(base+"/media/guides/"+guide).ok
        page.close()
    browser.close()
print("PASS: waveform error recovery, stereo timing, transparent PNG, local download, layouts and guides.")
