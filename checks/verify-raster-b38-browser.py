"""Run against integrated preview: python checks/verify-raster-b38-browser.py http://localhost:8787."""
from io import BytesIO
from itertools import product
from math import floor, hypot
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os
import sys

origin = sys.argv[1].rstrip('/')
marker = 'private-b38-raster-'
sdf = 'png-alpha-signed-distance-field'
palette = 'png-manual-palette-match'
seam = 'png-content-aware-width-reduction'
cases = [
    (sdf, 'make-a-signed-distance-texture-around-a-cross', 'cross-silhouette.png', 'Make distance field', {'Alpha threshold':'128', 'Distance radius (px)':'4'}),
    (sdf, 'exclude-faint-coverage-from-an-alpha-distance-texture', 'coverage-stair.png', 'Make distance field', {'Alpha threshold':'200', 'Distance radius (px)':'2'}),
    (palette, 'snap-a-banner-proof-to-two-approved-brand-colors', 'brand-swatches.png', 'Match palette', {'Palette colors (#RRGGBB)':'#16204c, #faaf36'}),
    (palette, 'proof-a-translucent-icon-in-black-and-white', 'two-tone-icon.png', 'Match palette', {'Palette colors (#RRGGBB)':'#000000 #ffffff'}),
    (seam, 'narrow-a-pixel-logo-without-blending-ink-colors', 'logo-gutter.png', 'Reduce width', {'Columns to remove':'2'}),
    (seam, 'make-a-transparent-label-narrower-without-softening-a-mark', 'padded-label.png', 'Reduce width', {'Columns to remove':'1'}),
]

def decode(data):
    return Image.open(BytesIO(data)).convert('RGBA')

def distance_oracle(img, threshold, radius):
    w, h = img.size
    points = list(product(range(h), range(w)))
    mask = {(y, x): img.getpixel((x,y))[3] >= threshold for y, x in points}
    output = []
    for y, x in points:
        inside = mask[y, x]
        d = min([radius] + [hypot(x-u, y-v) for v, u in points if mask[v,u] != inside])
        gray = floor(0.5 + (128 + (127 if inside else -128)*d/radius))
        output.append((gray,gray,gray,255))
    return img.size, output

def palette_oracle(img, colors):
    cols = [bytes.fromhex(c[1:]) for c in colors.replace(',',' ').split()]
    return img.size, [(*min(cols,key=lambda c: sum((a-b)**2 for a,b in zip(c,pix[:3]))),pix[3])
                      if pix[3] else pix for pix in img.getdata()]

def seam_oracle(img, remove):
    # Exhaustively search tiny fixtures, rather than replicating the DP.
    w, h = img.size
    rows = [[img.getpixel((x,y)) for x in range(w)] for y in range(h)]
    def contrast(p,q):
        a,b = p[3],q[3]
        return 255 * abs(a-b) + sum(abs(c*a-d*b) for c,d in zip(p[:3],q[:3]))
    for _ in range(remove):
        entries = list(product(range(w),repeat=h))
        valid = [xs for xs in entries if all(abs(xs[y]-xs[y-1]) <= 1 for y in range(1,h))]
        def cost(xs):
            return sum(contrast(rows[y][max(0,x-1)],rows[y][min(w-1,x+1)])
                       + contrast(rows[max(0,y-1)][x],rows[min(h-1,y+1)][x])
                       for y,x in enumerate(xs))
        chosen = min(valid,key=lambda xs:(cost(xs),tuple(reversed(xs))))
        for row,i in zip(rows,chosen):
            del row[i]
        w -= 1
    return (w,h), [p for row in rows for p in row]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width in [1366,360]:
        def activate(control):
            if width==360:control.tap()
            else:control.click()
        ctx = browser.new_context(viewport={'width':width,'height':845},is_mobile=width==360,
                                  has_touch=width==360,accept_downloads=True)
        seen = []
        ctx.on('request',lambda r:seen.append((r.url,r.method,r.post_data)))
        ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin+'/', 'blob:', 'data:')) else r.abort())
        page = ctx.new_page()
        for tool, guide, asset, action, fields in cases:
            page.goto(origin+'/utilities/guides/'+guide)
            expect(page.locator('h1')).to_have_count(1)
            asset_path = '/samples/raster-b38/'+asset
            expect(page.locator(f'a[href="{asset_path}"]').first).to_be_attached()
            response = page.request.get(origin+asset_path)
            assert response.ok, (asset,response.status)
            source = response.body()
            activate(page.locator(f'a[href="/utilities/{tool}"]').first)
            page.wait_for_url('**/utilities/'+tool)
            page.wait_for_load_state('networkidle')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            pick = page.locator('input[type=file]').first
            run = page.get_by_role('button',name=action,exact=True)
            expect(run).to_be_disabled()
            if tool == sdf:
                pick.set_input_files({'name':marker+'invalid.png','mimeType':'image/png','buffer':b'not a PNG'})
                activate(run)
                expect(page.get_by_role('alert')).to_contain_text('valid PNG signature')
            pick.set_input_files({'name':marker+asset,'mimeType':'image/png','buffer':source})
            for label,value in fields.items():
                page.get_by_label(label,exact=True).fill(value)
            if tool == palette:
                f = page.get_by_label('Palette colors (#RRGGBB)',exact=True)
                f.fill('#000000 #000000')
                activate(run)
                expect(page.get_by_role('alert')).to_contain_text('distinct')
                f.fill(fields['Palette colors (#RRGGBB)'])
            if tool == seam:
                f = page.get_by_label('Columns to remove',exact=True)
                f.fill('6')
                activate(run)
                expect(page.get_by_role('alert')).to_contain_text('at least one')
                f.fill(fields['Columns to remove'])
            expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
            activate(run)
            button = page.get_by_role('button',name='Download PNG',exact=True)
            expect(button).to_be_enabled(timeout=15000)
            with page.expect_download() as downloading:
                activate(button)
            out = decode(Path(downloading.value.path()).read_bytes())
            im = decode(source)
            if tool == sdf:
                size, expected = distance_oracle(im,int(fields['Alpha threshold']),int(fields['Distance radius (px)']))
            elif tool == palette:
                size, expected = palette_oracle(im,fields['Palette colors (#RRGGBB)'])
            else:
                size, expected = seam_oracle(im,int(fields['Columns to remove']))
            assert out.size == size and list(out.getdata()) == expected, (tool,width)
            expect(page.locator(f'a[href="/utilities/guides/{guide}"]').first).to_be_attached()
            activate(page.get_by_role('button',name='Clear',exact=True))
            expect(run).to_be_disabled()
            expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
            print(f'B38 IMAGE PASS {width} {guide}',flush=True)
        assert all(method in ('GET','HEAD') and not body and marker not in url
                   for url,method,body in seen),seen
        ctx.close()
    browser.close()
