"""Local-only end-to-end checks for the two translated PDF workspaces.
Run after build:public with Playwright, Chromium and PyMuPDF installed.
"""
import base64
import io
import os
import sys
import tempfile
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

import fitz
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip('/')
assert urlsplit(base).hostname in ('localhost', '127.0.0.1')
root = Path('public')
sample = 'examples/verified-tools/'
fixtures = {
    'merge-pdf': ['blog/alternate-and-mix/source-A.pdf', 'blog/alternate-and-mix/source-B.pdf'],
    'split-pdf': ['examples/guide-intent/select-chapter-input.pdf'],
    'compress-pdf': [sample + 'compress-input.pdf'],
    'pdf-to-word': [sample + 'word-input.pdf'],
    'word-to-pdf': ['test-fixtures/source.docx'],
    'jpg-to-pdf': ['blog/editions/receipt-01.jpg', 'blog/editions/receipt-02.jpg'],
    'pdf-to-jpg': ['test-fixtures/jpg.pdf'],
    'edit-pdf-text': ['test-fixtures/native-text.pdf'],
    'sign-pdf': ['test-fixtures/sign.pdf'],
    'delete-pdf-pages': [sample + 'organize-input.pdf'],
    'rotate-pdf': ['test-fixtures/rotate.pdf'],
    'protect-pdf': ['test-fixtures/encrypt.pdf'],
    'unlock-pdf': [],
    'ocr-pdf': [],
    'read': [sample + 'word-input.pdf'],
}
password='local-test-8731'

def make_scan(folder):
    with fitz.open() as src, fitz.open() as out:
        page = src.new_page(width=480, height=280)
        page.insert_text((28,100), 'ORANGE GARDEN', fontsize=32)
        page.insert_text((28,170), '13579', fontsize=30)
        dest = out.new_page(width=480,height=280)
        dest.insert_image(dest.rect,pixmap=page.get_pixmap(matrix=fitz.Matrix(2,2)))
        out.save(folder/'scan.pdf')


def regional_scan(p, lang):
    font, phrase = ('Devanagari', 'भारत सरकार दिल्ली') if lang=='hi' else ('Telugu', 'తెలుగు భాష తెలుగు')
    image = p.evaluate('''async ([font, phrase]) => {
        const face = new FontFace("ScanFixture", "url(/fonts/editing/NotoSans"+font+"-Regular.ttf)");
        document.fonts.add(await face.load());
        const c = document.createElement('canvas');
        c.width = 1180;
        c.height = 400;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0,0,c.width,c.height);
        ctx.fillStyle = "black";
        ctx.font = "80px ScanFixture";
        ctx.fillText(phrase,90,180);
        return c.toDataURL().split(",")[1];
    }''',[font,phrase])
    with fitz.open() as doc:
        page = doc.new_page(width=590,height=200)
        page.insert_image(page.rect,stream=base64.b64decode(image))
        return dict(name='scan.pdf',mimeType='application/pdf',buffer=doc.tobytes())

