"""Check six real PNG/GIF downloads from canonical guide and tool pages."""
import io
import os
import re
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

origin = sys.argv[1].rstrip('/')
fixture = Path(__file__).resolve().parents[1] / 'public/samples/png-raster-b26'
def gray(n, a=255):
    return (n,n,n,a)
clear=gray(0,0)
white,black=gray(255),gray(0)
cases=[
 ('png-white-knockout','lift-an-enclosed-white-hole-out-of-a-paper-label',['paper-label'],'Clear white pixels',{},(3,3),[clear,gray(30),clear,gray(30),clear,gray(30),clear,gray(30),clear],'5 visible',None),
 ('png-white-knockout','keep-a-cream-print-when-clearing-white-proof-pixels',['cream-sticker'],'Clear white pixels',{'White cutoff':240},(4,1),[(247,241,230,255),clear,gray(237),gray(70,128)],'1 visible',None),
 ('png-ordered-dither','turn-flat-gray-into-a-two-tone-print-pattern',['midgray-print'],'Make dithered PNG',{},(4,4),[white,black,white,black,black,white,black,white]*2,'2 gray levels',None),
 ('png-ordered-dither','limit-a-translucent-icon-to-four-gray-levels',['tonal-icon'],'Make dithered PNG',{'Gray levels':4},(4,1),[black,gray(85,153),gray(170),white],'4 gray levels',None),
 ('png-frames-to-gif','make-a-looping-status-badge-with-a-dark-matte',['amber-status','ready-status'],'Make GIF',{'Matte color':'#000000'},(2,1),[[(255,255,0,255),black],[(0,255,0,255),black]],'250 ms each',(250,0)),
 ('png-frames-to-gif','show-a-two-step-tile-change-once',['tile-dark','tile-inverse'],'Make GIF',{'Frame delay (ms, steps of 10)':700,'Playback':'Play once'},(2,2),[[black,white,white,black],[white,black,black,white]],'700 ms each',(700,None)),
]
def set_files(page,buffers):
    page.locator('input[type=file]').set_input_files([
      {'name':f'private-b26-raster-{i}.png','mimeType':'image/png','buffer':raw}
      for i,raw in enumerate(buffers)
    ])

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':840},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        ctx.route(re.compile(r'^https?://'),lambda route:route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
        page=ctx.new_page()
        egress=[]
        page.on('request',lambda r:egress.append(r.url) if 'private-b26-raster-' in r.url or r.method not in ('GET','HEAD','OPTIONS') else None)
        for slug,guide,names,action,settings,size,pixels,summary,animation in cases:
            gp,tp='/utilities/guides/'+guide,'/utilities/'+slug
            assert page.goto(origin+gp).status==200
            buffers=[]
            for name in names:
                with page.expect_download() as received:
                    page.locator(f'article a[download][href$="/{name}.png"]').click()
                raw=received.value.path().read_bytes()
                assert raw==(fixture/(name+'.png')).read_bytes()
                buffers.append(raw)
            page.locator(f'article a[href="{tp}"]').first.click()
            page.wait_for_url(origin+tp)
            expect(page.locator(f'main a[href="{gp}"]').first).to_be_visible()
            run=page.get_by_role('button',name=action,exact=True)
            report=page.get_by_role('textbox',name='Result')
            sample=page.get_by_role('button',name='Try sample',exact=True)
            download=page.get_by_role('button',name='Download GIF' if animation else 'Download PNG',exact=True)
            expect(run).to_be_disabled()
            sample.click()
            expect(download).to_be_enabled()
            page.get_by_role('button',name='Clear',exact=True).click()
            expect(run).to_be_disabled()
            set_files(page,buffers[::-1] if animation else buffers)
            if animation:
                page.get_by_role('button',name='Move frame 2 earlier',exact=True).click()
            for label,value in settings.items():
                control=page.get_by_label(label,exact=True)
                if label=='Playback':
                    control.select_option(value)
                else:
                    control.fill(str(value))
            run.click()
            expect(download).to_be_enabled()
            assert summary in report.input_value()
            if animation:
                preview=page.get_by_alt_text('Preview of the animated GIF')
                expect(preview).to_have_count(0)
                page.get_by_role('button',name='Show animated preview',exact=True).click()
                expect(preview).to_have_attribute('src',re.compile(r'^blob:'))
                page.get_by_role('button',name='Hide animated preview',exact=True).click()
                expect(preview).to_have_count(0)
            else:
                expect(page.get_by_alt_text('Preview of the output PNG')).to_have_attribute('src',re.compile(r'^blob:'))
            with page.expect_download() as received:
                download.click()
            assert received.value.suggested_filename=='pdf-studio-'+slug+('.gif' if animation else '.png')
            image=Image.open(io.BytesIO(received.value.path().read_bytes()))
            assert image.size==size
            if animation:
                assert image.format=='GIF' and image.n_frames==len(pixels)
                delay,loop=animation
                assert image.info.get('loop')==loop
                for i,frame in enumerate(pixels):
                    image.seek(i)
                    assert image.info.get('duration')==delay
                    actual=list(image.convert('RGBA').getdata())
                    assert len(actual)==len(frame)
                    assert all(abs(v-w)<=7 for a,b in zip(actual,frame) for v,w in zip(a,b)),(i,actual,frame)
            else:
                assert image.format=='PNG' and list(image.convert('RGBA').getdata())==pixels
            set_files(page,[b'not a PNG']+buffers[1:])
            expect(report).to_have_value('')
            run.click()
            expect(page.get_by_role('alert')).to_contain_text('PNG signature')
            sample.click()
            expect(download).to_be_enabled()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not egress,egress
        print(f'PASS raster B26 {width}px: six guided downloads, stale prevention, invalid recovery, no observed private egress')
        ctx.close()
    browser.close()
