"""Protect the existing CSV paste, file, and repair flows in the standalone shell."""
import json
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
source = 'Id,Note,Amount\nA,=PRIVATE-TEST,+4\nB,short\nC,ordinary,-12.5,extra'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                 args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (360,1366):
        ctx=browser.new_context(viewport={'width':width,'height':900},is_mobile=width==360,
                                has_touch=width==360,accept_downloads=True,service_workers='block')
        writes=[]
        def guard(route):
            req=route.request
            if 'PRIVATE-TEST' in (req.post_data or '') or 'PRIVATE-TEST' in req.url:
                writes.append(req.url)
                route.abort()
            elif req.method in ('GET','HEAD') and not req.post_data_buffer and req.url.startswith(origin+'/'):
                route.continue_()
            else:
                route.abort()
        ctx.route('**/*',guard)
        page=ctx.new_page()
        assert page.goto(origin+'/utilities/csv-inspector',wait_until='networkidle',timeout=60000).ok
        choose=page.get_by_role('button',name=re.compile(r'^Choose your CSV'))
        export=page.get_by_role('button',name='Download report',exact=True)
        select_paste=page.get_by_text('Or paste CSV text',exact=True)
        box=page.get_by_label('CSV source',exact=True)
        repair_disclosure=page.get_by_text('Repair an uneven CSV',exact=True)
        repair_action=page.get_by_role('button',name='Collect mismatched rows',exact=True)
        find=page.get_by_role('button',name='Check pasted data',exact=True)
        def download(suffix):
            with page.expect_download() as event:
                export.click()
            assert event.value.suggested_filename=='pdf-studio-csv-inspector'+suffix+'.json'
            raw=Path(event.value.path()).read_text()
            assert 'PRIVATE-TEST' not in raw
            return json.loads(raw)
        select_paste.click()
        box.fill(source)
        find.click()
        expect(export).to_be_enabled()
        assert download('')['formulaReview']['findings']==[
            {'record':2,'column':2,'reason':'possible-formula-prefix'}]
        repair_disclosure.click()
        repair_action.click()
        expect(page.get_by_role('heading',name='Repair report: includes original cells')).to_be_visible()
        assert download('-width-repair')['mismatches']==[
            {'record':3,'fields':['B','short']},{'record':4,'fields':['C','ordinary','-12.5','extra']}]
        with page.expect_file_chooser() as event:
            choose.click()
        event.value.set_files({'name':'inventory.csv','mimeType':'text/csv','buffer':source.encode()})
        expect(export).to_have_count(0)
        expect(box).to_have_count(0)
        page.locator('.check-workspace .np-run').click()
        expect(export).to_be_enabled()
        assert download('')['structure']['widthMismatches']==2
        repair_disclosure.click()
        repair_action.click()
        expect(export).to_be_enabled()
        assert download('-width-repair')['expectedFields']==3
        page.get_by_role('button',name='Choose another file',exact=True).click()
        expect(export).to_have_count(0)
        select_paste.click()
        expect(box).to_have_value('')
        assert not writes,writes
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        print(f'PASS {width}px: CSV paste, file picker, formula report, opt-in repair export and clear.',flush=True)
        ctx.close()
    browser.close()
