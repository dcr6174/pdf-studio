"""Exercise six real Office guide flows in desktop and mobile Chromium."""
import json, os, re, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
root=Path(__file__).resolve().parents[1]
cases=json.loads((root/'checks/office-b28-cases.json').read_text())
actions={
 'docx-text-box-to-txt':('Extract text boxes','Download text','pdf-studio-word-text-boxes.txt'),
 'xlsx-number-format-profile':('Profile number formats','Download JSON report','pdf-studio-excel-number-formats.json'),
 'pptx-animated-slide-finder':('Find animated slides','Download JSON report','pdf-studio-powerpoint-animation.json'),
}

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},has_touch=width<400,is_mobile=width<400,accept_downloads=True)
        ctx.route(re.compile(r'^https?://'),lambda route:route.continue_() if urlsplit(route.request.url).netloc==urlsplit(origin).netloc else route.abort())
        page=ctx.new_page()
        seen=[]
        page.on('request',lambda r:seen.append((r.url,r.post_data)))
        for c in cases:
            tool=c['tool']
            run_label,label,filename=actions[tool]
            asset='/samples/office-b28/'+c['asset']
            route='/utilities/'+tool
            guide='/utilities/guides/'+c['slug']
            status=page.goto(origin+guide,timeout=45000)
            assert status and status.status==200,guide
            expect(page.locator('main h1')).to_be_visible()
            with page.expect_download() as sample:
                page.locator('main a[download][href="'+asset+'"]').click()
            original=Path(sample.value.path()).read_bytes()
            assert original==(root/('public'+asset)).read_bytes()
            page.locator('main a[href="'+route+'"]').first.click()
            page.wait_for_url(origin+route)
            page.get_by_role('button',name='Try sample',exact=True).click()
            out=page.locator('#file-utility-output')
            expect(out).not_to_have_value('',timeout=18000)
            ext=Path(c['asset']).suffix
            field=page.locator('input[type=file]')
            field.set_input_files({'name':'DO-NOT-EGRESS-OFFICE-B28'+ext,'mimeType':'application/octet-stream','buffer':original})
            for k,v in c['settings'].items():
                page.get_by_role('spinbutton',name=k,exact=True).fill(v)
            run=page.get_by_role('button',name=run_label,exact=True)
            run.click()
            expect(out).to_have_value(c['expected'].replace('\r\n','\n'),timeout=16000)
            with page.expect_download() as result:
                page.get_by_role('button',name=label,exact=True).click()
            assert result.value.suggested_filename==filename
            assert Path(result.value.path()).read_bytes()==c['expected'].encode()
            expect(page.locator('main a[href="'+guide+'"]').first).to_be_visible()
            assert page.locator('html').evaluate('(html)=>html.scrollWidth <= innerWidth'),(width,route)
            field.set_input_files({'name':'DO-NOT-EGRESS-bad-office'+ext,'mimeType':'application/octet-stream','buffer':b'PRIVATE_B28_MALFORMED'})
            expect(out).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(out).not_to_have_value('',timeout=18000)
            assert not any(re.search(r'DO-NOT-EGRESS|PRIVATE_B28',str(x)) for x in seen),seen
            print('PASS',width,c['slug'],flush=True)
        ctx.close()
    browser.close()
