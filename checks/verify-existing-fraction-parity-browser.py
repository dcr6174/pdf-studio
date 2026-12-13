import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base=sys.argv[1].rstrip('/')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (360,1366):
        c=b.new_context(viewport={'width':width,'height':840},is_mobile=width<500,has_touch=width<500,accept_downloads=True,service_workers='block')
        writes=[]
        def guard(r):
            req=r.request
            if req.method!='GET' or req.post_data_buffer: writes.append(req.url)
            r.continue_() if req.url.startswith(base+'/') else r.abort()
        c.route('**/*',guard)
        page=c.new_page()
        assert page.goto(base+'/planning/fraction-arithmetic-exact',wait_until='domcontentloaded',timeout=60000).status==200
        expect(page.locator('main h1')).to_have_text('Exact fraction arithmetic')
        numbers=page.locator('.planning-output dd')
        expect(page.locator('.planning-value')).to_have_text('3/2')
        expect(numbers).to_have_text(['-1/6','5/9','4/5'])
        first_den=page.get_by_label('First denominator')
        page.wait_for_function("() => [...document.querySelectorAll('.planning-fields input')].some(el=>Object.keys(el).some(k=>k.startsWith('__reactProps$')))",timeout=30000)
        first_den.fill('0')
        expect(page.locator('.planning-error')).to_contain_text('cannot be zero')
        expect(page.get_by_role('button',name='Download',exact=True)).to_be_disabled()
        first_den.fill('-3')
        expect(page.locator('.planning-value')).to_have_text('1/6')
        expect(numbers).to_have_text(['-3/2','-5/9','-4/5'])
        with page.expect_download() as info:
            page.get_by_role('button',name='Download',exact=True).click()
        text=Path(info.value.path()).read_text()
        assert all(line in text for line in ('Sum: 1/6', 'Difference: -3/2','Product: -5/9','Quotient: -4/5'))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert not writes,writes
        c.close()
        print(f'{width}px: existing exact fraction arithmetic verified in browser and TXT',flush=True)
    b.close()
