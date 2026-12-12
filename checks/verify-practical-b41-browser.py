import os,runpy,sys
from pathlib import Path
from urllib.parse import unquote
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
verify_pdf=runpy.run_path(str(Path(__file__).with_name('practical-b41-native-oracle.py')))['verify_pdf']
fixtures=[
 ('printable-folded-name-tents','print-three-two-sided-folded-workshop-name-tents','Workshop cards','Create name tents','Names for the tents','3 tents across 1 page','A4'),
 ('printable-folded-name-tents','put-a-fifth-conference-name-tent-on-letter-page-two','Five conference seats','Create name tents','Names for the tents','5 tents across 2 pages','Letter'),
 ('seeded-group-divider','divide-seven-workshop-volunteers-into-three-balanced-groups','Seven workshop volunteers','Build groups','Participant names','7 participants in 3 groups','Group 1: Eli, Bela, Farah'),
 ('seeded-group-divider','repeat-a-bilingual-reading-group-split-using-seed-zero','Bilingual reading circles','Build groups','Participant names','6 participants in 2 groups','Group 2: Omar, అనూ, Eva'),
 ('even-mounting-mark-planner','mark-shelf-centres-between-unequal-end-setbacks','Asymmetric shelf marks','Plan marks','Full span (mm)','5 marks · 200 mm nominal gap','Mark 5: 870 mm'),
 ('even-mounting-mark-planner','position-panel-marks-when-an-even-gap-is-recurring','Fractional panel marks','Plan marks','Full span (mm)','4 marks · 26.667 mm nominal gap','Mark 3: 55.458 mm'),
]
marker='Private Probe Forty One 4159'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (1366,360):
        def hit(control):
            if width==360: control.tap()
            else: control.click()
        context=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route('**/*',lambda route:route.continue_() if route.request.url.startswith((origin+'/','blob:')) else route.abort())
        for slug,guide,sample,action,label,summary,detail in fixtures:
            page=context.new_page();network=[]
            page.on('request',lambda r:network.append((r.url,r.method,r.post_data_buffer)))
            assert page.goto(origin+'/utilities/guides/'+guide,wait_until='networkidle').status==200
            hit(page.locator('a[href="/utilities/'+slug+'"]').first);page.wait_for_url('**/utilities/'+slug)
            assert page.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
            preset=page.get_by_role('button',name=sample,exact=True)
            run=page.get_by_role('button',name=action,exact=True)
            control=page.get_by_label(label,exact=True)
            region=page.get_by_role('region',name='Result',exact=True)
            expect(preset).to_be_enabled()
            hit(preset);control.fill(marker if detail not in ['A4','Letter'] else marker+' రవి')
            hit(run)
            expect(page.get_by_role('alert')).to_be_visible()
            assert region.count()==0
            hit(preset);hit(run)
            expect(region).to_contain_text(summary)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            pdf=detail in ['A4','Letter']
            with page.expect_download() as artifact:
                hit(page.get_by_role('button',name='Download PDF' if pdf else 'Download text report',exact=True))
            assert artifact.value.suggested_filename=='pdf-studio-'+slug+('.pdf' if pdf else '.txt')
            if pdf:
                verify_pdf(artifact.value.path(),detail)
            else:
                report=Path(artifact.value.path()).read_text(encoding='utf-8')
                assert report.startswith(summary) and detail in report and marker not in report,report
            control.fill(marker)
            assert region.count()==0
            hit(page.get_by_role('button',name='Reset',exact=True))
            expect(control).to_have_value('')
            allow=lambda url:url.startswith((origin+'/', 'blob:', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='))
            assert all(allow(url) and method=='GET' and raw is None and marker not in unquote(url) for url,method,raw in network),network
            page.close()
            print('B41 PRACTICAL PASS',width,guide,flush=True)
        context.close()
