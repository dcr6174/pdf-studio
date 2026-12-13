"""Browser round trips against the integrated app URL, or actual module-worker via --standalone."""
import base64
import io
import os
from pathlib import Path
import sys

from PIL import Image, ImageCms
from playwright.sync_api import sync_playwright

cases = [
    ("jpeg-extract-icc-profile", "press-proof.jpg", "Extract profile", "Download ICC", {"kind": "icc"}, {}, "recover-the-profile-from-a-jpeg-press-proof"),
    ("jpeg-extract-icc-profile", "split-export.jpg", "Extract profile", "Download ICC", {"kind": "icc"}, {}, "reassemble-a-profile-from-numbered-jpeg-segments"),
    ("pgm-binary-grayscale-to-png", "scanner-step.pgm", "Convert grayscale scan", "Download PNG", {"kind": "pgm"}, {}, "preview-an-older-pgm-scan-in-a-png-viewer"),
    ("pgm-binary-grayscale-to-png", "instrument-scale.pgm", "Convert grayscale scan", "Download PNG", {"kind": "pgm"}, {}, "make-a-viewable-png-from-two-byte-instrument-readings"),
    ("png-tilt-shift-focus-band", "row-focus.png", "Apply focus band", "Download PNG", {"kind":"focus","axis":"Horizontal","first":2,"last":2,"feather":1,"radius":1}, {"Focus direction":"Horizontal"}, "keep-the-middle-row-of-a-miniature-scene-sharp"),
    ("png-tilt-shift-focus-band", "alpha-focus.png", "Apply focus band", "Download PNG", {"kind":"focus","axis":"Vertical","first":2,"last":2,"feather":1,"radius":1}, {"Focus direction":"Vertical"}, "soften-the-sides-of-a-transparent-stage-cutout"),
]
samples = Path(__file__).resolve().parents[1] / "public/samples/raster-b44"

def verify(name, raw):
    if name.endswith(".jpg"):
        import hashlib
        assert hashlib.sha256(raw).hexdigest() == "07f35fc6b30e0deb91075a3036d9430eb7a376a078d38b0484791b29014c8a33"
        profile=ImageCms.ImageCmsProfile(io.BytesIO(raw))
        assert ImageCms.getProfileName(profile).strip() == "sRGB built-in"
    else:
        im = Image.open(io.BytesIO(raw)).convert("RGBA")
        if name.endswith(".pgm"):
            assert im.size == (3,1)
            want=[(x,x,x,255) for x in (0,123 if name.startswith("scanner") else 127,255)]
        elif name=="row-focus.png":
            assert im.size == (3,3)
            want=[(x,x,x,255) for x in (60,120,180) for _ in range(3)]
        else:
            assert im.size == (3,1)
            want=[(200,30,0,128),(200,30,0,255),(200,30,0,128)]
        assert list(im.getdata()) == want

if __name__ == "__main__":
    origin = sys.argv[1].rstrip("/")
    standalone = "--standalone" in sys.argv
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"), args=["--no-sandbox"])
        for width in (1366, 360):
            ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
            page = ctx.new_page()
            leaked = []
            armed = [False]
            def inspect(r):
                if armed[0] and (r.method != "GET" or any(n in r.url for _,n,*_ in cases)):
                    leaked.append((r.method, r.url))
            ctx.on("request", inspect)
            for route,name,run,get,job,fields,guide in cases:
                armed[0] = False
                if standalone:
                    page.goto(origin)
                    armed[0] = True
                    result = page.evaluate("""async ({b,name,job})=>new Promise((resolve,reject)=>{
                      const worker=new Worker('/worker.js',{type:'module'});
                      worker.onerror=reject;
                      worker.onmessage=({data})=>{worker.terminate();data.error?reject(Error(data.error)):resolve(Array.from(new Uint8Array(data.result.bytes)))};
                      worker.postMessage({...job,file:new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],name)});
                    })""", {"b": base64.b64encode((samples/name).read_bytes()).decode(), "name": name,"job":job})
                    raw = bytes(result)
                else:
                    response = page.goto(f"{origin}/utilities/guides/{guide}")
                    assert response and response.ok, guide
                    page.locator(f'a[href="/utilities/{route}"]').first.click()
                    assert page.locator('input[type="file"]').first.get_attribute("accept").split(",")[0] == (".jpg" if name.endswith(".jpg") else Path(name).suffix)
                    armed[0] = True
                    page.locator('input[type="file"]').first.set_input_files(samples/name)
                    armed[0] = True
                    for field,value in fields.items():
                        locator = page.get_by_label(field)
                        if field == "Focus direction":
                            locator.select_option(value)
                        else:
                            locator.fill(value)
                    page.get_by_role("button",name=run,exact=True).click()
                    if job["kind"] in ("pgm", "focus"):
                        preview = page.get_by_role("img", name="Preview of the output PNG")
                        preview.wait_for(state="visible")
                        page.wait_for_function("document.querySelector('img[alt=\"Preview of the output PNG\"]').naturalWidth > 0")
                        assert preview.evaluate("(img)=>img.src.startsWith('blob:')")
                    with page.expect_download() as d:
                        page.get_by_role("button",name=get,exact=True).click()
                    raw = Path(d.value.path()).read_bytes()
                verify(name,raw)
            # Invalid input must not preserve an earlier result.
            if not standalone:
                page.evaluate("window.scrollTo(0,0)")
                page.get_by_label("Last sharp row or column").fill("4")
                assert page.get_by_role("button",name="Download PNG",exact=True).is_disabled()
                page.get_by_role("button",name="Apply focus band",exact=True).click()
                page.get_by_text("Use a valid inclusive focus band",exact=False).first.wait_for()
                assert page.get_by_role("button",name="Download PNG",exact=True).is_disabled()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not leaked, leaked
            ctx.close()
        browser.close()
    print("B44 raster: 12 Chromium guide round trips verified by Pillow/LittleCMS")
