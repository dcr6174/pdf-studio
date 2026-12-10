"""Playwright smoke test for local image decode and a synthetic camera stream."""
import base64, io, os, sys, tempfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip("/")
payload = "https://example.invalid/qr-check"
qr = base64.b64decode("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")
width, height = 640, 480
source = Image.open(io.BytesIO(qr)).convert("L")
frame = Image.new("L", (width,height), 235)
frame.paste(source, ((width-source.width)//2,(height-source.height)//2))
yuv = frame.point(lambda x: 16+x*219//255).tobytes() + bytes([128])*(width*height//2)
blank = io.BytesIO()
Image.new("RGB",(160,160),"white").save(blank,format="PNG")

with tempfile.TemporaryDirectory() as directory, sync_playwright() as p:
    camera = Path(directory)/"qr.y4m"
    camera.write_bytes(b"YUV4MPEG2 W640 H480 F15:1 Ip A1:1 C420jpeg\n"+(b"FRAME\n"+yuv)*8)
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or "/usr/bin/chromium", args=[
        "--no-sandbox","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream",
        "--use-file-for-fake-video-capture="+str(camera),
    ])
    for viewport in (360,1280):
        page=browser.new_page(viewport={"width":viewport,"height":800})
        urls=[]
        page.on("request",lambda req: urls.append((req.method,req.url)))
        response=page.goto(base+"/utilities/qr-scanner",wait_until="networkidle")
        assert response and response.ok
        file=page.locator('input[type="file"]')
        file.set_input_files({"name":"blank.png","mimeType":"image/png","buffer":blank.getvalue()})
        expect(page.get_by_role("alert")).to_contain_text("No QR code found", timeout=15000)
        file.set_input_files({"name":"qr.png","mimeType":"image/png","buffer":qr})
        text=page.get_by_label("Decoded QR text")
        expect(text).to_have_value(payload, timeout=15000)
        assert page.locator('a[href="'+payload+'"]').count()==0
        with page.expect_download() as download:
            page.get_by_role("button",name="Download text").click()
        assert Path(download.value.path()).read_text()==payload
        page.get_by_role("button",name="Start camera").click()
        expect(text).to_have_value(payload, timeout=15000)
        expect(page.get_by_role("button",name="Start camera")).to_be_visible()
        assert page.locator('video').evaluate('v => v.srcObject === null')
        assert all(not url.startswith(payload) and method not in ("POST","PUT","PATCH") for method,url in urls)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for slug in ("read-a-qr-code-from-a-screenshot","check-a-printed-qr-code-with-your-camera"):
            assert page.request.get(base+"/utilities/qr-guides/"+slug).ok
        page.close()
    browser.close()
print("PASS: phone and desktop QR image reads, empty result, exact download, camera decode and stop, no writes, two guides.")
