"""Check six synthetic Batch 22 guide downloads through the production preview."""
import io
import os
from pathlib import Path
import re
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
samples = Path(__file__).resolve().parents[1] / 'public/samples/png-raster-b22'
clear = (0, 0, 0, 0)


def gray(level, alpha=255):
    return (level, level, level, alpha)


cases = [
    ('png-emboss', 'raise-a-flat-icon-wall-with-left-lit-relief', 'icon-wall', 'Emboss image',
     {'Light direction': 'Light from left', 'Relief strength (%)': 100}, (4, 2),
     list(map(gray, [128, 192, 192, 128, 128, 160, 160, 128]))),
    ('png-emboss', 'reverse-the-light-on-a-transparent-stamp', 'stamp-strip', 'Emboss image',
     {'Light direction': 'Light from bottom', 'Relief strength (%)': 100}, (3, 4),
     [clear, gray(128), gray(128), clear, gray(68), gray(128, 128), clear, gray(68), clear, clear, gray(128), gray(128)]),
    ('png-solarize', 'invert-poster-highlights-without-changing-shadows', 'poster-highlights', 'Solarize image',
     {'Brightness threshold': 192}, (5, 1), [gray(64), gray(191), gray(63), gray(31), clear]),
    ('png-solarize', 'cross-process-a-painted-swatch-strip', 'paint-swatch', 'Solarize image',
     {'Brightness threshold': 128}, (4, 1), [(0, 0, 255, 255), (0, 0, 255, 255), gray(0, 128), (255, 0, 0, 255)]),
    ('png-chroma-key', 'key-out-green-through-a-product-porthole', 'product-porthole', 'Remove screen color',
     {'Screen color': 'Green screen', 'Key tolerance': 32, 'Edge feather': 0, 'Spill reduction (%)': 0}, (5, 3),
     [clear if i not in {6, 8, 11, 12, 13} else (240, 0, 0, 255) for i in range(15)]),
    ('png-chroma-key', 'soften-a-blue-stage-edge-with-less-spill', 'blue-stage-edge', 'Remove screen color',
     {'Screen color': 'Blue screen', 'Key tolerance': 45, 'Edge feather': 100, 'Spill reduction (%)': 100}, (5, 1),
     [clear, (0, 0, 80, 128), (0, 0, 80, 255), (255, 0, 0, 128), clear]),
]


def feed(page, contents):
    page.locator('input[type=file]').set_input_files({
        'name': 'private-b22-png-fixture.png', 'mimeType': 'image/png', 'buffer': contents,
    })


def choose(page, key, value):
    if isinstance(value, str):
        page.locator('label').filter(has_text=key).locator('select').select_option(value)
    else:
        page.get_by_label(key, exact=True).fill(str(value))


def download(page, action, slug, expected_size, expected_pixels):
    page.get_by_role('button', name=action, exact=True).click()
    expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src', re.compile(r'^blob:'))
    with page.expect_download() as event:
        page.get_by_role('button', name='Download PNG', exact=True).click()
    assert event.value.suggested_filename == 'pdf-studio-' + slug + '.png'
    image = Image.open(io.BytesIO(event.value.path().read_bytes()))
    assert image.format == 'PNG' and image.size == expected_size
    actual = list(image.convert('RGBA').getdata())
    assert actual == expected_pixels, (slug, actual, expected_pixels)


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in (1366, 360):
        ctx = browser.new_context(viewport={'width': width, 'height': 800}, is_mobile=width == 360, has_touch=width == 360, accept_downloads=True)
        page = ctx.new_page()
        violations = []
        page.on('request', lambda req: violations.append(req.url) if req.method not in ('GET', 'HEAD', 'OPTIONS') or 'private-b22-png-fixture' in req.url else None)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda route: route.abort())
        for slug, guide, sample, action, options, size, expected in cases:
            g = '/utilities/guides/' + guide
            t = '/utilities/' + slug
            assert page.goto(origin + g).status == 200
            with page.expect_download() as event:
                page.locator('article a[download][href$="/' + sample + '.png"]').click()
            raw = event.value.path().read_bytes()
            assert raw == (samples / (sample + '.png')).read_bytes()
            page.locator('article a[href="' + t + '"]').first.click()
            page.wait_for_url(origin + t)
            expect(page.locator('main a[href="' + g + '"]').first).to_be_visible()
            expect(page.get_by_role('button', name=action, exact=True)).to_be_disabled()
            feed(page, raw)
            for key, value in options.items():
                choose(page, key, value)
            download(page, action, slug, size, expected)
            if sample == 'stamp-strip':
                choose(page, 'Light direction', 'Light from top')
                expect(page.get_by_role('textbox', name='Result')).to_have_value('')
                opposite = list(expected)
                opposite[4] = opposite[7] = gray(188)
                download(page, action, slug, size, opposite)
            feed(page, b'not a PNG')
            expect(page.get_by_role('textbox', name='Result')).to_have_value('')
            page.get_by_role('button', name=action, exact=True).click()
            expect(page.get_by_role('alert')).to_contain_text('PNG signature')
            page.get_by_role('button', name='Try sample', exact=True).click()
            expect(page.get_by_role('button', name='Download PNG', exact=True)).to_be_enabled()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        large = io.BytesIO()
        Image.new('RGBA', (4097, 1)).save(large, format='PNG')
        feed(page, large.getvalue())
        page.get_by_role('button', name='Remove screen color', exact=True).click()
        expect(page.get_by_role('alert')).to_contain_text('4,096 pixels per side')
        feed(page, bytes(8 * 1024 * 1024 + 1))
        page.get_by_role('button', name='Remove screen color', exact=True).click()
        expect(page.get_by_role('alert')).to_contain_text('8 MiB or smaller')
        assert not violations, violations
        ctx.close()
        print(f'PASS batch 22 PNG raster {width}px: six guide exports, signed relief, stale output, validation, recovery, no document overflow or observed private egress')
    browser.close()
