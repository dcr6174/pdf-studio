"""Run against an isolated production build with platform-worker.mjs.
Requires Playwright, PyMuPDF and Pillow. Only generated documents are opened.
"""
import io
import os
import re
import sys
import traceback
import zipfile
from pathlib import Path

import fitz
from PIL import Image
from playwright.sync_api import expect, sync_playwright

base = os.environ.get('STUDIO_TEST_URL') or sys.argv[1]
root = Path(os.environ.get('STUDIO_QA', '/tmp'))
errors = []


def pdf(tag, pages, locked=False):
    with fitz.open() as doc:
        for i in range(pages):
            page = doc.new_page(width=320, height=410)
            page.insert_text((35, 65 if pages == 5 else 135), f'{tag} PAGE {i+1}')
        data = doc.tobytes(encryption=fitz.PDF_ENCRYPT_AES_256, user_pw='test', owner_pw='owner') if locked else doc.tobytes()
    return dict(name=tag+'.pdf', mimeType='application/pdf', buffer=data)


original, revised = pdf('Original', 5), pdf('Revised', 3)
expired = dict(revised, name='Expired.pdf')
secondary = ['overlay-pdf', 'insert-pdf-pages', 'add-pdf-attachment', 'add-pdf-background']


def get_download(p, locator='.merge-result-download'):
    with p.expect_download(timeout=25000) as download:
        p.locator(locator).first.click(timeout=25000)
    return download.value.path().read_bytes()


def choose_extra(p, data):
    with p.expect_file_chooser() as picker:
        p.locator('.np-extra button').first.click()
    picker.value.set_files(data)


