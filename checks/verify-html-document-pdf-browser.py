import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import fitz
from playwright.sync_api import expect, sync_playwright

base = sys.argv[1].rstrip('/')
route = '/utilities/html-to-pdf'
guides = (
    '/utilities/guides/turn-a-pasted-html-checklist-into-a-pdf',
    '/utilities/guides/save-a-wide-letter-handout-from-an-html-file',
)
checklist = '<h1>Dispatch checklist</h1><p>Ready for packing &amp; review.</p><ul><li>Check the address</li><li>Add the packing slip</li></ul>'
handover = '<h1>Shift handover</h1><ol><li><p>Count the locked trays</p></li><li>Record the fridge reading</li></ol>'
omitted = (
    '<script>window.htmlDocumentProbe=1</script>'
    '<link rel="stylesheet" href="/html-pdf-locality-probe-css">'
    '<img src="/html-pdf-locality-probe-image" onerror="window.htmlDocumentProbe=2">'
    '<iframe src="/html-pdf-locality-probe-frame">No frame text</iframe>'
    '<style>p { background: url(/html-pdf-locality-probe-background) }</style>'
    '<p hidden>Not included</p><a href="/html-pdf-locality-probe-link">Read me</a>'
)
with sync_playwright() as pw, TemporaryDirectory() as temp:
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width, theme in ((320, 'dark'), (360, 'light'), (1366, 'light')):
        context = browser.new_context(viewport={'width': width, 'height': 850},
                                      is_mobile=width < 500, has_touch=width < 500,
                                      color_scheme=theme, accept_downloads=True, service_workers='block')
        requests, errors = [], []

        def intercept(r):
            req = r.request
            requests.append((req.url, req.method, req.post_data_buffer))
            if req.url.startswith(base + '/') and 'html-pdf-locality-probe' not in req.url:
                r.continue_()
            else:
                r.abort()

        context.route('**/*', intercept)
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        for index, guide in enumerate(guides):
            response = page.goto(base + guide, wait_until='domcontentloaded', timeout=60000)
            assert response.status == 200
            expect(page.locator(f'link[rel=canonical][href$="{guide}"]')).to_have_count(1)
            expect(page.locator('main h1')).to_have_count(1)
            page.locator(f'main a[href="{route}"]').first.click()
            page.wait_for_url(base + route)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            expect(page.locator(f'link[rel=canonical][href$="{route}"]')).to_have_count(1)
            expect(page.locator('main h1')).to_have_text('HTML to PDF')
            html = page.get_by_label('HTML code', exact=True)
            create = page.get_by_role('button', name='Create PDF', exact=True)
            download = page.get_by_role('button', name='Download PDF', exact=True)
            assert create.bounding_box()['height'] >= 44
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            if index == 0:
                page.get_by_role('button', name='Try sample', exact=True).click()
                expect(html).to_have_value(checklist.replace('</h1>', '</h1>\n').replace('</p>', '</p>\n'))
                page.get_by_role('button', name='Clear', exact=True).click()
                create.click()
                expect(page.get_by_role('alert')).to_contain_text('Paste some HTML')
                html.fill(checklist + omitted)
            else:
                picker = page.get_by_role('button', name='Choose HTML file', exact=True)
                with page.expect_file_chooser() as picker_info:
                    picker.click()
                picker_info.value.set_files({'name':'handover.html','mimeType':'text/html','buffer':handover.encode()})
                expect(html).to_have_value(handover)
                page.get_by_label('Paper size').select_option('Letter')
                page.get_by_label('Orientation').select_option('Landscape')
            create.click()
            expect(page.get_by_role('status')).to_have_text('1 page ready.')
            with page.expect_download() as info:
                download.click()
            assert info.value.suggested_filename == 'html-document-pdf-studio.pdf'
            output = Path(temp) / 'result.pdf'
            info.value.save_as(output)
            with fitz.open(output) as pdf:
                assert len(pdf) == 1
                doc_page = pdf[0]
                size = (792, 612) if index else (595.28, 841.89)
                assert abs(doc_page.rect.width - size[0]) < .1 and abs(doc_page.rect.height - size[1]) < .1
                result = doc_page.get_text()
                if index:
                    assert '1. Count the locked trays' in result and '2. Record the fridge reading' in result
                    assert result.index('Count the locked trays') < result.index('Record the fridge reading')
                else:
                    assert all(s in result for s in ('Dispatch checklist', 'Ready for packing & review.',
                                                     'Check the address', 'Add the packing slip', 'Read me'))
                    assert all(s not in result for s in ('htmlDocumentProbe', 'Not included', 'No frame text'))
                    assert not doc_page.get_links() and not doc_page.get_images()
                    assert all(word[2] < doc_page.rect.width - 39 and word[3] < doc_page.rect.height - 39
                               for word in doc_page.get_text('words'))
                if os.environ.get('HTML_PDF_PROOF'):
                    proof = Path(os.environ['HTML_PDF_PROOF'])
                    doc_page.get_pixmap().save(proof / f'pdf-{width}-{index}.png')
                    page.locator('.html-pdf-workspace').screenshot(path=str(proof / f'workspace-{width}-{index}.png'))
            page.get_by_label('Paper size').select_option('A4' if index else 'Letter')
            expect(download).to_have_count(0)
            assert page.evaluate("typeof window.htmlDocumentProbe === 'undefined'")
        if width == 360:
            html.fill('<p>Unsupported script: తెలుగు</p>')
            create.click()
            expect(page.get_by_role('alert')).to_contain_text('cannot be printed')
            expect(download).to_have_count(0)
            # Exercise a single very long token and page flow, without clipping or truncating.
            html.fill('<h1>Long report</h1><p>' + ('W' * 803) + '</p>' + '<p>Another line.</p>' * 88 + '<p>End marker</p>')
            create.click()
            expect(page.get_by_role('status')).to_contain_text(' pages ready.')
            with page.expect_download() as info:
                download.click()
            with fitz.open(info.value.path()) as pdf:
                assert 2 <= len(pdf) <= 9
                assert 'End marker' in pdf[-1].get_text()
                assert sum(pg.get_text().count('W') for pg in pdf) == 803
                assert all(word[2] < pg.rect.width - 39 for pg in pdf for word in pg.get_text('words'))
            for name, contents, expected in (
                ('too-big.html', b'x' * (100*1024+1), '100 KB'),
                ('bad-encoding.html', b'\xff\xfe', 'UTF-8'),
                ('wrong.txt', b'<p>HELLO</p>', '.html or .htm'),
            ):
                page.locator('.html-pdf-workspace input[type=file]').set_input_files({'name':name,'mimeType':'text/html','buffer':contents})
                expect(page.get_by_role('alert')).to_contain_text(expected)
                expect(download).to_have_count(0)
        assert not errors, errors
        assert not any('html-pdf-locality-probe' in url or method != 'GET' or data is not None
                       or 'handover.html' in url or 'Dispatch' in url for url, method, data in requests), requests
        context.close()
        print(f'{width}px {theme}: both guide flows and reopened PDF outputs passed')
    browser.close()
