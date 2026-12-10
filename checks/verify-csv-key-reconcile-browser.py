import json
import os
from pathlib import Path
import sys
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
root=origin+'/utilities/csv-key-reconcile'
jobs=[
 ('compare-stock-count-to-expected-skus',0,0,(2,2,2),{'001':-1,'002':1,'005':-1,'004':1}),
 ('check-registrations-against-attendance-csv',0,0,(2,1,0),{'TS-09':-1}),
]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width in (1366,360):
        context=browser.new_context(viewport={'width':width,'height':850},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        page=context.new_page()
        unexpected=[]
        page.on('request',lambda request:unexpected.append(request.url) if request.method not in ('GET','HEAD','OPTIONS') and not request.url.endswith('/api/analytics') else None)
        for guide,i,j,stats,deltas in jobs:
            assert page.goto(root+'/guides/'+guide).ok
            first,second,_=page.locator('main article pre').all_text_contents()
            page.get_by_role('link',name='Open Reconcile CSV records by key').click()
            page.wait_for_load_state('networkidle')
            expect(page.locator('a[href="/utilities/csv-key-reconcile/guides/'+guide+'"]')).to_be_visible()
            page.get_by_label('Expected CSV',exact=True).set_input_files({'name':'private-old-name.csv','mimeType':'text/csv','buffer':first.encode()})
            expect(page.get_by_label('Expected key',exact=True)).to_be_visible()
            page.get_by_label('Observed CSV',exact=True).set_input_files({'name':'private-new-name.csv','mimeType':'text/csv','buffer':second.encode()})
            expect(page.get_by_label('Observed key',exact=True)).to_be_visible()
            page.get_by_label('Expected key',exact=True).select_option(str(i))
            page.get_by_label('Observed key',exact=True).select_option(str(j))
            page.get_by_role('button',name='Reconcile records',exact=True).click()
            with page.expect_download() as report:
                page.get_by_role('button',name='Download JSON report').click()
            assert report.value.suggested_filename=='pdf-studio-csv-reconciliation.json'
            raw=Path(report.value.path()).read_text()
            out=json.loads(raw)
            assert tuple(out[k] for k in ('matchedRows','shortRows','extraRows'))==stats
            assert {d['key']:d['delta'] for d in out['differences']}==deltas
            assert 'private-' not in raw and 'morning' not in raw and 'first scan' not in raw
            page.get_by_label('Observed key',exact=True).select_option('1')
            expect(page.get_by_role('button',name='Download JSON report')).to_have_count(0)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        page.get_by_label('Observed CSV',exact=True).set_input_files({'name':'bad.csv','mimeType':'text/csv','buffer':b'id,id\nx,y'})
        expect(page.get_by_role('alert')).to_contain_text('unique')
        expect(page.get_by_role('button',name='Reconcile records',exact=True)).to_be_disabled()
        page.get_by_role('button',name='Try attendance sample').click()
        page.get_by_role('button',name='Reconcile records',exact=True).click()
        expect(page.get_by_role('heading',name='Reconciliation report')).to_be_visible()
        assert not unexpected,unexpected
        context.close()
        print(f'PASS {width}px: both worked CSV comparisons, exact real JSON, invalid and stale-output recovery, no writes.')
