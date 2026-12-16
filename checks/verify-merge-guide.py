"""Run against a built Worker with Playwright, Chromium and PyMuPDF.

python checks/verify-merge-guide.py http://127.0.0.1:8787
Optional CHROMIUM_PATH, GUIDE_SHOTS (directory), GUIDE_AXE (local axe.min.js).
"""
import argparse
import json
import os
import re
from pathlib import Path
from urllib.parse import urlparse

import fitz
from playwright.sync_api import expect, sync_playwright

SITE = 'https://pdf-studio.in'
SLUG = '/blog/how-to-merge-pdf-files'
TAGS = {'en': 'en', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW', 'hi': 'hi', 'te': 'te'}
WIDTHS = [320, 360, 390, 430, 768, 1024, 1440, 1920]
LANGUAGES = list(TAGS)
MARKERS = ['A1', 'A2', 'A3', 'B1', 'B2']


def path(locale):
    return ('' if locale == 'en' else '/' + locale) + SLUG


def order(payload):
    with fitz.open(stream=payload, filetype='pdf') as pdf:
        return [p.get_text().splitlines()[0].strip() for p in pdf]


def metadata(page, locale):
    primary = SITE + path(locale)
    assert page.locator('html').get_attribute('lang') == TAGS[locale]
    expect(page.locator('h1')).to_have_count(1)
    assert page.locator('head link[rel=canonical]').get_attribute('href') == primary
    alternates = page.locator('head link[hreflang]').evaluate_all(
        'list=>Object.fromEntries(list.map(a=>[a.hreflang,a.href]))')
    assert alternates == {**{TAGS[l]: SITE + path(l) for l in TAGS}, 'x-default': SITE + SLUG}, alternates
    def meta(key):
        return page.locator(f'head meta[name="{key}"],head meta[property="{key}"]').get_attribute('content')
    assert meta('og:url') == primary
    assert meta('og:title') == meta('twitter:title') == page.title()
    assert meta('og:description') == meta('twitter:description') == meta('description')
    card_version = 'v3' if locale == 'te' else 'v1'
    card = '/blog/editions/merge-hi-v2.jpg' if locale == 'hi' else f'/blog/merge-guide/{locale}-{card_version}.jpg'
    assert meta('og:image') == meta('twitter:image') == SITE + card
    names = ['English', '简体中文 (Simplified Chinese)', '繁體中文 (Traditional Chinese)', 'हिन्दी (Hindi)', 'తెలుగు (Telugu)']
    expect(page.locator('.mg-switch a .mg-language-name')).to_have_text(names)
    expect(page.locator('.mg-switch summary .mg-language-name')).to_have_text(names[LANGUAGES.index(locale)])
    if locale == 'te':
        expect(page.locator('h1')).to_have_text('PDF ఫైళ్లు ఒకటిగా కావాలా? ఇలా మెర్జ్ చేయండి')
        expect(page.locator('#details')).to_contain_text('Make fields read-only')
        assert page.evaluate('''async () => {
            await document.fonts.ready;
            const heading = document.querySelector('.mg h1');
            return getComputedStyle(heading).fontFamily.includes('Guide Telugu') &&
                [...document.fonts].some(f => f.family.includes('Guide Telugu') && f.status === 'loaded');
        }''')
    assert meta('og:locale') == {'en':'en_IN','zh-cn':'zh_CN','zh-tw':'zh_TW','hi':'hi_IN','te':'te_IN'}[locale]
    data = json.loads(page.locator('.mg script[type="application/ld+json"]').text_content())['@graph']
    article, crumbs = data
    assert article['inLanguage'] == TAGS[locale] and article['headline'] == page.title()
    assert article['url'] == primary == crumbs['itemListElement'][-1]['item']
    assert article['image'] == meta('og:image')
    assert page.locator('.mg-steps li').count() == 3
    assert page.locator('#details h3').count() == 3
    assert page.locator('#questions details').count() == 3
    assert page.locator('#tips li').count() == 4
    prefix = '/' + locale if locale in ('hi', 'te') else ''
    assert page.locator(f'.mg a[href="{prefix}/tools/merge-pdf"]').count() == 3
    assert page.locator('.mg a[download]').count() == 2
    for text in ['Merge 2 files','Download merged PDF','Edit pages']:
        expect(page.locator('.mg-steps')).to_contain_text(text)
    return page.title()


def layout(page, locale, mode, width):
    page.set_viewport_size({'width':width,'height':860})
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(65)
    issues = page.evaluate("""()=>{
      const root=document.querySelector('.mg'), items=[...root.querySelectorAll('h1,h2,h3,p,a,button,li,summary,.mg-sequence,.mg-cover,.mg-board,.mg-switch')];
      const failures=[];
      if (root.matches(':lang(hi),:lang(te)')) {
        for (const el of root.querySelectorAll('h1,h2,h3,.mg-steps p,.mg-primary,.mg-switch summary .mg-language-name')) {
          const css=getComputedStyle(el);
          if (parseFloat(css.lineHeight)<1.7*parseFloat(css.fontSize)-0.05) failures.push(['line height',el.className]);
        }
      }
      if (root.matches(':lang(te)')) {
        for (const el of root.querySelectorAll('.mg-body, .mg-steps p, .mg-cover p, #questions summary')) {
          const css=getComputedStyle(el), target=el.matches('summary') ? 1.7 : 1.8;
          if (Math.abs(parseFloat(css.lineHeight)/parseFloat(css.fontSize)-target)>0.01 || css.wordBreak!=='normal')
            failures.push(['Telugu typography',el.className,css.lineHeight,css.wordBreak]);
        }
      }
      if (document.documentElement.scrollWidth>innerWidth+1) failures.push('page overflow');
      for (const e of items) {
        const r=e.getBoundingClientRect();
        if (!r.width || !r.height || (e.closest('details:not([open])') && !e.matches('summary'))) continue;
        if(r.left < -1 || r.right>innerWidth+1 || (e.clientWidth && e.scrollWidth>e.clientWidth+2))failures.push([e.tagName,e.className,e.textContent.slice(0,25),r.left,r.right,e.scrollWidth,e.clientWidth]);
        if (e.matches('button,summary') && r.height<43) failures.push(['short target',e.textContent,r.height]);
      }
      const a=root.querySelector('.mg-brand').getBoundingClientRect(),b=root.querySelector('.mg-controls').getBoundingClientRect();
      if(a.right>b.left) failures.push('header overlap');
      return failures;
    }""")
    assert not issues, (locale, mode, width, issues)
    if os.getenv('GUIDE_SHOTS'):
        dest = Path(os.environ['GUIDE_SHOTS'])
        dest.mkdir(exist_ok=True, parents=True)
        page.screenshot(path=dest/f'{locale}-{mode}-{width}.png',full_page=True)


def interactions(page):
    for link in page.locator('.mg-toc a').all():
        link.click()
        assert page.url.endswith(link.get_attribute('href'))
    for item in page.locator('#questions details').all():
        item.locator('summary').click()
        expect(item.locator('p')).to_be_visible()
        item.locator('summary').click()
    for figure in page.locator('.mg-board, .mg-story').all():
        buttons=figure.locator('button')
        buttons.first.click()
        expect(figure).to_have_attribute('data-playing','false')
        buttons.last.click()
        expect(figure).to_have_attribute('data-playing','true')
    box=page.locator('#practice')
    rows=box.locator('li')
    verify=box.locator('.mg-primary')
    status=box.get_by_role('status')
    verify.click()
    expect(status).not_to_be_empty()
    expect(status).to_have_attribute('data-pass','false')
    rows.nth(1).locator('button').press('Enter')
    expect(status).to_be_empty()
    expect(box.locator('.mg-sequence span')).to_have_text(MARKERS)
    verify.click()
    expect(status).to_have_attribute('data-pass','true')
    box.locator('.mg-actions button').last.click()
    expect(status).to_be_empty()
    expect(rows.first).to_contain_text('PDF B')
    rows.nth(1).drag_to(rows.first)
    expect(rows.first).to_contain_text('PDF A')
    verify.click()
    expect(status).to_have_attribute('data-pass','true')
    page.locator('.mg-switch summary').press('Enter')
    expect(page.locator('.mg-switch a')).to_have_count(5)
    assert page.locator('.mg-switch nav').evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    page.keyboard.press('Escape')
    expect(page.locator('.mg-switch nav')).not_to_be_visible()


def run(browser, origin, args):
    ctx=browser.new_context(viewport={'width':1440,'height':860}, service_workers='block')
    # Keep third-party metrics and ad requests out of automated local tests.
    if '127.0.0.1' in origin or 'localhost' in origin:
        ctx.route('**/*',lambda route: route.continue_() if route.request.url.startswith(
                  (origin+'/', 'blob:', 'data:')) else route.abort())
    p=ctx.new_page()
    p.set_default_timeout(60000)
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)[:200]))
    titles=set()
    for locale in TAGS:
        response=p.goto(origin+path(locale),wait_until='domcontentloaded',timeout=120000)
        assert response and response.status==200 and not response.request.redirected_from
        p.wait_for_selector('html[data-ready]')
        titles.add(metadata(p,locale))
        assert re.search(r'<html[^>]*lang="'+TAGS[locale]+'"',response.text())
        assert 'hreflang=' in response.text().lower().split('</head>')[0]
        if not args.smoke:
            for mode in ('light','dark'):
                if p.locator('html').get_attribute('data-theme')!=mode:
                    p.locator('.mg-theme').click()
                expect(p.locator('html')).to_have_attribute('data-theme',mode)
                for width in WIDTHS:
                    layout(p,locale,mode,width)
                if os.getenv('GUIDE_AXE'):
                    if not p.evaluate('!!window.axe'):
                        p.add_script_tag(path=os.environ['GUIDE_AXE'])
                    problems=p.evaluate("""async()=> (await axe.run(document.querySelector('.mg'),{
                    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}))
                    .violations.map(x=>[x.id,x.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])])""")
                    assert not problems, (locale,mode,problems)
        p.set_viewport_size({'width':390 if locale in ('te','zh-cn') else 1280,'height':860})
        interactions(p)
        p.emulate_media(reduced_motion='reduce')
        expect(p.locator('.mg-player').first).to_be_hidden()
        assert p.locator('.mg-board .mg-sequence span').first.evaluate("e=>getComputedStyle(e).animationName")=='none'
        p.emulate_media(reduced_motion='no-preference')
        print('PASS',locale, 'metadata, controls, FAQ, anchors, drag, keyboard, reduced motion',flush=True)
    assert len(titles)==5
    p.locator('.mg-toc a[href="#practice"]').click()
    p.wait_for_timeout(500)
    p.locator('.mg-switch summary').click()
    target=p.locator('.mg-switch a[hreflang="zh-TW"]')
    expect(target).to_have_attribute('href',path('zh-tw')+'#practice')
    target.click()
    p.wait_for_url(origin+path('zh-tw')+'#practice')
    p.wait_for_selector('html[data-ready]')
    expect(p.locator('#practice')).to_be_in_viewport()
    assert p.evaluate("localStorage.getItem('pdf-studio.merge-guide.language')")=='zh-tw'
    print('PASS section and language persisted across page change',flush=True)
    for i,labels in enumerate([MARKERS[:3],MARKERS[3:]]):
        with p.expect_download() as dl:
            p.locator('.mg-files [download]').nth(i).click()
        assert order(dl.value.path().read_bytes())==labels
    assert not errors, errors
    print('PASS both reference files, 3 + 2 pages',flush=True)
    if not args.smoke:
        print('PASS 5 languages × 8 widths × 2 themes',flush=True)
    ctx.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin')
    parser.add_argument('--smoke',action='store_true',help='Skip the layout matrix')
    args=parser.parse_args()
    expect.set_options(timeout=30000)
    with sync_playwright() as pw:
        options={}
        if os.getenv('GUIDE_PROXY'):
            options['proxy']={'server':os.environ['GUIDE_PROXY']}
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=[
            '--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],**options)
        try:
            run(browser,args.origin.rstrip('/'),args)
        finally:
            browser.close()
