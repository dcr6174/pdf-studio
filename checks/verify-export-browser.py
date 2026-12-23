"""Run after build:public with Python Playwright and Chromium, against the built snapshots."""
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile
import shutil
from playwright.sync_api import sync_playwright

root = Path('dist/client').resolve()
base = 'https://localhost'
violations = []

def serve(route):
    req = route.request
    url = urlsplit(req.url)
    if req.method != 'GET' or 'INV-042' in req.url or 'CT-S' in req.url or req.post_data:
        violations.append(req.url)
        return route.abort()
    if url.hostname != 'localhost':
        return route.abort()
    page = root / ('_pages'+url.path+'.bin')
    if page.is_file():
        return route.fulfill(path=page,content_type='text/html; charset=utf-8')
    asset = (root / url.path.lstrip('/')).resolve()
    if asset.is_relative_to(root) and asset.is_file():
        return route.fulfill(path=asset)
    return route.fulfill(status=404,body='')

with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width in (1280, 375):
        page=browser.new_page(viewport={'width':width,'height':850},service_workers='block')
        page.route('**/*',serve)
        page.on('pageerror',lambda error: print('page error',error))
        page.set_default_timeout(10000)
        def layout():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),page.url
        def visit(path):
            page.goto(base+'/export'+path,wait_until='networkidle')
            page.locator('main.ex').wait_for()
            layout()
        def download(label):
            with page.expect_download() as event:
                page.get_by_role('button',name=label).click()
            dest=Path(tmp)/event.value.suggested_filename
            event.value.save_as(dest)
            return dest
        visit('')
        assert page.locator('.ex-grid a').count()==7
        visit('/batch-shipments')
        excel = download('Excel template')
        csv = download('CSV template')
        upload = page.locator('main input[type=file]')
        bad = Path(tmp)/'bad.csv'
        bad.write_text(csv.read_text().replace('"120","4.25"\n','"118","5.00"\n'))
        upload.set_input_files(bad)
        page.get_by_text('Quantity discrepancy',exact=False).first.wait_for()
        report = download('Download check report').read_text()
        assert 'Quantity discrepancy' in report and 'Price discrepancy' in report
        assert not page.get_by_role('button',name='Download 4 PDFs (ZIP)').count()
        upload.set_input_files(csv)
        page.locator('.doc-sheet').wait_for()
        assert '870.00' in page.locator('.doc-sheet').inner_text()
        page.get_by_role('button',name='Clear batch').click()
        upload.set_input_files(excel)
        page.locator('main select').select_option('1')
        assert 'Elm Retail' in page.locator('.doc-sheet').inner_text()
        page.get_by_role('button',name='Packing list',exact=True).click()
        assert 'EUR' not in page.locator('.doc-sheet').inner_text()
        layout()
        with ZipFile(download('Download 4 PDFs (ZIP)')) as z:
            assert z.testzip() is None
            docs=[n for n in z.namelist() if n.endswith('.pdf')]
            assert len(docs)==4 and all(z.read(n).startswith(b'%PDF') for n in docs)
            for ref in ('INV-042','INV-043'):
                assert sum(ref in n for n in docs)==2
            assert b'525.00' in z.read('shipments.csv') and b'870.00' in z.read('shipments.csv')
            assert b'3 of 3' in z.read('checks.csv')
        pdfs=[]
        for name in ['commercial-invoice','packing-list','proforma-invoice']:
            visit('/'+name)
            page.get_by_text('Try example').click()
            page.locator('.doc-sheet').wait_for()
            layout()
            f=download('Download PDF')
            assert f.read_bytes().startswith(b'%PDF')
            pdfs.append(f)
        visit('/shipment-pack')
        both = page.get_by_role('button',name='Download both PDFs (ZIP)')
        assert both.is_disabled()
        page.get_by_text('Try example').click()
        page.get_by_label('Gross kg').first.fill('1')
        assert both.is_disabled()
        page.get_by_label('Gross kg').first.fill('26.5')
        page.get_by_label('Pieces').first.fill('119')
        page.get_by_role('button',name='Packing list',exact=True).click()
        layout()
        sheet = page.locator('.doc-sheet')
        assert '119' in sheet.inner_text() and 'EUR' not in sheet.inner_text()
        assert 'Payment within' not in sheet.inner_text()
        page.get_by_role('button',name='Invoice',exact=True).click()
        assert '865.75' in sheet.inner_text()
        with ZipFile(download('Download both PDFs (ZIP)')) as z:
            assert z.namelist()==[p.name for p in pdfs[:2]]
            for p in pdfs[:2]:
                p.write_bytes(z.read(p.name))
        visit('/document-checker')
        for i in range(2):
            page.locator('main input[type=file]').nth(i).set_input_files(pdfs[i])
            page.wait_for_function("!document.querySelector('main fieldset').disabled")
        print(width, page.locator('main input[type=text],main input:not([type])').evaluate_all('els=>els.map(e=>e.value)'))
        assert all('CT-S 119' in t.input_value() for t in page.locator('main textarea').all())
        page.locator('main input[type=checkbox]').check()
        page.get_by_text('0 quantity discrepancies',exact=False).wait_for()
        page.get_by_text('Invoice references match').wait_for()
        page.locator('textarea').nth(1).fill('CT-S 118\nCT-M 80')
        page.locator('main input[type=checkbox]').check()
        page.get_by_text('1 quantity discrep',exact=False).wait_for()
        layout()
        visit('/document-bundle')
        page.locator('main input[type=file]').set_input_files(pdfs)
        page.get_by_role('button',name='Move down').first.click()
        layout()
        with ZipFile(download('Download ZIP')) as z:
            names=z.read('contents.txt').decode().splitlines()
            assert [z.read(n) for n in names]==[pdfs[i].read_bytes() for i in [1,0,2]]
        page.close()
        print('PASS',width,'all tools, reference, quantity change, ZIP order and original bytes')
    browser.close()
    assert not violations,violations
