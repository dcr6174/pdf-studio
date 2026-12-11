"""Run the six worked cases through the production Worker in real Chromium."""
import json
import os
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
folder = Path(__file__).resolve().parents[1] / 'public/samples/png-coverage'
rasters = [
    ('png-tile-occupancy', 'find-empty-slots-in-a-two-column-texture-sheet', 'atlas-grid',
     {'Tile width (px)':'2','Tile height (px)':'2','Minimum alpha':'1'}, 'Map tile occupancy',
     {'occupied':1,'empty':1,'tiles':[{'row':0,'column':0,'x':0,'y':0,'coveredPixels':3},{'row':0,'column':1,'x':2,'y':0,'coveredPixels':0}]}),
    ('png-tile-occupancy', 'exclude-faint-pixels-when-auditing-a-vertical-icon-strip', 'interface-rules',
     {'Tile width (px)':'2','Tile height (px)':'2','Minimum alpha':'255'}, 'Map tile occupancy',
     {'occupied':1,'empty':1,'tiles':[{'row':0,'column':0,'x':0,'y':0,'coveredPixels':1},{'row':1,'column':0,'x':0,'y':2,'coveredPixels':0}]}),
    ('png-exact-color-coverage', 'measure-an-approved-ink-color-in-a-logo-proof', 'logo-ink',
     {'Exact target color':'#0000ff','Minimum alpha':'1'}, 'Measure exact color',
     {'eligiblePixels':3,'matchingPixels':2,'excludedPixels':1,'percentOfEligible':66.6667}),
    ('png-exact-color-coverage', 'exclude-faint-overlay-marks-from-an-exact-color-count', 'marker-proof',
     {'Exact target color':'#ff0000','Minimum alpha':'192'}, 'Measure exact color',
     {'eligiblePixels':2,'matchingPixels':1,'excludedPixels':2,'percentOfEligible':50}),
]
curves = [
    ('slow-the-start-of-a-help-panel-animation',['0.42','0','1','1'],'cubic-bezier(0.42, 0, 1, 1)'),
    ('preview-a-small-overshoot-for-a-decorative-badge',['0.2','0.9','0.4','1.45'],'cubic-bezier(0.2, 0.9, 0.4, 1.45)'),
]
curve_fields=['Point 1 time (X)','Point 1 progress (Y)','Point 2 time (X)','Point 2 progress (Y)']

def open_tool(page,guide,tool):
    source='/utilities/guides/'+guide
    dest='/utilities/'+tool
    page.locator('article a[href="'+dest+'"]').first.click()
    page.wait_for_url(origin+dest)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="'+source+'"]').first).to_be_visible()

def download(page,label):
    with page.expect_download() as event:
        page.get_by_role('button',name=label,exact=True).click()
    return event.value

def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

with sync_playwright() as client:
    browser=client.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        context=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        context.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda route:route.abort())
        page=context.new_page()
        violations=[]
        page.on('request',lambda req:violations.append(req.url) if req.method not in ('GET','HEAD','OPTIONS') or 'private-coverage' in req.url else None)
        for tool,guide,fixture,fields,action,expected in rasters:
            assert page.goto(origin+'/utilities/guides/'+guide).status==200
            with page.expect_download() as event:
                page.locator('article a[download][href$="/'+fixture+'.png"]').click()
            sample=event.value.path().read_bytes()
            assert sample==(folder/(fixture+'.png')).read_bytes()
            open_tool(page,guide,tool)
            file=page.locator('input[type=file]').first
            result=page.get_by_role('textbox',name='Result')
            button=page.get_by_role('button',name=action,exact=True)
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).to_have_value(re.compile(r'^\{'))
            file.set_input_files({'name':'private-coverage.png','mimeType':'image/png','buffer':sample})
            for key,value in fields.items():
                page.get_by_label(key,exact=True).fill(value)
            button.click()
            expect(result).to_have_value(re.compile(r'^\{'))
            exported=download(page,'Download JSON report')
            assert exported.suggested_filename.endswith('.json')
            obtained=json.loads(exported.path().read_text())
            assert {key:obtained[key] for key in expected}==expected
            assert 'private-coverage' not in exported.path().read_text()
            file.set_input_files({'name':'private-coverage.png','mimeType':'image/png','buffer':b'not PNG'})
            expect(result).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(result).to_have_value(re.compile(r'^\{'))
            no_overflow(page)
        for guide,values,css in curves:
            assert page.goto(origin+'/utilities/guides/'+guide).status==200
            open_tool(page,guide,'css-bezier-easing')
            for key,value in zip(curve_fields,values):
                page.get_by_label(key,exact=True).fill(value)
            button=page.get_by_role('button',name='Build easing',exact=True)
            result=page.get_by_role('textbox',name='Result')
            button.click()
            declaration='animation-timing-function: '+css+';'
            expect(result).to_have_value(declaration)
            fig=page.locator('figure').filter(has_text='Easing curve preview')
            expect(fig).to_be_visible()
            path=fig.locator('path').nth(1)
            expect(path).to_have_attribute('d',re.compile(r'^M 24 .+ C .+ 214 '))
            assert page.evaluate("v=>CSS.supports('animation-timing-function',v)",css)
            if guide.startswith('preview-a'):
                assert path.evaluate("(p)=>{const point=p.getPointAtLength(p.getTotalLength()*0.8); return point.y<p.getPointAtLength(p.getTotalLength()).y;}")
            output=download(page,'Download CSS')
            assert output.suggested_filename.endswith('.css')
            assert output.path().read_text()==declaration
            page.get_by_label(curve_fields[0],exact=True).fill('1.01')
            expect(result).to_have_value('')
            button.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(fig).to_be_visible()
            no_overflow(page)
        assert not violations,violations
        context.close()
        print(f'PASS {width}px: six guides, exact JSON/CSS downloads and curve paths, invalid/stale recovery, no overflow or observed input egress.')
    browser.close()
