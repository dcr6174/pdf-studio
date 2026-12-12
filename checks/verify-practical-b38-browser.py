import os
from pathlib import Path
import runpy
import sys
from urllib.parse import unquote
from playwright.sync_api import expect,sync_playwright

verify=runpy.run_path(str(Path(__file__).with_name('practical-b38-print-oracle.py')))['verify']
origin=sys.argv[1].rstrip('/')
fixtures=[
 ('fraction-strip-practice-sheet','compare-one-half-with-two-fourths-and-four-eighths','Equivalent parts sample','fraction-a','Fractions','2/0'),
 ('fraction-strip-practice-sheet','show-empty-almost-full-and-whole-fraction-strips','Whole and empty sample','fraction-b','Fractions','3/2'),
 ('printable-paired-term-matching-worksheet','match-three-weather-terms-to-their-definitions','Weather terms sample','match-a','Term pairs','A | B'),
 ('printable-paired-term-matching-worksheet','make-a-repeatable-map-vocabulary-match-on-letter-paper','Map terms sample','match-b','Term pairs','A | B\nA | C'),
 ('printable-coordinate-graph-paper','plot-metric-points-on-a-five-millimetre-a4-grid','Metric plot sample','graph-a','Grid spacing (mm)','13'),
 ('printable-coordinate-graph-paper','draw-a-symmetric-design-on-ten-millimetre-letter-paper','Large squares sample','graph-b','Major interval (squares)','1'),
]

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for width in (1366,360):
        def activate(control):
            if width==360:control.tap()
            else:control.click()
        context=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') or r.request.url.startswith('blob:') else r.abort())
        for slug,guide,sample,name,label,invalid in fixtures:
            p=context.new_page()
            requests=[]
            p.on('request',lambda r:requests.append((r.url,r.method,r.post_data_buffer)))
            assert p.goto(origin+'/utilities/guides/'+guide,wait_until='networkidle').status==200
            activate(p.locator('a[href="/utilities/'+slug+'"]').first)
            p.wait_for_url('**/utilities/'+slug)
            button=p.get_by_role('button',name=sample,exact=True)
            expect(button).to_be_enabled()
            activate(button)
            p.get_by_label(label,exact=True).fill(invalid)
            activate(p.get_by_role('button',name='Build sheet'))
            expect(p.get_by_role('alert')).to_be_visible()
            assert p.get_by_role('region',name='Result').count()==0
            activate(button)
            activate(p.get_by_role('button',name='Build sheet'))
            expect(p.get_by_role('region',name='Result')).to_be_visible()
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            jobs=[('Download worksheet PDF',name+'-student'),('Download answer key PDF',name+'-key')] if name.startswith(('fraction','match')) else [('Download PDF',name)]
            for label,key in jobs:
                with p.expect_download() as download:
                    activate(p.get_by_role('button',name=label,exact=True))
                assert download.value.suggested_filename.startswith('pdf-studio-'+slug)
                verify(key,download.value.path())
            # The inherited site ad loader can attempt a known public script fetch.
            # Browser routing above aborts it; it must not carry worksheet data.
            permitted=lambda url:url.startswith((origin+'/', 'blob:', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='))
            unexpected=[(url,method) for url,method,raw in requests if not (permitted(url) and method=='GET' and raw is None)]
            assert not unexpected, unexpected
            assert all('Sample 123' not in unquote(url) and 'Sample 123' not in (raw or b'').decode('utf-8','replace') for url,method,raw in requests)
            activate(p.get_by_role('button',name='Reset',exact=True))
            assert p.get_by_role('region',name='Result').count()==0
            p.close()
            print('B38 PRACTICAL PASS',width,guide,flush=True)
        context.close()
    browser.close()
