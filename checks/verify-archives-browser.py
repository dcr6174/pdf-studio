"""Exercise browser-local ZIP, ZIP extraction, and rename; inspect real downloads."""
from io import BytesIO
import os
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from playwright.sync_api import expect, sync_playwright

origin=sys.argv[1].rstrip('/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page(accept_downloads=True)
    page.goto(origin+'/utilities')
    page.get_by_role('link',name='Create and unpack ZIPs or rename files in batches').click()
    page.get_by_role('link',name='Create ZIP').click()
    expect(page.get_by_role('heading',level=1)).to_have_text('Create ZIP')
    data=[{"name":"alpha.txt","mimeType":"text/plain","buffer":b"Alpha"},{"name":"binary.bin","mimeType":"application/octet-stream","buffer":bytes([0,255,12])}]
    page.locator('input[type=file]').set_input_files(data)
    with page.expect_download() as output:
        page.get_by_role('button',name='Download ZIP').click()
    with ZipFile(output.value.path()) as zipped:
        assert zipped.read('alpha.txt')==b'Alpha'
        assert zipped.read('binary.bin')==bytes([0,255,12])

    page.goto(origin+'/archives/browse-zip')
    compressed=BytesIO()
    with ZipFile(compressed,'w',compression=ZIP_DEFLATED) as z:
        z.writestr('notes/hello.txt','Private text '*300)
    page.locator('input[type=file]').set_input_files({"name":"deflated.zip","mimeType":"application/zip","buffer":compressed.getvalue()})
    with page.expect_download() as extracted:
        page.get_by_role('button',name='Download notes/hello.txt').click()
    assert extracted.value.suggested_filename=='hello.txt'
    assert Path(extracted.value.path()).read_text()=='Private text '*300
    page.locator('input[type=file]').set_input_files({"name":"invalid.zip","mimeType":"application/zip","buffer":b"not a ZIP"})
    expect(page.get_by_role('alert')).to_contain_text('incomplete')
    expect(page.get_by_role('button',name='Download notes/hello.txt')).to_have_count(0)

    phone=browser.new_page(viewport={'width':360,'height':800},has_touch=True,is_mobile=True,accept_downloads=True)
    phone.goto(origin+'/archives/batch-rename')
    phone.locator('input[type=file]').set_input_files(data)
    phone.get_by_label('Filename prefix').fill('Project')
    phone.get_by_label('Start at').fill('9')
    expect(phone.get_by_text('Project-09.txt')).to_be_visible()
    with phone.expect_download() as renamed:
        phone.get_by_role('button',name='Download renamed files').click()
    with ZipFile(renamed.value.path()) as zipped:
        assert zipped.namelist()==['Project-09.txt','Project-10.bin']
        assert zipped.read('Project-10.bin')==bytes([0,255,12])
    assert phone.evaluate('() => document.documentElement.scrollWidth <= innerWidth + 1')
    browser.close()
print('PASS: browse links, real ZIP with independent validation, DEFLATE extraction, invalid archive state, mobile rename and download.')
