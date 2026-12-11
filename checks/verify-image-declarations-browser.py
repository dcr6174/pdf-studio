"""Playwright production browser checks for three independent image utilities."""
import json
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip("/")
cases = [
    ("jpeg-encoding-inspector", "check-baseline-sampling-before-a-jpeg-handoff", "baseline-photo.jpg", "Inspect JPEG", "Baseline", "image/jpeg"),
    ("jpeg-encoding-inspector", "verify-a-progressive-jpeg-has-multiple-scans", "progressive-poster.jpg", "Inspect JPEG", "Progressive", "image/jpeg"),
    ("webp-animation-timeline", "check-a-two-frame-webp-plays-once", "demo-once.webp", "Inspect animation", "300 ms per pass", "image/webp"),
    ("webp-animation-timeline", "find-the-hold-frame-in-a-repeating-webp", "demo-repeat.webp", "Inspect animation", "600 ms per pass", "image/webp"),
    ("png-tile-seam-audit", "locate-the-axis-of-a-repeat-seam", "partially-mismatched-tile.png", "Check tile edges", "2 of 4 pairs over threshold", "image/png"),
    ("png-tile-seam-audit", "compare-a-transparent-tile-on-light-and-dark-mattes", "light-matte-tile.png", "Check tile edges", "0 of 3 pairs over threshold", "image/png"),
]
source = Path(__file__).resolve().parent.parent / "public/samples/image-declarations"
with sync_playwright() as engine:
    browser = engine.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width in (1366,360):
        context = browser.new_context(viewport={'width':width,'height':760},has_touch=width==360,is_mobile=width==360,accept_downloads=True)
        context.route(re.compile(r"https://pagead2\.googlesyndication\.com/.*"), lambda route: route.abort())
        page=context.new_page()
        leaks=[]
        def see(req):
            if "private_nonce" in req.url + (req.post_data or "") or (req.method not in ('GET','HEAD','OPTIONS') and not req.url.endswith('/api/analytics')):
                leaks.append(req.url)
        page.on("request",see)
        for i,(slug,guide,fixture,action,value,mime) in enumerate(cases):
            path="/utilities/"+slug
            link="/utilities/guides/"+guide
            assert page.goto(origin+link).status==200
            with page.expect_download() as sample:
                page.locator('a[download][href="/samples/image-declarations/'+fixture+'"]').click()
            sample_bytes=Path(sample.value.path()).read_bytes()
            assert sample_bytes==(source/fixture).read_bytes()
            page.locator('main a[href="'+path+'"]').first.click()
            page.wait_for_url(origin+path)
            page.wait_for_load_state("networkidle")
            expect(page.locator('main a[href="'+link+'"]')).to_be_visible()
            chooser=page.locator('input[type="file"]')
            chooser.set_input_files({'name':'private_nonce.'+fixture.split('.')[-1],'mimeType':mime,'buffer':sample_bytes})
            run=page.get_by_role('button',name=action,exact=True)
            run.click()
            output=page.get_by_role('textbox',name="Result")
            expect(output).to_have_value(re.compile(re.escape(value)))
            def report():
                with page.expect_download() as event:
                    page.get_by_role('button',name='Download JSON report',exact=True).click()
                assert event.value.suggested_filename.startswith('pdf-studio-')
                data=Path(event.value.path()).read_text()
                assert 'private_nonce' not in data
                return json.loads(data)
            result=report()
            if i in (0,1):
                assert result['scans']==(1 if i==0 else 10)
                assert result['components'][0]['horizontal']==(2 if i==0 else 1)
            elif i in (2,3):
                assert result['loopCount']==(1 if i==2 else 0)
                assert [f['durationMs'] for f in result['frames']]==([90,210] if i==2 else [120,80,400])
            elif i==4:
                assert result['leftRight']=={'pairs':4,'aboveThreshold':2,'maximumRgbStep':200}
                assert result['topBottom']['aboveThreshold']==0
            else:
                assert result['leftRight']['aboveThreshold']==0
                page.get_by_label('Matte').select_option("Black")
                expect(output).to_have_value("")
                run.click()
                expect(output).to_have_value(re.compile(r'1 of 3 pairs over threshold'))
                assert report()['leftRight']['maximumRgbStep']==255
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            chooser.set_input_files({'name':'not-an-image','mimeType':mime,'buffer':b'not an image'})
            expect(output).to_have_value("")
            expect(page.get_by_role('button',name='Download report',exact=True)).to_be_disabled()
            run.click()
            expect(page.get_by_role("alert")).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(output).not_to_have_value("")
            expect(page.get_by_role("alert")).to_have_count(0)
        assert not leaks,leaks
        context.close()
        print(f'PASS {width}px: six image guides, correct bytes and exports, matte options, malformed recovery and no private input requests.')
    browser.close()
