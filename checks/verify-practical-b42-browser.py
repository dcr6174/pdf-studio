import os,runpy,sys
from pathlib import Path
from urllib.parse import unquote
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
verify_pdf=runpy.run_path(str(Path(__file__).with_name('practical-b42-native-oracle.py')))['verify_pdf']
fixtures=[
 ('printable-knockout-bracket','print-an-a4-knockout-for-four-school-clubs','Four school clubs','Create bracket','Entrant labels','4 entrants · 3 matches','A4'),
 ('printable-knockout-bracket','follow-eight-board-game-entrants-to-a-letter-final','Eight board-game players','Create bracket','Entrant labels','8 entrants · 7 matches','Letter'),
 ('staggered-tile-dry-layout','preview-the-edge-cuts-of-two-half-offset-tile-rows','Two half-offset rows','Plan tile rows','Row span (mm)','2 rows · 6 pieces','Row 2 · offset 155 mm: 145, 300, 185 mm'),
 ('staggered-tile-dry-layout','dry-plan-three-one-third-offset-shelf-liner-rows','Three shelf-liner rows','Plan tile rows','Row span (mm)','3 rows · 13 pieces','Row 3 · offset 82 mm: 38, 120, 120, 120, 5 mm'),
 ('fifo-service-desk-timeline','see-a-library-queue-form-behind-one-desk','Single library desk','Build timeline','Arrival and service list','2 waiting · 4 min longest wait · finish 11 min','New cards · desk 1 · arrival 5 · start 9 · end 11 · wait 4 min'),
 ('fifo-service-desk-timeline','compare-two-workshop-stations-under-a-tied-arrival','Two workshop stations','Build timeline','Arrival and service list','1 waiting · 3 min longest wait · finish 8 min','అను · desk 1 · arrival 0 · start 0 · end 6 · wait 0 min'),
]
marker='Private Probe Forty Two 4279'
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
            print('B42 PRACTICAL PASS',width,guide,flush=True)
        context.close()
