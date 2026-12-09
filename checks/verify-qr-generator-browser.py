"""Render both real downloadable QR file formats and decode with the independent page scanner."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
base=sys.argv[1].rstrip("/")
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or "/usr/bin/chromium",args=["--no-sandbox"])
 for width in (360,1280):
  page=browser.new_page(viewport={"width":width,"height":800})
  writes=[]
  page.on("request",lambda r: writes.append(r.url) if r.method in ("POST","PUT","PATCH") else None)
  assert page.goto(base+"/utilities/qr-generator",wait_until="networkidle").ok
  page.get_by_label("Web address").fill("https://example.invalid/open-day")
  page.get_by_role("button",name="Generate QR code").click()
  expect(page.get_by_role("img",name="Generated QR code preview")).to_be_visible()
  with page.expect_download() as svg: page.get_by_role("button",name="Download SVG").click()
  doc=Path(svg.value.path()).read_text()
  assert doc.startswith("<svg") and 'shape-rendering="crispEdges"' in doc and "example.invalid" not in doc
  # Chromium rasterizes the downloaded SVG for a round trip through the scanner.
  svg_png=page.evaluate("""async doc=>{const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(doc);await img.decode();const c=document.createElement('canvas');c.width=c.height=img.naturalWidth*8;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,c.width,c.height);return Array.from(new Uint8Array(await (await new Promise(r=>c.toBlob(r))).arrayBuffer()));}""",doc)
  page.get_by_label("QR code type").select_option("wifi")
  expect(page.get_by_role("button",name="Download SVG")).to_have_count(0)
  page.get_by_label("Network name").fill("Guest;East")
  page.get_by_label("Wi-Fi password").fill("Password12")
  page.get_by_role("button",name="Generate QR code").click()
  with page.expect_download() as png: page.get_by_role("button",name="Download PNG").click()
  image=Image.open(png.value.path()).convert("RGB")
  assert image.size[0]==image.size[1] and image.size[0]>=700 and image.getpixel((0,0))==(255,255,255)
  png_bytes=Path(png.value.path()).read_bytes()
  for s in ("print-a-qr-code-for-an-event-link","make-a-guest-wifi-qr-code"):
   assert page.request.get(base+"/utilities/qr-guides/"+s).ok
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
  page.get_by_role("link",name="Read a QR code instead").click()
  page.wait_for_load_state("networkidle")
  decoder=page.locator('input[type=file]')
  for data,expected in [(bytes(svg_png),"https://example.invalid/open-day"),(png_bytes,r"WIFI:T:WPA;S:Guest\;East;P:Password12;;")]:
   decoder.set_input_files({"name":"generated.png","mimeType":"image/png","buffer":data})
   expect(page.get_by_label("Decoded QR text")).to_have_value(expected)
  assert not writes,writes
  page.close()
 browser.close()
print("PASS: PNG and SVG QR downloads decode exactly on desktop and mobile; two linked guides.")
