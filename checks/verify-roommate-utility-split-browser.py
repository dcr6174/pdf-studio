import csv
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

base=sys.argv[1].rstrip('/')
route='/utilities/roommate-utility-split'
guides=('split-an-electricity-bill-after-a-mid-month-move-in','divide-flat-utility-charges-without-losing-a-paisa')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width,theme in ((320,'dark'),(390,'light'),(1366,'light')):
        context=browser.new_context(viewport={'width':width,'height':880},is_mobile=width<500,has_touch=width<500,
                                    color_scheme=theme,accept_downloads=True,service_workers='block')
        posts=[]
        def intercept(r):
            req=r.request
            if req.method!='GET' or req.post_data_buffer:
                posts.append(req.url)
            r.continue_() if req.method=='GET' and req.url.startswith(base+'/') else r.abort()
        context.route('**/*',intercept)
        page=context.new_page()
        expect(page.locator('h1')).to_have_count(0)
        for index,guide in enumerate(guides):
            response=page.goto(base+'/utilities/guides/'+guide,wait_until='domcontentloaded',timeout=60000)
            assert response.status==200
            page.locator(f'main a[href="{route}"]').first.click()
            page.wait_for_url(base+route)
            expect(page.locator('main h1')).to_have_text('Roommate Utility Bill Splitter')
            expect(page.locator(f'link[rel=canonical][href="https://pdf-studio.in{route}"]')).to_have_count(1)
            tool=page.locator('.roommate-split')
            sample=tool.get_by_role('button',name=('Mid-month move-in','Equal split with rounding')[index])
            expect(sample).to_be_visible()
            sample.click()
            expect(tool.get_by_label('Bill starts')).to_have_value(('2026-06-01','2026-02-26')[index])
            button=tool.get_by_role('button',name='Calculate split')
            assert button.bounding_box()['height']>=44
            button.click()
            results=tool.locator('.roommate-result li')
            expect(results.locator('strong:nth-of-type(2)')).to_have_text((['₹150.00','₹90.00'],['₹20.02','₹20.01','₹20.00'])[index])
            assert tool.evaluate('(el)=>el.scrollWidth <= el.clientWidth')
            with page.expect_download() as dl:
                tool.get_by_role('button',name='Download CSV').click()
            path=dl.value.path()
            with open(path,newline='') as file:
                rows=list(csv.DictReader(file))
            assert [r['Total share'] for r in rows]==(['150.00','90.00'],['20.02','20.01','20.00'])[index]
            if index==1:
                tool.get_by_role('button',name='Remove roommate 3').click()
                expect(tool.locator('.roommate-result')).to_have_count(0)
                tool.get_by_role('button',name='+ Add roommate').click()
                expect(tool.get_by_role('group',name='Roommate 3')).to_be_visible()
                tool.get_by_role('group',name='Roommate 3').get_by_label('First day').fill('2026-05-01')
                button.click()
                expect(tool.get_by_role('alert')).to_contain_text('last day cannot be before first day')
        assert not posts,posts
        context.close()
    browser.close()
print('PASS: both real guide→tool→CSV flows at 320 dark, 390 light and 1366 light; live form changes, with no network writes')
