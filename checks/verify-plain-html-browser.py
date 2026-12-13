import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

base=sys.argv[1].rstrip('/')
route='/utilities/html-to-text'
guides=('/utilities/guides/turn-an-html-delivery-update-into-a-plain-text-message','/utilities/guides/extract-a-one-line-handover-from-a-local-html-file')
sample='<h1>Delivery update</h1>\n<p>Two boxes &amp; three folders.</p>\n<p>Pickup: Tuesday<br>Entrance: north gate</p>'
handled='<h2>Morning shift</h2><p>Check the café seating.<br>Log the spare keys.</p>'
omitted=('<script>window.probe=1</script><img src="/plain-html-probe-image">'
         '<link href="/plain-html-probe-css" rel="stylesheet">'
         '<iframe src="/plain-html-probe-frame">Frame content</iframe><div hidden>Hidden text</div>'
         '<style>body{background:url(/plain-html-probe-background)}</style>')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width,theme in ((320,'dark'),(360,'light'),(1366,'light')):
        c=browser.new_context(viewport={'width':width,'height':855},is_mobile=width<500,has_touch=width<500,
                              color_scheme=theme,service_workers='block',accept_downloads=True)
        if width>=1000: c.grant_permissions(['clipboard-read','clipboard-write'])
        req,errors=[],[]
        def guard(r):
            req.append((r.request.url,r.request.method,r.request.post_data_buffer))
            if r.request.url.startswith(base+'/') and 'plain-html-probe-' not in r.request.url: r.continue_()
            else: r.abort()
        c.route('**/*',guard)
        page=c.new_page()
        page.on('pageerror',lambda err:errors.append(str(err)))
        for index,guide in enumerate(guides):
            assert page.goto(base+guide,wait_until='domcontentloaded',timeout=60000).status==200
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{guide}"]')).to_have_count(1)
            page.locator(f'main a[href="{route}"]').first.click()
            page.wait_for_url(base+route)
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{route}"]')).to_have_count(1)
            expect(page.locator('main h1')).to_have_text('HTML to Plain Text')
            panel=page.locator('.plain-html-workspace')
            source=panel.get_by_label('HTML source',exact=True)
            result=panel.get_by_label('Extracted text',exact=True)
            extract=panel.get_by_role('button',name='Extract text',exact=True)
            save=panel.get_by_role('button',name='Download TXT',exact=True)
            breaks=panel.get_by_label('Keep line breaks',exact=True)
            assert extract.bounding_box()['height']>=44 and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            expect(save).to_be_disabled()
            if not index:
                extract.click()
                expect(panel.get_by_role('alert')).to_contain_text('Paste HTML')
                panel.get_by_role('button',name='Try sample').click()
                expect(source).to_have_value(sample)
                assert breaks.is_checked()
                source.fill(sample+omitted)
                expected='Delivery update\n\nTwo boxes & three folders.\n\nPickup: Tuesday\nEntrance: north gate'
            else:
                with page.expect_file_chooser() as chosen: panel.get_by_role('button',name='Choose HTML file',exact=True).click()
                chosen.value.set_files({'name':'private-handover.html','mimeType':'text/html','buffer':handled.encode()})
                expect(source).to_have_value(handled)
                breaks.uncheck()
                expected='Morning shift Check the café seating. Log the spare keys.'
            extract.click()
            expect(result).to_have_value(expected)
            assert page.evaluate("typeof window.probe === 'undefined'")
            with page.expect_download() as downloaded: save.click()
            assert downloaded.value.suggested_filename=='pdf-studio-plain-text.txt'
            assert Path(downloaded.value.path()).read_bytes().decode('utf-8')==expected
            if width>=1000:
                panel.get_by_role('button',name='Copy text',exact=True).click()
                expect(panel.get_by_role('status')).to_have_text('Text copied.')
                assert page.evaluate('navigator.clipboard.readText()')==expected
            if os.environ.get('HTML_READ_PROOF'):
                panel.screenshot(path=str(Path(os.environ['HTML_READ_PROOF'])/f'html-text-{width}-{index}.png'))
            if index:
                breaks.check()
                expect(save).to_be_disabled()
                expect(result).to_have_value('')
                source.fill('<ul><li>First item</li><li>చివరి అంశం</li></ul><pre>  indented\n  again</pre><table><tr><td>A</td><td>B</td></tr></table>')
                extract.click()
                expect(result).to_have_value('• First item\n• చివరి అంశం\n\n  indented\n  again\n\nA\tB')
                panel.get_by_role('button',name='Clear',exact=True).click()
                expect(result).to_have_value('')
                panel.locator('input[type=file]').set_input_files({'name':'broken.html','mimeType':'text/html','buffer':b'\xff\xfe'})
                expect(panel.get_by_role('alert')).to_contain_text('UTF-8')
                expect(save).to_be_disabled()
                source.fill('<style>p{}</style><script>no()</script>')
                extract.click()
                expect(panel.get_by_role('alert')).to_contain_text('No readable text')
        assert not errors,errors
        assert all(method=='GET' and data is None and 'plain-html-probe-' not in url and 'private-handover' not in url for url,method,data in req),req
        c.close()
        print(f'{width}px {theme}: two real guide exports, multilingual/preformatted text and local-only checks passed',flush=True)
    browser.close()
