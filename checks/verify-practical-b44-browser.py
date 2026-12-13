import os,sys
from pathlib import Path
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
fixtures=[
 ('css-flex-layout-builder','space-navigation-actions-across-a-flex-row','Navigation actions','Build flex layout','Gap (CSS px)','Flex row · nowrap · 12px gap','justify-content: space-between;','css'),
 ('css-flex-layout-builder','align-a-vertical-action-rail-to-its-end-edge','Vertical action rail','Build flex layout','Gap (CSS px)','Flex column · nowrap · 8px gap','align-items: flex-end;','css'),
 ('calibrated-screen-ruler','match-a-small-ruler-to-a-fifty-millimetre-reference','Short desk reference','Measure calibrated span','Known length (mm)','30.00 mm estimated','Scale: 0.25 mm per CSS px','txt'),
 ('calibrated-screen-ruler','turn-a-fractional-physical-reference-into-a-display-estimate','Compare a display span','Measure calibrated span','Known length (mm)','16.20 mm estimated','Scale: 0.253125 mm per CSS px','txt'),
 ('post-hook-fold-preview','check-if-a-community-update-explains-itself-before-the-fold','Community update','Preview both folds','Compact character budget','Compact: 11 of 61 · Roomy: 37 of 61','Doors open at noon.','txt'),
 ('post-hook-fold-preview','keep-a-joined-emoji-intact-in-a-short-event-hook','Accessible event hook','Preview both folds','Compact character budget','Compact: 7 of 29 · Roomy: 14 of 29','Compact (22 hidden)\nStart 👩🏽‍💻\n','txt'),
]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (1366,360):
        def hit(control):
            control.tap() if width==360 else control.click()
        context=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin+'/','blob:')) else r.abort())
        for slug,guide,sample,action,label,summary,expected,ext in fixtures:
            page=context.new_page();network=[]
            assert page.goto(origin+'/utilities/guides/'+guide,wait_until='networkidle').status==200
            hit(page.locator('a[href="/utilities/'+slug+'"]').first);page.wait_for_url('**/utilities/'+slug)
            assert page.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
            page.on('request',lambda r:network.append((r.url,r.method,r.post_data_buffer)))
            preset=page.get_by_role('button',name=sample,exact=True)
            control=page.get_by_label(label,exact=True)
            run=page.get_by_role('button',name=action,exact=True)
            region=page.get_by_role('region',name='Result',exact=True)
            expect(preset).to_be_enabled();hit(preset)
            control.fill('private44');hit(run)
            expect(page.get_by_role('alert')).to_be_visible()
            assert region.count()==0
            hit(preset);hit(run);expect(region).to_contain_text(summary)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            with page.expect_download() as output:
                hit(page.get_by_role('button',name='Download CSS' if ext=='css' else 'Download text report',exact=True))
            assert output.value.suggested_filename=='pdf-studio-'+slug+'.'+ext
            report=Path(output.value.path()).read_text(encoding='utf8')
            assert expected in report and 'private44' not in report
            if ext=='css':
                css=page.evaluate('(css)=>{const s=new CSSStyleSheet();s.replaceSync(css);const p=getComputedStyle(document.querySelector(".p44-flex-example"));return [s.cssRules.length,s.cssRules[0].style.flexDirection,p.flexDirection,p.gap,p.alignItems]}',report)
                assert css==[1,'row','row','12px','center'] if sample=='Navigation actions' else css[:4]==[1,'column','column','8px'] and css[4] in ('flex-end','flow-end'),css
                if sample=='Vertical action rail':
                    rights=page.locator('.p44-flex-example > div').evaluate_all('(a)=>a.map(e=>e.getBoundingClientRect().right)')
                    assert max(rights)-min(rights)<1,rights
            if slug=='calibrated-screen-ruler':
                bars=page.locator('.p44-ruler-bar').evaluate_all('(a)=>a.map(e=>e.getBoundingClientRect().width)')
                assert bars==([200,120] if sample=='Short desk reference' else [160,64]),bars
            if slug=='post-hook-fold-preview':
                compact=region.get_by_role('heading',name='Compact hook').locator('..').locator('.p44-draft')
                expect(compact).to_have_text('New library' if sample=='Community update' else 'Start 👩🏽‍💻')
                if sample=='Accessible event hook':
                    page.get_by_label('Post draft',exact=True).fill('private44 👩🏽‍💻')
                    assert region.count()==0
            control.fill('99')
            assert region.count()==0
            hit(page.get_by_role('button',name='Reset',exact=True));expect(control).to_have_value('')
            assert all(url.startswith((origin+'/', 'blob:', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=')) and method=='GET' and raw is None and 'private44' not in url for url,method,raw in network),network
            page.close()
            print('B44 PRACTICAL PASS',width,guide,flush=True)
        context.close()
