"""Verify real batch-12 PNG and CSS exports in a local production preview."""
import io
import os
from pathlib import Path
import re
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
folder = Path(__file__).resolve().parents[1] / 'public/samples/alpha-and-edge'
images = [
    ('png-edge-extrude', 'add-duplicate-color-gutters-to-a-texture-tile', 'color-tile', 'Gutter width (px)', '1', 'Extend edges', (4, 4)),
    ('png-edge-extrude', 'check-transparent-edge-duplication-on-a-badge', 'faded-badge-edge', 'Gutter width (px)', '2', 'Extend edges', (5, 6)),
    ('png-alpha-threshold', 'make-a-binary-mask-from-a-soft-edged-sprite', 'alpha-sprite-ramp', 'Alpha threshold', '128', 'Make binary alpha', (4, 1)),
    ('png-alpha-threshold', 'isolate-only-fully-opaque-pixels-in-an-overlay', 'opacity-proof', 'Alpha threshold', '255', 'Make binary alpha', (3, 1)),
]
styles = [
    ('make-a-narrow-diagonal-accent-stripe-for-a-web-banner', ['45','#f7e2ff','12','#7135a6','4'], 'background-image: repeating-linear-gradient(45deg, #f7e2ff 0px 12px, #7135a6 12px 16px);'),
    ('build-equal-horizontal-rules-for-a-valid-css-proof', ['180','#0b1020','8','#cad3ea','8'], 'background-image: repeating-linear-gradient(180deg, #0b1020 0px 8px, #cad3ea 8px 16px);'),
]
fields = ['Gradient angle (°)', 'First HEX color', 'First stripe width (px)', 'Second HEX color', 'Second stripe width (px)']

def download(page, name):
    with page.expect_download() as event:
        page.get_by_role('button', name=name, exact=True).click()
    return event.value

def guide_to_tool(page, guide, tool):
    guide_path = '/utilities/guides/' + guide
    assert page.goto(origin + guide_path).status == 200
    return guide_path, '/utilities/' + tool

def open_tool(page, guide_path, tool_path):
    page.locator('article a[href="' + tool_path + '"]').first.click()
    page.wait_for_url(origin + tool_path)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="' + guide_path + '"]').first).to_be_visible()

def check_pixels(img, fixture, sample):
    source = Image.open(io.BytesIO(sample)).convert('RGBA')
    observed = img.convert('RGBA')
    if fixture == 'color-tile':
        assert list(observed.getdata()) == [
            source.getpixel((x, y)) for y in [0,0,1,1] for x in [0,0,1,1]
        ]
    elif fixture == 'faded-badge-edge':
        for y in range(6):
            for x in range(5):
                r, g, b, a = observed.getpixel((x, y))
                if y < 3:
                    assert a == 128 and abs(r - 100) <= 2 and abs(g - 40) <= 2 and abs(b - 200) <= 2
                else:
                    assert (r, g, b, a) == (0, 0, 0, 0)
    elif fixture == 'alpha-sprite-ramp':
        assert [p[3] for p in observed.getdata()] == [0,0,255,255]
        assert observed.getpixel((3,0)) == (80,100,160,255)
    else:
        assert list(observed.getdata()) == [(0,0,0,0),(0,128,0,255),(0,0,0,0)]

with sync_playwright() as client:
    chromium = client.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    for width in (1366, 360):
        context = chromium.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda route:route.abort())
        page = context.new_page()
        violations = []
        page.on('request', lambda req: violations.append(req.url) if req.method not in ('GET','HEAD','OPTIONS') or 'private-proof' in req.url else None)
        for tool, guide, fixture, field_name, value, action, size in images:
            guide_path, tool_path = guide_to_tool(page,guide,tool)
            with page.expect_download() as event:
                page.locator('article a[download][href$="/'+fixture+'.png"]').click()
            sample = event.value.path().read_bytes()
            assert sample == (folder / (fixture + '.png')).read_bytes()
            open_tool(page,guide_path,tool_path)
            preview = page.get_by_alt_text('Preview of the output PNG')
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            uploaded = page.locator('input[type=file]').first
            uploaded.set_input_files({'name':'private-proof.png','mimeType':'image/png','buffer':sample})
            page.get_by_label(field_name,exact=True).fill(value)
            page.get_by_role('button',name=action,exact=True).click()
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            out = download(page,'Download PNG')
            assert out.suggested_filename.endswith('.png')
            img = Image.open(io.BytesIO(out.path().read_bytes()))
            assert img.format == 'PNG' and img.size == size and not img.getexif()
            check_pixels(img,fixture,sample)
            uploaded.set_input_files({'name':'private-proof.png','mimeType':'image/png','buffer':b'invalid PNG'})
            expect(page.get_by_role('textbox',name='Result')).to_have_value('')
            page.get_by_role('button',name=action,exact=True).click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        for guide, values, expected in styles:
            guide_path, tool_path = guide_to_tool(page,guide,'css-stripe-pattern')
            open_tool(page,guide_path,tool_path)
            for name, value in zip(fields,values):
                page.get_by_label(name,exact=True).fill(value)
            button = page.get_by_role('button',name='Build stripes',exact=True)
            result = page.get_by_role('textbox',name='Result')
            preview = page.get_by_text('Stripe preview',exact=True)
            button.click()
            expect(result).to_have_value(expected)
            expect(preview).to_be_visible()
            assert preview.evaluate("(el) => getComputedStyle(el.nextElementSibling).backgroundImage.startsWith('repeating-linear-gradient')")
            assert page.evaluate("(value) => CSS.supports('background-image',value)",expected[len('background-image: '):-1])
            out = download(page,'Download CSS')
            assert out.suggested_filename.endswith('.css')
            assert out.path().read_text() == expected
            page.get_by_label('First HEX color',exact=True).fill('not-a-color')
            expect(result).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not violations, violations
        context.close()
        print(f'PASS {width}px: six guide links, four verified PNG and two exact CSS exports, invalid recovery, no overflow or observed private egress.')
    chromium.close()
