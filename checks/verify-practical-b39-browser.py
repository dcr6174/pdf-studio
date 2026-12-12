import os
from pathlib import Path
import sys
from urllib.parse import unquote
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
fixtures=[
 ('round-robin-round-planner','schedule-four-clubs-across-three-rounds','Four clubs','Build rounds','Participant names','3 rounds · 6 matches','Round 1: Aster vs Dahlia; Birch vs Cedar'),
 ('round-robin-round-planner','rotate-a-bye-among-five-teams','Five teams','Build rounds','Participant names','5 rounds · 10 matches','bye: Pearl'),
 ('linear-stock-cut-planner','reserve-cut-allowances-for-cabinet-strips','Cabinet strips','Plan cuts','Lengths and optional quantities','2 stock lengths · 4 pieces','cut allowance used: 8 mm · offcuts: 2 mm'),
 ('linear-stock-cut-planner','check-a-decimal-dowel-fit-before-cutting','Narrow dowels','Plan cuts','Lengths and optional quantities','2 stock lengths · 4 pieces','offcuts: 0 mm'),
 ('two-rater-agreement-report','compare-three-archive-labels-with-two-raters','Three archive labels','Compare ratings','Two labels for each item','3 of 6 matched','Cohen’s kappa: 0.250'),
 ('two-rater-agreement-report','detect-undefined-kappa-when-every-label-matches','One label everywhere','Compare ratings','Two labels for each item','3 of 3 matched','undefined (expected agreement is 100%)'),
]
marker='Private Probe Label 591'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (1366,360):
        def click(control):
            if width==360:control.tap()
            else:control.click()
        context=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') or r.request.url.startswith('blob:') else r.abort())
        for slug,guide,sample,action,label,expected,detail in fixtures:
            page=context.new_page()
            requests=[]
            page.on('request',lambda r:requests.append((r.url,r.method,r.post_data_buffer)))
            assert page.goto(origin+'/utilities/guides/'+guide,wait_until='networkidle').status==200
            click(page.locator('a[href="/utilities/'+slug+'"]').first)
            page.wait_for_url('**/utilities/'+slug)
            sample_btn=page.get_by_role('button',name=sample,exact=True)
            run=page.get_by_role('button',name=action,exact=True)
            form_source=page.get_by_label(label,exact=True)
            result=page.get_by_role('region',name='Calculated report')
            expect(sample_btn).to_be_enabled()
            click(sample_btn)
            form_source.fill(marker)
            click(run)
            expect(page.get_by_role('alert')).to_be_visible()
            assert result.count()==0
            click(sample_btn)
            click(run)
            expect(result).to_contain_text(expected)
            expect(result).to_contain_text(detail)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            with page.expect_download() as artifact:
                click(page.get_by_role('button',name='Download text report',exact=True))
            assert artifact.value.suggested_filename=='pdf-studio-'+slug+'.txt'
            text=Path(artifact.value.path()).read_text(encoding='utf-8')
            assert text.startswith(expected+'\n') and detail in text and marker not in text,text
            form_source.fill(marker)
            assert result.count()==0
            click(page.get_by_role('button',name='Reset',exact=True))
            expect(form_source).to_have_value('')
            allowed=lambda url:url.startswith((origin+'/', 'blob:', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='))
            assert all(allowed(url) and method=='GET' and raw is None and marker not in unquote(url) for url,method,raw in requests),requests
            page.close()
            print('B39 PRACTICAL PASS',width,guide,flush=True)
        context.close()
