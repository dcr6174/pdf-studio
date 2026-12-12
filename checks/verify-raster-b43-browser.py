"""Browser round trips against the integrated app URL, or actual module-worker via --standalone."""
import base64
import io
import json
import os
from pathlib import Path
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

cases = [
    ("jpeg-grid-seam-audit", "vertical-grid.jpg", "Measure grid seams", "Download JSON", {"kind": "jpeg"}, {}, "check-vertical-jpeg-grid-lines-against-nearby-pixels"),
    ("jpeg-grid-seam-audit", "horizontal-grid.jpg", "Measure grid seams", "Download JSON", {"kind": "jpeg"}, {}, "read-horizontal-grid-measurements-in-a-jpeg-report"),
    ("png-light-dark-proof", "badge.png", "Make background proof", "Download PNG", {"kind": "proof", "layout": "Side by side"}, {"Proof layout": "Side by side"}, "proof-a-light-badge-on-white-and-charcoal"),
    ("png-light-dark-proof", "soft-edge.png", "Make background proof", "Download PNG", {"kind": "proof", "layout": "Stacked"}, {"Proof layout": "Stacked"}, "check-a-translucent-edge-in-a-stacked-background-proof"),
    ("png-to-binary-pbm", "packing.png", "Export bitmap", "Download PBM", {"kind": "pbm", "threshold": 128}, {"Brightness threshold": "128"}, "export-a-nine-pixel-stencil-as-a-binary-pbm"),
    ("png-to-binary-pbm", "alpha-mark.png", "Export bitmap", "Download PBM", {"kind": "pbm", "threshold": 100}, {"Brightness threshold": "100"}, "keep-dark-marks-and-drop-faint-alpha-in-one-bit-export"),
]
samples = Path(__file__).resolve().parents[1] / "public/samples/raster-b43"

def verify(name, raw):
    if name.endswith(".jpg"):
        r = json.loads(raw)
        vertical = name.startswith("vertical")
        for direction, strong in [("verticalSeams", vertical), ("horizontalSeams", not vertical)]:
            assert r[direction] == {"boundaryPairs": 48, "interiorPairs": 96, "boundaryMean": 64 if strong else 0, "interiorMean": 0}
        assert (r["width"], r["height"]) == (24, 24)
    elif name in ("badge.png", "soft-edge.png"):
        im = Image.open(io.BytesIO(raw)).convert("RGBA")
        if name == "badge.png":
            assert im.size == (12, 1)
            assert [im.getpixel((x, 0)) for x in (0, 1, 2, 10, 11)] == [(250,250,250,255),(255,255,255,255),(128,128,128,255),(250,250,250,255),(24,24,24,255)]
        else:
            assert im.size == (2, 10)
            assert list(im.crop((0, 0, 2, 1)).getdata()) == [(255,127,127,255),(0,0,255,255)]
            assert list(im.crop((0, 9, 2, 10)).getdata()) == [(140,12,12,255),(0,0,255,255)]
    else:
        im = Image.open(io.BytesIO(raw)).convert("L")
        want = [0]+[255]*7+[0] if name == "packing.png" else [255,255,0,0]
        assert list(im.getdata()) == want
        assert raw == (b"P4\n9 1\n\x80\x80" if name == "packing.png" else b"P4\n4 1\n\x30")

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
                    page.locator('input[type="file"]').first.set_input_files(samples/name)
                    armed[0] = True
                    for field,value in fields.items():
                        locator = page.get_by_label(field)
                        if field == "Proof layout":
                            locator.select_option(value)
                        else:
                            locator.fill(value)
                    page.get_by_role("button",name=run,exact=True).click()
                    with page.expect_download() as d:
                        page.get_by_role("button",name=get,exact=True).click()
                    raw = Path(d.value.path()).read_bytes()
                verify(name,raw)
            # Orientation 6 on a square JPEG must reject, not silently swap directional results.
            jpg = (samples / "vertical-grid.jpg").read_bytes()
            exif = bytes.fromhex("ffe100224578696600004d4d002a00000008000101120003000000010006000000000000")
            payload = jpg[:2] + exif + jpg[2:]
            if standalone:
                err = page.evaluate('''async b=>new Promise((resolve,reject)=>{
                    const w=new Worker('/worker.js',{type:'module'});
                    w.onerror=reject;
                    w.onmessage=({data})=>{w.terminate();resolve(data.error??'unexpected success')};
                    w.postMessage({kind:'jpeg',file:new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'square-oriented.jpg')});
                })''', base64.b64encode(payload).decode())
                assert "without APP1 metadata" in err, err
            else:
                armed[0] = False
                page.goto(origin + "/utilities/jpeg-grid-seam-audit")
                armed[0] = True
                page.locator('input[type="file"]').first.set_input_files({"name":"square-oriented.jpg","mimeType":"image/jpeg","buffer":payload})
                page.get_by_role("button",name="Measure grid seams",exact=True).click()
                page.get_by_text("Choose a JPEG without APP1 metadata", exact=False).first.wait_for()
                assert page.get_by_role("button",name="Download JSON",exact=True).is_disabled()
            assert not leaked, leaked
            ctx.close()
        browser.close()
    print("B43 raster: 12 Chromium guide round trips verified by Pillow/JSON")
