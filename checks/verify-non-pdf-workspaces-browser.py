"""Exercise local workspace actions and independently read generated artifacts."""
from io import BytesIO
import os
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect

origin = sys.argv[1].rstrip('/')
fixture = Path(__file__).resolve().parents[1] / 'public/test-fixtures/scan.png'


def check_workspaces(page):
    def visit(path):
        assert page.goto(origin + path).status == 200
        page.wait_for_function("() => JSON.parse(localStorage.getItem('pdf-studio-visited-tools')||'[]')[0]===location.pathname")
        expect(page.locator('.ws-bar')).to_have_count(1)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), path

    def button(name):
        return page.get_by_role('button', name=name, exact=True)

    visit('/utilities/km-to-miles')
    button('Convert a list').click()
    column = page.locator('#unit-list')
    column.fill('1.609344\noops')
    expect(button('Save TSV')).to_be_disabled()
    column.fill('1.609344\n\n3.218688')
    with page.expect_download() as event:
        button('Save TSV').click()
    lines = Path(event.value.path()).read_text().splitlines()
    assert [float(row.split('\t')[1]) for row in lines[1:]] == [1, 2]
    button('Swap units').click()
    expect(column).to_have_value('1.609344\n\n3.218688')
    print('PASS batch conversion, invalid rows and exact TSV results', flush=True)

    visit('/utilities/json-formatter')
    button('Focus mode').click()
    expect(page.locator('.studio-header')).to_be_hidden()
    page.keyboard.press('Escape')
    expect(page.locator('.studio-header')).to_be_visible()
    button('Jump to a section or field').click()
    page.get_by_label('Filter sections and fields').fill('Input')
    page.keyboard.press('Enter')
    expect(page.locator('.ws-bar dialog')).to_be_hidden()
    editor = page.locator('#everyday-input')
    editor.fill('{"test":123}')
    button('Clear').click()
    button('Undo').click()
    expect(editor).to_have_value('{"test":123}')
    editor.press('Control+Enter')
    button('Expand and search result').click()
    page.get_by_label('Find exact text').fill('123')
    button('Next match').click()
    assert page.get_by_label('Expanded result').evaluate('e=>e.value.slice(e.selectionStart,e.selectionEnd)') == '123'
    button('Close result viewer').click()
    print('PASS focus, field navigation, undo, formatting shortcut and exact selection', flush=True)

    visit('/planning/weighted-grade')
    button('Pin to compare').click()
    page.get_by_label('Assessment 1 score (%)', exact=True).fill('100')
    expect(page.locator('.plan-compare strong')).to_have_text(['85%', '91%'])
    with page.expect_download() as event:
        page.locator('.planning-actions .planning-primary').click()
    text = Path(event.value.path()).read_text()
    assert '85%' in text and '91%' in text
    button('Restore').click()
    expect(page.locator('.planning-value')).to_have_text('85%')
    button('Unpin').click()
    print('PASS two independently checked scenarios, download and restoration', flush=True)

    visit('/archives/batch-rename')
    inputs = [dict(name=name+'.txt', mimeType='text/plain', buffer=name.encode()) for name in ['alpha', 'beta', 'gamma']]
    page.locator('main input[type=file]').set_input_files(inputs)
    button('Move file 2 up').click()
    button('Remove file 3').click()
    with page.expect_download() as event:
        button('Download renamed files').click()
    data = Path(event.value.path()).read_bytes()
    with ZipFile(BytesIO(data)) as archive:
        assert [archive.read(name) for name in archive.namelist()] == [b'beta', b'alpha']
    visit('/archives/browse-zip')
    page.locator('main input[type=file]').set_input_files(dict(name='test.zip', mimeType='application/zip', buffer=data))
    page.locator('.zip-find input').fill('02')
    expect(page.locator('.archive-list li')).to_have_count(1)
    print('PASS ZIP order, deletion, independent extraction and search', flush=True)

    visit('/media/wav-reverse')
    button('Try sample').click()
    page.get_by_label('Original playback speed').select_option('1.5')
    button('Original loop').click()
    assert page.locator('audio').first.evaluate('el=>el.playbackRate===1.5 && el.loop')
    button('Process audio').click()
    expect(page.get_by_label('Result playback speed')).to_have_value('1')
    print('PASS independent playback speed and loop', flush=True)

    visit('/lab/image-resizer')
    page.locator('input[type=file]').first.set_input_files(str(fixture))
    button('Rule of thirds grid').click()
    expect(page.locator('.iv-thirds')).to_be_visible()
    button('Rule of thirds grid').click()
    expect(page.locator('.iv-thirds')).to_have_count(0)
    print('PASS removable composition overlay', flush=True)

    for slug in ['quote', 'receipt', 'packing-slip', 'rent-receipt', 'salary-slip', 'purchase-order', 'expense-report']:
        visit('/business/'+slug)
        button('Try sample').click()
        button('Pine').click()
        page.locator('input[aria-label="Business logo"]').set_input_files(str(fixture))
        expect(button('Change logo')).to_be_visible()
        with page.expect_download() as event:
            button('Download PDF').click()
        pdf = event.value.path()
        words = subprocess.check_output(['pdftotext', str(pdf), '-'], text=True)
        assert page.locator('.doc-stage .doc-kind').inner_text() in words
        if slug != 'packing-slip':
            assert page.locator('.biz-preview-head strong').inner_text() in ' '.join(words.split()), slug
        else:
            assert 'INR' not in words
        assert 'image' in subprocess.check_output(['pdfimages', '-list', str(pdf)], text=True)
        print('PASS branded PDF and searchable content', slug, flush=True)


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
        for width in (1366, 360):
            tab = browser.new_page(viewport={'width':width, 'height':840}, accept_downloads=True, reduced_motion='reduce')
            tab.set_default_timeout(16000)
            check_workspaces(tab)
            tab.close()
        browser.close()
