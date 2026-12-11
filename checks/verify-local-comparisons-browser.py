import io
import json
import os
from pathlib import Path
import sys
import zipfile
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
csv_route = '/utilities/csv-field-compare'
zip_route = '/utilities/zip-manifest-compare'

def upload(page, label, contents, mime, suffix):
    page.get_by_label(label, exact=True).set_input_files(
        {'name':'private-input.'+suffix, 'mimeType':mime, 'buffer':contents}
    )

def report(page, suffix):
    with page.expect_download() as event:
        page.get_by_role('button', name='Download JSON report').click()
    download = event.value
    assert download.suggested_filename == 'pdf-studio-'+suffix+'.json'
    raw = Path(download.path()).read_text()
    assert 'private-input' not in raw
    return json.loads(raw), raw

def stats(out):
    return tuple(out[k] for k in ('changed','unchanged','removed','added'))

def make_zip(content, method):
    data = io.BytesIO()
    with zipfile.ZipFile(data,'w',method) as z:
        z.writestr('docs/', '')
        for line in content.splitlines():
            path, value = line.split(': ', 1)
            z.writestr(path, value.encode('utf-8'))
    return data.getvalue()

def load_guide(page, route, slug, title):
    url = origin+route+'/guides/'+slug
    response = page.goto(url, wait_until='domcontentloaded')
    assert response and response.ok and page.locator('link[rel=canonical]').get_attribute('href') == 'https://pdf-studio.in'+route+'/guides/'+slug
    first, second, expected = page.locator('main article pre').all_text_contents()
    page.get_by_role('link', name='Open '+title, exact=True).click()
    page.get_by_role('heading', name=title, exact=True).wait_for()
    page.wait_for_load_state('networkidle')
    expect(page.locator('a[href="'+route+'/guides/'+slug+'"]')).to_be_visible()
    return first,second,expected

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width in (1366,360):
        c = browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        page = c.new_page()
        writes = []
        leaks = []
        def guard(req):
            body = req.post_data or ''
            if req.method not in ('GET','HEAD','OPTIONS') and not req.url.endswith('/api/analytics'):
                writes.append((req.method,req.url))
            if any(secret in (req.url+' '+body) for secret in ('private-input','12.50','docs%2Flegacy','docs/legacy.txt','draft/summary.txt')):
                leaks.append(req.url)
        page.on('request',guard)
        for slug,key_a,key_b,ignored,want in (
            ('check-prices-after-catalog-refresh','sku','item_id',None,(1,2,0,1)),
            ('check-translated-labels-without-notes','key','key','notes',(1,1,1,0)),
        ):
            first,second,expected = load_guide(page,csv_route,slug,'Compare CSV field changes')
            upload(page,'Reference CSV',first.encode(),'text/csv','csv')
            expect(page.get_by_label('Reference ID column')).to_be_visible()
            upload(page,'Candidate CSV',second.encode(),'text/csv','csv')
            page.get_by_label('Reference ID column').select_option(label=key_a)
            page.get_by_label('Candidate ID column').select_option(label=key_b)
            if ignored:
                page.get_by_role('checkbox', name=ignored,exact=True).uncheck()
            page.get_by_role('button',name='Compare field changes',exact=True).click()
            expect(page.get_by_role('status').filter(has_text=expected)).to_be_visible()
            out,raw = report(page,'csv-field-comparison')
            assert stats(out) == want
            assert all(s not in raw for s in ('12.50','approved','settings','001','సహాయం'))
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            page.get_by_label('Candidate ID column').select_option('-1')
            expect(page.get_by_role('button',name='Download JSON report')).to_have_count(0)
        upload(page,'Candidate CSV',b'id,id\nx,y','text/csv','csv')
        expect(page.get_by_role('alert')).to_contain_text('unique')
        page.get_by_role('button',name='Try Catalog refresh',exact=True).click()
        page.get_by_role('button',name='Compare field changes',exact=True).click()
        expect(page.get_by_role('heading',name='CSV change report')).to_be_visible()
        page.get_by_role('button',name='Clear',exact=True).click()
        expect(page.get_by_role('button',name='Download JSON report')).to_have_count(0)
        for slug,want in (('check-docs-bundle-before-release',(1,1,1,1)),('spot-an-export-folder-rename',(0,1,1,1))):
            first,second,expected=load_guide(page,zip_route,slug,'Compare ZIP manifests')
            upload(page,'Reference ZIP',make_zip(first,zipfile.ZIP_STORED),'application/zip','zip')
            expect(page.get_by_label('Candidate ZIP')).to_be_enabled()
            upload(page,'Candidate ZIP',make_zip(second,zipfile.ZIP_DEFLATED),'application/zip','zip')
            page.get_by_role('button',name='Compare ZIP manifests',exact=True).click()
            expect(page.get_by_role('status').filter(has_text=expected)).to_be_visible()
            out,_=report(page,'zip-manifest-comparison')
            assert stats(out) == want and out['referenceFoldersIgnored'] == 1
            if slug.startswith('check'):
                pair=out['differences'][0]
                assert pair['path']=='docs/api.txt'
                assert pair['reference']['bytes']==pair['candidate']['bytes']==2
                assert pair['reference']['crc32']!=pair['candidate']['crc32']
            else:
                assert {d['path'] for d in out['differences']}=={'draft/summary.txt','review/summary.txt'}
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        upload(page,'Candidate ZIP',b'not a classic zip document','application/zip','zip')
        expect(page.get_by_role('alert')).to_contain_text('end record')
        expect(page.get_by_role('button',name='Download JSON report')).to_have_count(0)
        page.get_by_role('button',name='Try Folder rename',exact=True).click()
        page.get_by_role('button',name='Compare ZIP manifests',exact=True).click()
        expect(page.get_by_role('heading',name='ZIP manifest report')).to_be_visible()
        assert not writes and not leaks,(writes,leaks)
        c.close()
        print(f'PASS {width}px: four linked guides, CSV and ZIP uploads, exact local JSON reports, malformed/stale recovery, samples, no document egress.')
