#!/usr/bin/env python3
import os
import struct
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
standalone=os.environ.get('P26_STANDALONE')=='1'
def open_case(page,tool,guide):
    route='/utilities/'+tool
    if standalone:
        page.goto(origin+'/?tool='+tool,wait_until='domcontentloaded')
    else:
        guide_path='/utilities/guides/'+guide
        assert page.goto(origin+guide_path,wait_until='domcontentloaded').ok
        start=page.locator('a[href="'+route+'"]').first
        expect(start).to_be_visible()
        start.click()
        page.wait_for_url('**'+route)
        expect(page.locator('a[href="'+guide_path+'"]').first).to_be_visible()
def get_file(page,name):
    with page.expect_download() as info:
        page.get_by_role('button',name=name,exact=True).click()
    return Path(info.value.path()).read_bytes()

with sync_playwright() as p:
    chromium=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
    for width in (1366,360):
        cx=chromium.new_context(viewport={'width':width,'height':920},has_touch=width==360,accept_downloads=True)
        page=cx.new_page()
        outgoing=[]
        page.on('request',lambda req:outgoing.append((req.url,req.post_data or '')))
        for guide,source,expected in (
          ('total-interview-and-b-roll-running-times','1h 30m\n2:20:00','03:50:00\nPT3H50M\n13800 seconds\n'),
          ('carry-workshop-recording-length-past-one-day','24:15:00\nPT46M15S','25:01:15\nPT25H1M15S\n90075 seconds\n')):
            open_case(page,'duration-calculator',guide)
            field=page.get_by_label('Time amounts, one per line',exact=True)
            field.fill(source)
            page.get_by_role('button',name='Add durations').click()
            assert get_file(page,'Download result')==expected.encode()
            field.fill('PRIVATE_B26_DURATION-invalid')
            expect(page.get_by_role('button',name='Download result')).to_be_disabled()
            page.get_by_role('button',name='Add durations').click()
            expect(page.get_by_role('alert')).to_contain_text('Check line 1')
        for guide,dark in (
          ('put-a-frosted-caption-over-a-bright-hero',False),
          ('review-a-dark-panel-with-its-opaque-fallback',True)):
            open_case(page,'css-frosted-glass',guide)
            if dark:
                for label,value in [('Tint color','#202040'),('Opaque fallback color','#222222'),('Tint opacity (%)','55'),('Backdrop blur (px)','0'),('Corner radius (px)','10')]:
                    page.get_by_label(label,exact=True).fill(value)
                page.get_by_label('Preview background',exact=True).select_option('Dark stripes')
                page.get_by_label('Preview opaque fallback',exact=True).check()
                expect(page.locator('.p26-glass')).to_have_css('background-color','rgb(34, 34, 34)')
                css=get_file(page,'Download CSS')
                assert b'rgb(32 32 64 / 55%)' in css and b'border-radius: 10px' in css and b'background: #222222' in css
            else:
                expect(page.locator('.p26-glass')).to_have_css('backdrop-filter','blur(12px)')
                css=get_file(page,'Download CSS')
                assert b'rgb(255 255 255 / 25%)' in css and b'backdrop-filter: blur(12px)' in css
            page.get_by_label('Backdrop blur (px)',exact=True).fill('33')
            expect(page.get_by_role('alert')).to_contain_text('0 to 32')
            expect(page.get_by_role('button',name='Download CSS')).to_be_disabled()
        for guide,color,seconds,seed in (
          ('make-a-repeatable-white-noise-edit-test','White',2,'24'),
          ('export-a-gentler-brown-noise-background-clip','Brown',6,'7')):
            open_case(page,'audio-noise-generator',guide)
            page.get_by_label('Noise color',exact=True).select_option(color)
            page.get_by_label('Duration (seconds)',exact=True).fill(str(seconds))
            page.get_by_label('Seed',exact=True).fill(seed)
            page.get_by_role('button',name='Preview noise').click()
            expect(page.get_by_role('button',name='Stop',exact=True)).to_be_enabled()
            page.get_by_role('button',name='Stop',exact=True).click()
            expect(page.get_by_role('button',name='Stop',exact=True)).to_be_disabled()
            wav=get_file(page,'Download WAV')
            assert wav[:4]==b'RIFF' and wav[8:12]==b'WAVE'
            assert struct.unpack_from('<HHI',wav,20)==(1,1,44100)
            assert struct.unpack_from('<Ih',wav,40)==(seconds*88200,0) and len(wav)==44+seconds*88200
            assert get_file(page,'Download WAV')==wav
            page.get_by_label('Duration (seconds)',exact=True).fill('16')
            expect(page.get_by_role('alert')).to_contain_text('1 to 15')
            expect(page.get_by_role('button',name='Download WAV')).to_be_disabled()
        assert not any('PRIVATE_B26' in url or 'PRIVATE_B26' in post for url,post in outgoing)
        cx.close()
        print('PASS 6 practical B26 cases at',width,'px')
    chromium.close()
