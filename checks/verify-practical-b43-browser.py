import os,sys
from pathlib import Path
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
fixtures=[
 ('word-bingo-call-and-check','check-a-garden-bingo-diagonal-with-a-free-space','Garden vocabulary','Check card','Word card','1 complete line','Diagonal ↘: complete','txt'),
 ('word-bingo-call-and-check','find-the-last-word-for-a-workshop-bingo-row','Workshop sketches','Check card','Word card','No complete line','Row 1: missing Ruler','txt'),
 ('reserved-seat-plan','hold-a-front-seat-in-a-library-workshop-plan','Library workshop','Build seat plan','Names and reservations','4 assigned · 1 reserved · 1 open','A3: రవి','txt'),
 ('reserved-seat-plan','fill-a-story-club-plan-with-a-second-row-reservation','Story club circle rows','Build seat plan','Names and reservations','3 assigned · 1 reserved · 1 open','B1: Ana','txt'),
 ('css-role-token-kit','export-two-high-contrast-reading-app-color-modes','Reading app themes','Build role tokens','Light theme colors','4 of 4 pairs reach 4.5:1','--kit-text: #ffffff;','css'),
 ('css-role-token-kit','catch-a-low-contrast-event-badge-before-export','Muted event badge','Build role tokens','Light theme colors','3 of 4 pairs reach 4.5:1','--kit-accent-text: #999999;','css'),
]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (1366,360):
        def hit(control):
            if width==360:control.tap()
            else:control.click()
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
            control.fill('Private B43 Probe | Z99');hit(run)
            expect(page.get_by_role('alert')).to_be_visible()
            assert region.count()==0
            hit(preset);hit(run);expect(region).to_contain_text(summary)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            with page.expect_download() as output:
                hit(page.get_by_role('button',name='Download CSS' if ext=='css' else 'Download text report',exact=True))
            assert output.value.suggested_filename=='pdf-studio-'+slug+'.'+ext
            report=Path(output.value.path()).read_text(encoding='utf8')
            assert expected in report and 'Private B43 Probe' not in report
            if ext=='css':
                assert report.startswith(':root') and 'prefers-color-scheme: dark' in report
                css=page.evaluate('(css)=>{const s=new CSSStyleSheet();s.replaceSync(css);return [s.cssRules.length,s.cssRules[0].style.getPropertyValue("--kit-text").trim()]}',report)
                assert css==[2,'#000000' if sample=='Reading app themes' else '#767676'],css
            if slug=='word-bingo-call-and-check':
                called=page.get_by_label('Called words',exact=True)
                previous=called.input_value().splitlines()
                hit(page.get_by_role('button',name='Call next word',exact=True))
                updated=called.input_value().splitlines()
                assert updated[:-1]==previous and updated[-1] not in previous
                assert region.count()==0
            control.fill('Private B43 Probe')
            assert region.count()==0
            hit(page.get_by_role('button',name='Reset',exact=True))
            expect(control).to_have_value('')
            assert all(url.startswith((origin+'/', 'blob:', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=')) and method=='GET' and raw is None and 'Private' not in url for url,method,raw in network),network
            page.close()
            print('B43 PRACTICAL PASS',width,guide,flush=True)
        context.close()
