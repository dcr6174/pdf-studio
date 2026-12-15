"""Render new 1200x630 JPEG cards from a guide's local preview. Run from repo root."""
import argparse
import os
import re
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

STYLE = """
.mg .mg-bar,.mg .mg-crumbs,.mg .mg-cover .mg-cta,.mg .mg-cover p,.mg .mg-kicker svg {display:none}
.mg .mg-wrap{width:1200px!important;max-width:none!important;padding:0!important}.mg .mg-cover{padding:70px;height:630px;gap:44px;border-radius:0}
.mg .mg-cover h1{font-size:62px}.mg:lang(te) .mg-cover h1{font-size:53px}
.mg .mg-cover .mg-kicker{font:650 25px/1.4 'Outfit',var(--ui);gap:12px;margin-bottom:36px}
.mg .mg-cover .mg-kicker img{width:46px;height:46px;border-radius:12px}
.mg .mg-board{transform:scale(1.04)}.mg figcaption{font-size:16px}
"""


def render(page, origin, path, dest):
    response = page.goto(origin + path, wait_until='domcontentloaded')
    if not response.ok:
        raise RuntimeError(path)
    page.wait_for_selector('html[data-ready] .mg-cover')
    name = urlparse(page.locator('meta[property="og:image"]').get_attribute('content')).path
    if not re.fullmatch(r'/blog/editions/[a-z0-9-]+-v[0-9]+\.jpg', name):
        raise ValueError('Expected a versioned edition card for ' + path)
    target = dest / Path(name).name
    if target.exists():
        raise FileExistsError('Choose a new version for a published image or an empty output directory')
    page.add_style_tag(content=STYLE)
    page.evaluate("""()=>{
        const name=document.querySelector('.mg-switch .mg-language-name span').textContent;
        const badge=document.querySelector('.mg-kicker');
        badge.textContent='PDF Studio   /   '+name;
        badge.prepend(document.querySelector('.mg-brand img'));
    }""")
    page.evaluate('document.fonts.ready')
    page.evaluate("""()=>{
        const el=document.querySelector('h1');
        while(el.offsetHeight>388 && parseFloat(getComputedStyle(el).fontSize)>40)
            el.style.fontSize=(parseFloat(getComputedStyle(el).fontSize)-2)+'px';
    }""")
    if page.locator('.mg-cover h1').bounding_box()['height'] >= 400:
        raise ValueError('Headline too tall for card ' + path)
    page.locator('.mg-cover').screenshot(path=target, type='jpeg', quality=85, animations='disabled')
    print(target)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin', help='Local development or Worker origin')
    parser.add_argument('slug', help='English blog slug without slashes')
    parser.add_argument('--out', type=Path, default=Path('public/blog/editions'))
    args = parser.parse_args()
    origin = args.origin.rstrip('/')
    if urlparse(origin).hostname not in ('127.0.0.1', 'localhost') or not re.fullmatch('[a-z0-9-]+', args.slug):
        parser.error('Use a local server and a valid blog slug')
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        page = browser.new_page(viewport={'width':1200,'height':630}, reduced_motion='reduce',
                                service_workers='block', device_scale_factor=1, color_scheme='light')
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin + '/') else r.abort())
        page.goto(origin+'/blog/'+args.slug)
        page.wait_for_selector('html[data-ready] .mg-cover')
        paths = page.locator('.mg-switch a').evaluate_all('links=>links.map(a=>a.pathname)')
        if not paths:
            raise ValueError('Missing language links')
        for path in paths:
            render(page, origin, path, args.out)
        browser.close()