def test(browser, slug, lang, folder, regional=False):
    path = '/read' if slug == 'read' else '/tools/'+slug
    url = base+'/'+lang+path
    ctx = browser.new_context(viewport={'width':390 if lang=='te' else 1280,'height':850},
                              service_workers='block',reduced_motion='reduce')
    errors=[]
    calls=[]
    def filter_request(route):
        req=route.request
        if req.method not in ('GET','HEAD') or not req.url.startswith((base+'/', 'blob:', 'data:')):
            calls.append((req.method,req.url[:100]))
            return route.abort()
        route.continue_()
    ctx.route('**/*',filter_request)
    p=ctx.new_page()
    p.set_default_timeout(16000)
    p.on('pageerror', lambda e:errors.append(str(e)[:180]))
    try:
        response=p.goto(url,wait_until='domcontentloaded')
        assert response.status==200 and p.url==url and not response.request.redirected_from
        p.wait_for_selector('html[data-ready]')
        assert p.locator('html').get_attribute('lang')==lang
        assert p.locator('head link[rel=alternate][hreflang]').count()==4
        assert p.locator('.lt-locales a').count()==3
        assert p.locator('.lt-help li').count()==3
        for w in [320,390,768,1440]:
            p.set_viewport_size({'width':w,'height':825})
            p.evaluate('document.fonts.ready')
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),w
        p.set_viewport_size({'width':390 if lang=='te' else 1280,'height':850})
        paths=[str((root/f).resolve()) for f in fixtures[slug]]
        if slug=='ocr-pdf':paths=[regional_scan(p,lang) if regional else str(folder/'scan.pdf')]
        if slug=='unlock-pdf':paths=[str(folder/'locked.pdf')]
        pick=p.locator('.lt-drop button')
        with p.expect_file_chooser() as chooser:pick.click()
        chooser.value.set_files(paths)
        p.wait_for_selector('.lt-files,.lt-reader,.lt-error')
        assert not p.locator('.lt-error').count(),p.locator('main').inner_text()[:430]
        if slug=='read':
            p.locator('.lt-reader canvas').wait_for()
            q=p.locator('[type=search]')
            q.fill('1234567890')
            expect(p.locator('mark').first).to_be_visible()
            p.locator('.lt-reader .lt-row button').nth(1).click()
            expect(p.locator('input[type=number]')).to_have_value('2')
            assert not errors and not [req for req in calls if req[0]=="POST"],(errors,calls)
            return
        run=p.locator('[data-run]')
        if regional:
            p.locator('[name=wordLanguage]').select_option('hin' if lang=='hi' else 'tel')
        if slug in ['split-pdf','delete-pdf-pages']:
            run.click()
            expect(p.locator('.lt-error')).to_be_visible()
            p.locator('[name=range]').fill('3-4' if slug=='split-pdf' else '3')
        if slug=='compress-pdf':p.locator('[name=compressTarget]').fill('200')
        if slug=='merge-pdf':
            p.locator('.lt-files button').nth(1).click()
            assert 'source-B' in p.locator('.lt-files strong').first.inner_text()
            p.locator('.lt-files button').nth(1).click()
        if slug=='edit-pdf-text':
            choice=p.locator('option').filter(has_text='1234567890').first
            choice.wait_for(state="attached",timeout=30000)
            p.locator('.lt-work select').select_option(choice.get_attribute('value'))
            field=p.locator('.lt-work input[type=text]')
            field.fill(field.input_value().replace('1234567890','1234567891'))
        if slug=='sign-pdf':
            p.locator('.lt-row button').nth(1).click()
            p.locator('.lt-preview canvas').wait_for()
            p.locator('.lt-sign input[type=text]').fill('A.B.')
            p.locator('.lt-preview').click()
        if slug=='protect-pdf':
            p.locator('[name=password]').fill(password)
            run.click()
            expect(p.locator('.lt-error')).to_be_visible()
            p.locator('[name=confirm]').fill(password)
        if slug=='unlock-pdf':
            p.locator('[name=password]').fill('wrong')
            run.click()
            expect(p.locator('.lt-error')).to_be_visible()
            p.locator('[name=password]').fill(password)
        if slug=='rotate-pdf':
            p.locator('[name=range]').fill('1')
            p.locator('[name=angle]').select_option('180')
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        run.click()
        p.wait_for_selector('.lt-result a[download][href], .lt-error',timeout=100000)
        assert not p.locator('.lt-error').count(),p.locator('.lt-error').inner_text()
        with p.expect_download() as download:p.locator('.lt-result a[download]').first.click()
        data=Path(download.value.path()).read_bytes()
        assert len(data)>100
        if slug=='pdf-to-word':
            doc=zipfile.ZipFile(io.BytesIO(data)).read('word/document.xml').decode()
            assert '1234567890' in doc and doc.index('WORD-1')<doc.index('WORD-6')
        elif slug=='pdf-to-jpg':
            assert len([n for n in zipfile.ZipFile(io.BytesIO(data)).namelist() if n.endswith('.jpg')])==6
        else:
            with fitz.open(stream=data,filetype='pdf') as doc:
                if slug=='protect-pdf':
                    assert doc.needs_pass and doc.authenticate(password)
                    (folder/'locked.pdf').write_bytes(data)
                else:assert not doc.needs_pass
                texts=[page.get_text() for page in doc]
                if slug=='merge-pdf':assert len(doc)==5 and all(k in v for k,v in zip(['A1','A2','A3','B1','B2'],texts))
                if slug=='split-pdf':assert len(doc)==2 and 'Chapter 1' in texts[0] and 'Chapter 2' in texts[1]
                if slug=='compress-pdf':assert len(doc)==6 and '1234567890' in texts[0]
                if slug=='delete-pdf-pages':assert len(doc)==5 and all('ORGANIZE-'+str(i) in v for i,v in zip([1,2,4,5,6],texts))
                if slug=='edit-pdf-text':assert '1234567891' in texts[0] and '1234567890' not in texts[0]
                if slug=='sign-pdf':assert doc[1].get_images() and not doc[0].get_images()
                if slug=='jpg-to-pdf':assert len(doc)==2 and all(page.get_images() for page in doc)
                if slug=='word-to-pdf':assert ''.join(texts).index('Alpha chapter')<''.join(texts).index('Delta chapter')
                if slug=='rotate-pdf':
                    with fitz.open(paths[0]) as before:
                        assert doc[0].rotation==(before[0].rotation+180)%360
                        assert doc[1].rotation==before[1].rotation
                if regional:
                    transcript = p.locator('.lt-result pre').inner_text().strip()
                    assert ('भारत' if lang=='hi' else 'తెలుగు') in transcript,transcript
                    assert texts[0].strip()==transcript,(texts,transcript)
                elif slug=='ocr-pdf':assert 'ORANGE' in texts[0] and '13579' in texts[0],texts[0][:100]
        assert not errors, errors
        assert not [entry for entry in calls if entry[0]=='POST' and entry[1].startswith(base)], calls
    except Exception:
        print('State',slug, errors, p.locator('body').inner_text()[:510],calls[:3],flush=True)
        raise
    finally:ctx.close()

if __name__=='__main__':
    failures=[]
    with sync_playwright() as pw,tempfile.TemporaryDirectory() as d:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-dev-shm-usage','--disable-gpu'])
        folder=Path(d)
        make_scan(folder)
        for lang in ['hi','te']:
            for slug in sys.argv[2:] or fixtures:
                try:
                    test(browser,slug,lang,folder)
                    if slug=='ocr-pdf':
                        test(browser,slug,lang,folder,regional=True)
                    print('PASS',lang,slug,flush=True)
                except Exception as e:
                    import traceback
                    traceback.print_exc(limit=3)
                    failures.append((lang,slug,str(e)[:180]))
        browser.close()
    assert not failures, failures
