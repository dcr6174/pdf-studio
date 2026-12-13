import csv
import io
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import fitz
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
route='/utilities/pdf-searchability-check'
guides=('/utilities/guides/spot-a-page-without-searchable-text-in-a-mixed-pdf',
        '/utilities/guides/check-a-scan-with-only-a-searchable-cover-heading')

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    root=Path(tmp)
    source=root/'fictional-scan.pdf'
    # Create a genuine bitmap with readable words, then add a separate live heading.
    with fitz.open() as printdoc:
        printp=printdoc.new_page(width=300,height=170)
        printp.insert_text((25,95),'These words are only pixels in the final scan.',fontsize=10)
        image=printp.get_pixmap(matrix=fitz.Matrix(1.6,1.6)).tobytes('png')
    with fitz.open() as pdf:
        p=pdf.new_page(width=300,height=200)
        p.insert_image(fitz.Rect(0,30,300,200),stream=image)
        p.insert_text((18,22),'Cover',fontsize=12)
        pdf.save(source)
    with fitz.open(source) as oracle: assert oracle[0].get_text().strip()=='Cover'
    long_pdf=root/'long-synthetic.pdf'
    with fitz.open() as long_doc:
        for _ in range(121): long_doc.new_page(width=200,height=200)
        long_doc.save(long_pdf)
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width,theme in ((320,'dark'),(360,'light'),(1366,'light')):
        c=browser.new_context(viewport={'width':width,'height':880},is_mobile=width<500,has_touch=width<500,
                              color_scheme=theme,accept_downloads=True,service_workers='block')
        writes=[];errors=[]
        def guard(r):
            req=r.request
            if req.method!='GET' or req.post_data_buffer or 'fictional-scan' in req.url: writes.append(req.url)
            r.continue_() if req.method=='GET' and req.url.startswith(origin+'/') else r.abort()
        c.route('**/*',guard)
        page=c.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        for index,guide in enumerate(guides):
            assert page.goto(origin+guide,wait_until='domcontentloaded',timeout=60000).status==200
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{guide}"]')).to_have_count(1)
            page.locator(f'main a[href="{route}"]').first.click()
            page.wait_for_url(origin+route)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{route}"]')).to_have_count(1)
            expect(page.locator('main h1')).to_have_text('PDF Searchability Check')
            panel=page.locator('.searchability-workspace')
            choose=panel.get_by_role('button',name='Choose PDF',exact=True)
            assert choose.bounding_box()['height']>=44
            if not index:
                panel.get_by_role('button',name='Try sample').click()
                expect(panel.get_by_role('heading',name='Searchability report')).to_be_visible(timeout=25000)
                expect(panel.locator('.searchability-flagged')).to_have_text('Pages to review: 2–3')
                expect(panel.locator('tbody tr')).to_have_count(2)
                panel.get_by_role('button',name='All pages (3)').click()
                expect(panel.locator('tbody tr')).to_have_count(3)
                expected=[('1','Text found'),('2','No text found'),('3','Little text')]
            else:
                with page.expect_file_chooser() as info: choose.click()
                info.value.set_files(source)
                expect(panel.get_by_role('heading',name='Searchability report')).to_be_visible(timeout=25000)
                expect(panel.locator('.searchability-flagged')).to_have_text('Pages to review: 1')
                expect(panel.locator('tbody td')).to_have_text(['5','Little text'])
                expected=[('1','Little text')]
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            with page.expect_download() as d:
                panel.get_by_role('button',name='Download CSV report').click()
            payload=Path(d.value.path()).read_text()
            assert 'These words' not in payload and 'Cover' not in payload
            data=list(csv.DictReader(io.StringIO(payload)))
            assert [(row['Page'],row['Status']) for row in data]==expected
            if index: assert data[0]['Extractable letters or digits']=='5'
            if os.environ.get('PDF_SEARCH_PROOF'):
                panel.screenshot(path=str(Path(os.environ['PDF_SEARCH_PROOF'])/f'pdf-search-{width}-{index}.png'))
            panel.get_by_role('button',name='Clear report').click()
            expect(panel.get_by_role('heading',name='Searchability report')).to_have_count(0)
            if index:
                panel.locator('input[type=file]').set_input_files({'name':'not-a-pdf.pdf','mimeType':'application/pdf','buffer':b'bad header'})
                expect(panel.get_by_role('alert')).to_contain_text('not a readable PDF')
                expect(panel.get_by_role('heading',name='Searchability report')).to_have_count(0)
        if width==1366:
            panel.locator('input[type=file]').set_input_files(str(long_pdf))
            expect(panel.get_by_role('alert')).to_contain_text('more than 120 pages',timeout=25000)
            expect(panel.get_by_role('heading',name='Searchability report')).to_have_count(0)
            # Slow the real file-read boundary briefly so Stop can be exercised reliably.
            page.evaluate('''() => {const original=Blob.prototype.arrayBuffer; Blob.prototype.arrayBuffer=function(){return this instanceof File?new Promise(resolve=>setTimeout(resolve,450)).then(()=>original.call(this)):original.call(this);};}''')
            panel.locator('input[type=file]').set_input_files(str(source))
            panel.get_by_role('button',name='Stop',exact=True).click()
            expect(panel.get_by_role('status')).to_have_text('Check stopped.')
            page.wait_for_timeout(650)
            expect(panel.get_by_role('heading',name='Searchability report')).to_have_count(0)
        assert not writes,writes
        assert not errors,errors
        c.close()
        print(f'{width}px {theme}: two worked guide flows, exact CSV and no document egress passed',flush=True)
    browser.close()
