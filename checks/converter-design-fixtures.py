"""Build small design files for the converter tests with Pillow, without user data."""
import io
import struct
import sys
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(sys.argv[1])
root.mkdir(parents=True, exist_ok=True)


def encode(img, fmt="PNG", **options):
    buf = io.BytesIO()
    img.save(buf, format=fmt, **options)
    return buf.getvalue()


def riff(name, data):
    return name + struct.pack("<I", len(data)) + data + bytes(len(data) % 2)


for w, h in [(64, 48), (73, 51)]:
    im = Image.new("RGB", (w, h))
    draw = ImageDraw.Draw(im)
    colors = [(22, 26, 39), (240, 230, 204), (73, 137, 152), (203, 60, 97)]
    for i, color in enumerate(colors):
        x, y = (i % 2) * w // 2, (i // 2) * h // 2
        draw.rectangle((x, y, x + w // 2, y + h // 2), fill=color)

    def save(ext, data):
        (root / f"{w}.{ext}").write_bytes(data)

    png = encode(im)
    other = Image.new("RGB", im.size, "#ac7fbc")
    save("apng", encode(im, save_all=True, append_images=[other], duration=150))
    save("mpo", encode(im, "MPO", save_all=True, append_images=[other]))
    for ext, meta, xml in [("ora", "stack.xml", "image"), ("kra", "maindoc.xml", "DOC")]:
        with zipfile.ZipFile(root / f"{w}.{ext}", "w") as archive:
            archive.writestr("mimetype", "image/openraster" if ext == "ora" else "application/x-krita")
            archive.writestr(meta, f'<{xml} w="{w}" h="{h}"></{xml}>')
            archive.writestr("mergedimage.png", png, compress_type=zipfile.ZIP_DEFLATED)
    icon_size = 64 if w == 64 else 128
    square = encode(im.resize((icon_size, icon_size)))
    alt = encode(other.resize((16, 16)))
    entries = b"icp4" + struct.pack(">I", len(alt)+8) + alt
    entries += (b"icp6" if icon_size == 64 else b"ic07") + struct.pack(">I", len(square)+8) + square
    save("icns", b"icns" + struct.pack(">I", len(entries)+8) + entries)
    cursor = struct.pack("<HHHBBBBHHII", 0, 2, 1, w, h, 0, 0, 3, 3, len(png), 22) + png
    save("cur", cursor)
    header = struct.pack("<9I", 36, 2, 2, 0, 0, 0, 0, 8, 1)
    frames = riff(b"icon", cursor) + riff(b"icon", cursor)
    save("ani", riff(b"RIFF", b"ACON" + riff(b"anih", header) + riff(b"LIST", b"fram" + frames)))
    pixels = list(zip(*[iter(im.tobytes())]*3))
    gray = im.convert("L").tobytes()
    save("pix", struct.pack(">HHHHH", w, h, 0, h-1, 24) + b"".join(bytes([1,b,g,r]) for r,g,b in pixels))
    save("cut", struct.pack("<HHH", w, h, 0) + b"".join(
        struct.pack("<H", w+2) + bytes([w]) + gray[y*w:y*w+w] + bytes(1) for y in range(h)))
    save("tim", struct.pack("<IIIHHHH", 16, 2, 12+w*h*2, 0, 0, w, h) + b"".join(
        struct.pack("<H", (r >> 3) + ((g >> 3) << 5) + ((b >> 3) << 10)) for r,g,b in pixels))
    split = 16 if w == 64 else 14
    save("scr", bytes(6144) + bytes(0 if x < split else 7 << 3 for y in range(24) for x in range(32)))
    save("macpaint", bytes(512) + bytes([257-2*split,255,257-(72-2*split),0])*720)
