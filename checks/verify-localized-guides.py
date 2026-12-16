"""Run from the repository root against a locally built Worker.
Requires Python Playwright, Chromium and PyMuPDF. Set GUIDE_AXE to a local axe.min.js.
The original Merge exercise has a companion test in verify-merge-guide.py.
"""
import os
import runpy
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

pilot = runpy.run_path(str(Path(__file__).with_name('verify-merge-guide.py')))
origin = sys.argv[1].rstrip('/')
assert urlparse(origin).hostname in ('127.0.0.1', 'localhost')
tags = pilot['TAGS']
widths = pilot['WIDTHS']
_built, _generated = 'dist/client/sitemap.xml', 'public/sitemap.xml'
_sitemap = _built if os.path.exists(_built) and (not os.path.exists(_generated) or os.path.getmtime(_built) >= os.path.getmtime(_generated)) else _generated
routes = [urlparse(n.text).path for n in ET.parse(_sitemap).iter() if n.tag.endswith('}loc')]
prefix = '/' + next(lang for lang in tags if lang != 'en')
slugs = sorted(path[len(prefix):] for path in routes if path.startswith(prefix + '/blog/'))
assert pilot['SLUG'] in slugs and len(slugs) > 1
slugs.remove(pilot['SLUG'])


def test_edition(p, slug, locale):
    versions = {tag: ('' if lang == 'en' else '/' + lang) + slug for lang, tag in tags.items()}
    path = versions[tags[locale]]
    response = p.goto(origin + path, wait_until='domcontentloaded')
    assert response.status == 200 and not response.request.redirected_from, path
    p.wait_for_selector('html[data-ready]')
    expect(p.locator('html')).to_have_attribute('lang', tags[locale])
    expect(p.locator('h1')).to_have_text(p.title())
    links = p.locator('head link[rel=alternate][hreflang]')
    assert links.count() == len(tags) + 1
    assert links.evaluate_all("ls=>Object.fromEntries(ls.map(a=>[a.hreflang,a.href]))") == {
        tag: pilot['SITE'] + target for tag, target in {**versions, 'x-default': slug}.items()
    }, path
    assert p.locator('.mg-steps li').count() == 3
    assert p.locator('#tips li').count() >= 3
    assert p.locator('.mg-switch a').evaluate_all(
        "ls=>Object.fromEntries(ls.map(a=>[a.hreflang,a.pathname]))") == versions
    assert all(h in routes and (h.startswith('/blog/') if locale == 'en' else h.startswith('/'+locale+'/blog/'))
               for h in p.locator('#more a').evaluate_all('ls=>ls.map(a=>a.pathname)'))
    for mode in ('light', 'dark'):
        if p.locator('html').get_attribute('data-theme') != mode:
            p.locator('.mg-theme').click()
        expect(p.locator('html')).to_have_attribute('data-theme', mode)
        for width in widths:
            pilot['layout'](p, locale, mode, width)
        if os.getenv('GUIDE_AXE'):
            if not p.evaluate('!!window.axe'):
                p.add_script_tag(path=os.environ['GUIDE_AXE'])
            problems = p.evaluate("""async()=> (await axe.run(document.querySelector('.mg'),{
                runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}))
                .violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>[n.target,n.failureSummary])])""")
            assert not problems, (path, mode, problems)
    p.set_viewport_size({'width': 390 if locale in ('te', 'zh-cn', 'hi') else 1280, 'height': 860})
    for figure in p.locator('.mg-board, .mg-story').all():
        figure.locator('button').first.click()
        expect(figure).to_have_attribute('data-playing', 'false')
        figure.locator('button').last.click()
        expect(figure).to_have_attribute('data-playing', 'true')
    p.emulate_media(reduced_motion='reduce')
    expect(p.locator('.mg-player').first).to_be_hidden()
    for link in p.locator('.mg-toc a').all():
        link.click()
        assert p.url.endswith(link.get_attribute('href'))
    for item in p.locator('#questions details').all():
        item.locator('summary').click()
        expect(item.locator('p')).to_be_visible()
    p.locator('.mg-toc a[href="#practice"]').click()
    status = p.locator('#practice [role=status]')
    answers = []
    for choice in p.locator('.mg-choices button').all():
        choice.click()
        expect(choice).to_have_attribute('aria-pressed', 'true')
        expect(status).not_to_be_empty()
        answers.append(status.get_attribute('data-pass'))
        p.locator('#practice .mg-actions button').click()
        expect(status).to_be_empty()
        assert not p.locator('.mg-choices [aria-pressed=true]').count()
    assert sorted(answers) == ['false', 'false', 'true'], (path, answers)
    p.locator('.mg-toc a[href="#practice"]').click()
    p.locator('.mg-switch summary').click()
    target = list(versions.values())[(list(tags).index(locale)+1) % len(tags)]
    link = p.locator('.mg-switch a').nth((list(tags).index(locale)+1) % len(tags))
    expect(link).to_have_attribute('href', target+'#practice')
    link.click()
    p.wait_for_url(origin+target+'#practice')
    p.wait_for_selector('html[data-ready]')
    expect(p.locator('#practice')).to_be_in_viewport()
    p.emulate_media(reduced_motion='no-preference')
    print('PASS', path, 'themes, widths, exercise, FAQs, controls, section switch', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                     args=['--disable-dev-shm-usage', '--disable-gpu'])
        ctx = browser.new_context(service_workers='block')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith((origin+'/', 'blob:', 'data:'))
                  else r.abort())
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)[:180]))
        page.set_default_timeout(20000)
        for article in slugs:
            for language in tags:
                print('Checking', article, language, flush=True)
                test_edition(page, article, language)
                assert not errors, errors
        print('PASS',len(slugs)*len(tags)*len(widths)*2, 'layout combinations')
        browser.close()
