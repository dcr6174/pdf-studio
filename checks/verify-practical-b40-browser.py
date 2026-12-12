import os, runpy, sys
from pathlib import Path
from urllib.parse import unquote
from playwright.sync_api import expect,sync_playwright

origin=sys.argv[1].rstrip('/')
verify_pdf=runpy.run_path(str(Path(__file__).with_name('practical-b40-native-oracle.py')))['verify_pdf']
fixtures=[
 ('printer-scale-margin-check-sheet','check-a4-printer-scaling-before-cutting-a-pattern','A4 sewing pattern','Create check sheet',None,'A4 Portrait','A4'),
 ('printer-scale-margin-check-sheet','find-clipped-edges-in-a-landscape-letter-print','Landscape Letter labels','Create check sheet',None,'Letter Landscape','Letter'),
 ('race-pace-checkpoint-planner','mark-every-kilometre-of-a-27-minute-5k','Five kilometre run','Build checkpoints','Course distance','5 checkpoints','5 km · 00:27:30 · Finish'),
 ('race-pace-checkpoint-planner','plan-a-short-final-segment-on-a-mile-marked-route','Uneven trail finish','Build checkpoints','Course distance','4 checkpoints','6 mi · 00:57:32'),
 ('bakers-formula-scaler','scale-a-70-percent-hydration-loaf-to-865-grams','Lean bread dough','Scale formula','Ingredients and percentages','Total: 865.0 g','Water · 70% · 350.0 g'),
 ('bakers-formula-scaler','keep-two-pizza-bases-at-an-exact-decimal-batch-weight','Two small pizza bases','Scale formula','Ingredients and percentages','Total: 487.1 g','Oil · 2% · 5.9 g'),
]
marker='Private Probe Practical Forty 593'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (1366,360):
        def click(x):
            if width==360:x.tap()
            else:x.click()
        context=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') or r.request.url.startswith('blob:') else r.abort())
        for slug,guide,sample,action,label,expected,detail in fixtures:
            page=context.new_page();requests=[]
            page.on('request',lambda r:requests.append((r.url,r.method,r.post_data_buffer)))
            assert page.goto(origin+'/utilities/guides/'+guide,wait_until='networkidle').status==200
            click(page.locator('a[href="/utilities/'+slug+'"]').first)
            page.wait_for_url('**/utilities/'+slug)
            assert page.locator('a[href="/utilities/guides/'+guide+'"]').count()>0
            sample_btn=page.get_by_role('button',name=sample,exact=True)
            run=page.get_by_role('button',name=action,exact=True)
            control=page.get_by_label(label,exact=True) if label else None
            out=page.get_by_role('region',name='Result',exact=True)
            expect(sample_btn).to_be_enabled()
            click(sample_btn)
            if control:
                control.fill(marker)
                click(run)
                expect(page.get_by_role('alert')).to_be_visible()
                assert out.count()==0
                click(sample_btn)
            click(run)
            expect(out).to_contain_text(expected)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            with page.expect_download() as artifact:
                click(page.get_by_role('button',name='Download text report' if label else 'Download PDF',exact=True))
            assert artifact.value.suggested_filename=='pdf-studio-'+slug+('.txt' if label else '.pdf')
            if label:
                text=Path(artifact.value.path()).read_text(encoding='utf-8')
                assert text.startswith(expected) and detail in text and marker not in text,text
                control.fill(marker)
            else:
                verify_pdf(artifact.value.path(),detail)
                page.get_by_label('Orientation',exact=True).select_option('Landscape' if detail=='A4' else 'Portrait')
            assert out.count()==0
            click(page.get_by_role('button',name='Reset',exact=True))
            if label:expect(control).to_have_value('')
            allowed=lambda url:url.startswith((origin+'/', 'blob:', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='))
            assert all(allowed(url) and method=='GET' and raw is None and marker not in unquote(url) for url,method,raw in requests),requests
            page.close()
            print('B40 PRACTICAL PASS',width,guide,flush=True)
        context.close()
