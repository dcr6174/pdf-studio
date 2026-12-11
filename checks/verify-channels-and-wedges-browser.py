"""Batch 18 image/design flows: real guide links, downloads, results and recovery."""
import io
import json
import os
from pathlib import Path
import re
import sys

from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
folder = Path(__file__).resolve().parents[1] / 'public/samples/channels-and-wedges'
mirror = [
    ('verify-the-opacity-of-a-two-tone-seal-mirrors','balanced-seal','Left / right','0',dict(width=3,height=2,mirror='left-right',tolerance=0,pairs=2,mismatches=0,maxDelta=0,mismatchBounds=None)),
    ('locate-a-north-south-opacity-difference-in-a-feather','uneven-feather','Top / bottom','16',dict(width=2,height=3,mirror='top-bottom',tolerance=16,pairs=2,mismatches=1,maxDelta=32,mismatchBounds=dict(left=1,top=0,right=1,bottom=2))),
]
channels = [
    ('move-red-right-by-one-pixel-on-a-print-proof','print-stripes',['1','0','0'],[(0,9,3,255),(20,10,4,255),(80,11,5,255),(140,12,6,255)]),
    ('move-green-and-blue-in-opposite-directions-for-a-filter-proof','filter-test-row',['0','-1','2'],[(10,128,0,255),(20,255,0,255),(30,64,200,255),(40,0,100,255)]),
]
wedges = [
    ('draw-four-sharp-compass-quadrants-in-css',['4','0','#003366','#ffcc00'],'background-image: conic-gradient(from 0deg, #003366 0deg 90deg, #ffcc00 90deg 180deg, #003366 180deg 270deg, #ffcc00 270deg 360deg);'),
    ('rotate-a-six-sector-dial-by-thirty-degrees',['6','30','#552244','#ee99aa'],'background-image: conic-gradient(from 30deg, #552244 0deg 60deg, #ee99aa 60deg 120deg, #552244 120deg 180deg, #ee99aa 180deg 240deg, #552244 240deg 300deg, #ee99aa 300deg 360deg);'),
]
css_fields = ['Wedges (2, 4, 6, 8, 10 or 12)','Starting rotation (°)','First HEX color','Second HEX color']

def open_case(page,tool,guide,sample=None):
    guide_path='/utilities/guides/'+guide
    tool_path='/utilities/'+tool
    assert page.goto(origin+guide_path).status==200
    if sample:
        with page.expect_download() as event:
            page.locator('article a[download][href$="/'+sample+'.png"]').click()
        assert event.value.path().read_bytes()==(folder/(sample+'.png')).read_bytes()
    page.locator('article a[href="'+tool_path+'"]').first.click()
    page.wait_for_url(origin+tool_path)
    page.wait_for_load_state('networkidle')
    expect(page.locator('main a[href="'+guide_path+'"]').first).to_be_visible()

def save(page,name):
    with page.expect_download() as event:
        page.get_by_role('button',name=name,exact=True).click()
    return event.value

def infile(page,data):
    page.locator('input[type=file]').first.set_input_files({'name':'private-channels-proof.png','mimeType':'image/png','buffer':data})

def validate_file_recovery(page,action,download_label):
    infile(page,b'not a PNG')
    expect(page.get_by_role('textbox',name='Result')).to_have_value('')
    page.get_by_role('button',name=action,exact=True).click()
    expect(page.get_by_role('alert')).to_be_visible()
    page.get_by_role('button',name='Try sample',exact=True).click()
    expect(page.get_by_role('button',name=download_label,exact=True)).to_be_enabled()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
        page=ctx.new_page()
        violations=[]
        page.on('request',lambda r:violations.append(r.url) if r.method not in ('GET','HEAD','OPTIONS') or 'private-channels-proof' in r.url else None)
        for guide,sample,direction,tolerance,expected in mirror:
            open_case(page,'png-alpha-mirror-audit',guide,sample)
            infile(page,(folder/(sample+'.png')).read_bytes())
            page.get_by_role('combobox',name='Mirror direction',exact=True).select_option(direction)
            page.get_by_label('Alpha tolerance',exact=True).fill(tolerance)
            page.get_by_role('button',name='Audit alpha mirror',exact=True).click()
            d=save(page,'Download JSON report')
            assert d.suggested_filename=='pdf-studio-png-alpha-mirror.json'
            assert json.loads(d.path().read_text())==expected
            validate_file_recovery(page,'Audit alpha mirror','Download JSON report')
        for guide,sample,offsets,expected in channels:
            open_case(page,'png-rgb-channel-offset',guide,sample)
            infile(page,(folder/(sample+'.png')).read_bytes())
            for name,value in zip(('Red','Green','Blue'),offsets):
                page.get_by_label(name+' horizontal offset (px)',exact=True).fill(value)
            page.get_by_role('button',name='Offset RGB channels',exact=True).click()
            expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            d=save(page,'Download PNG')
            assert d.suggested_filename=='pdf-studio-png-rgb-channel-offset.png'
            result=Image.open(io.BytesIO(d.path().read_bytes()))
            assert result.size==(4,1) and list(result.convert('RGBA').getdata())==expected
            validate_file_recovery(page,'Offset RGB channels','Download PNG')
        for guide,values,expected in wedges:
            open_case(page,'css-conic-wedge-pattern',guide)
            for name,value in zip(css_fields,values):
                page.get_by_label(name,exact=True).fill(value)
            run=page.get_by_role('button',name='Build wedges',exact=True)
            preview=page.get_by_text('Wedge preview',exact=True)
            result=page.get_by_role('textbox',name='Result')
            run.click()
            expect(result).to_have_value(expected)
            assert preview.evaluate("(el) => getComputedStyle(el.nextElementSibling).backgroundImage.startsWith('conic-gradient')")
            out=save(page,'Download CSS')
            assert out.suggested_filename.endswith('.css') and out.path().read_text()==expected
            page.get_by_label(css_fields[2],exact=True).fill('bad-color')
            expect(result).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_be_visible()
            page.get_by_role('button',name='Try sample',exact=True).click()
            expect(preview).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not violations,violations
        ctx.close()
        print(f'PASS batch 18 {width}: six guide links, verified exports, invalid recovery, no overflow or observed private egress.')
    browser.close()