def check(p, slug):
    route = '/lab/' if slug in ('image-compressor', 'daily-mood-canvas') else '/tools/'
    p.goto(base + route + slug, wait_until='networkidle', timeout=40000)
    file = p.locator('input[type=file]').first
    if slug in secondary:
        file.set_input_files(original)
        choose_extra(p, expired)
        expect(p.locator('#np-extra-error')).to_contain_text('no longer available')
        choose_extra(p, revised)
        expect(p.locator('.np-extra-row')).to_contain_text('Revised.pdf')
        p.locator('.np-run').click()
        with fitz.open(stream=get_download(p), filetype='pdf') as out:
            assert len(out) == (8 if slug == 'insert-pdf-pages' else 5)
            if slug == 'insert-pdf-pages':
                assert 'Revised PAGE 1' in out[1].get_text() and 'Original PAGE 2' in out[4].get_text()
            elif slug == 'add-pdf-attachment':
                assert out.embfile_get(0) == revised['buffer']
            else:
                assert all('Original PAGE' in page.get_text() and 'Revised PAGE 1' in page.get_text() for page in out)
    elif slug == 'pdf-reading-order-review':
        file.set_input_files(dict(original, buffer=b''))
        expect(p.get_by_text('This file is empty', exact=False).first).to_be_visible()
        file.set_input_files(original)
        expect(p.get_by_text('No tags found', exact=False).first).to_be_visible()
        expect(p.locator('body')).to_contain_text('Original PAGE 1')
        p.get_by_role('button', name='Next', exact=True).click()
        expect(p.locator('body')).to_contain_text('Original PAGE 2')
    elif slug == 'compare-pdfs':
        file.set_input_files([original, expired])
        expect(p.locator('.error-panel')).to_contain_text('Revised PDF')
        file.set_input_files([original, revised])
        expect(p.get_by_role('button', name='Download revised PDF').first).to_be_visible()
        p.locator('button:visible').filter(has_text='Create comparison PDF').first.click()
        with fitz.open(stream=get_download(p), filetype='pdf') as out:
            assert len(out) == 5
            for i, page in enumerate(out):
                assert 'Original' in page.get_text() and 'Revised' in page.get_text()
                assert len(page.get_images()) == (2 if i < 3 else 1)
                assert ('No corresponding page' in page.get_text()) == (i >= 3)
    elif slug.startswith('compress-pdf'):
        file.set_input_files(original)
        p.locator('button.primary:visible').filter(has_text='Compress PDF').first.click()
        data = get_download(p)
        assert data == original['buffer'], (len(data), len(original['buffer']))
        expect(p.locator('.compression-savings-ring')).to_have_count(0)
        if slug != 'compress-pdf':
            expect(p.locator('#export-result-heading')).to_have_text('Already below target')
    elif slug == 'pdf-to-powerpoint':
        file.set_input_files(original)
        p.locator('button.primary:visible').filter(has_text='Convert to PowerPoint').first.click()
        with zipfile.ZipFile(io.BytesIO(get_download(p))) as archive:
            slides = [n for n in archive.namelist() if re.fullmatch(r'ppt/slides/slide[0-9]+[.]xml', n)]
            assert len(slides) == 5, slides
    elif slug == 'unlock-pdf':
        file.set_input_files(pdf('Locked', 1, True))
        expect(p.get_by_text('Enter the current password', exact=False).first).to_be_visible()
        action = p.get_by_role('button', name='Remove password', exact=True).first
        expect(action).to_be_disabled()
        p.locator('input[type=password]').first.fill('test')
        action.click()
        with fitz.open(stream=get_download(p), filetype='pdf') as out:
            assert not out.needs_pass and 'Locked PAGE 1' in out[0].get_text()
    elif slug == 'merge-pdf':
        p.locator('.dropzone').first.evaluate("""el=>{
          const dt=new DataTransfer();
          dt.items.add(new File(['image'],'photo.jpg',{type:'image/jpeg'}));
          el.dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:dt,cancelable:true}));
        }""")
        expect(p.locator('.error-panel')).to_contain_text('Choose PDF files only')
        expect(p.locator('.error-panel')).to_be_in_viewport()
    elif slug == 'daily-mood-canvas':
        expect(p.get_by_role('button', name='How to use the canvas')).to_be_in_viewport(ratio=.99)
        p.get_by_role('button', name='How to use the canvas').click()
        expect(p.get_by_role('dialog').get_by_text('How it works')).to_be_visible()
        p.get_by_role('button', name='Back to drawing').click()
        expect(p.get_by_role('dialog')).not_to_be_visible()
        for width, height in [(320, 680), (360, 740), (390, 844), (430, 880), (768, 900), (844, 390), (1280, 800)]:
            p.set_viewport_size({'width': width, 'height': height})
            for control in p.locator('.mood-lab button:visible, .mood-brand a').all():
                expect(control).to_be_in_viewport(ratio=.99)
            assert p.locator('.mood-brand strong').evaluate('e=>e.scrollWidth<=e.clientWidth'), width
    elif slug == 'image-compressor':
        file.set_input_files('public/test-fixtures/scan.jpg')
        p.get_by_role('button', name='Compress images', exact=True).click()
        data = get_download(p, 'a[download]:visible')
        with Image.open(io.BytesIO(data)) as out:
            out.load()
            assert out.size == (1200, 1600)
            assert len(data) < Path('public/test-fixtures/scan.jpg').stat().st_size
    expect(p.locator('#startup-guard')).to_have_count(0)
    assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in [1280, 360]:
        for slug in sys.argv[2:] or secondary + ['pdf-reading-order-review', 'compare-pdfs', 'compress-pdf-to-50kb',
                'compress-pdf-to-100kb', 'compress-pdf-to-200kb', 'pdf-to-powerpoint', 'unlock-pdf', 'merge-pdf', 'image-compressor', 'daily-mood-canvas']:
            page = browser.new_page(viewport={'width': width, 'height': 800}, is_mobile=width < 500, has_touch=width < 500)
            page.set_default_timeout(8000)
            events = []
            page.on('pageerror', lambda exc: events.append(str(exc)[:150]))
            page.add_init_script("""const read = File.prototype.arrayBuffer;
              File.prototype.arrayBuffer = function(){
                return this.name==='Expired.pdf' ? Promise.reject(new DOMException('file unavailable','NotFoundError')) : read.call(this);
              };""")
            try:
                check(page, slug)
                assert not events, events
                print('PASS', width, slug, flush=True)
            except Exception:
                print('FAIL', width, slug, events, flush=True)
                traceback.print_exc()
                errors.append((width, slug))
                page.screenshot(path=str(root / f'failure-{slug}-{width}.png'))
            finally:
                page.close()
    browser.close()
assert not errors, errors
