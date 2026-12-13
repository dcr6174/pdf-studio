"""Follow each B44 media guide through the actual local picker on desktop and touch."""
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'public/samples/media-b44'
CASES = [
 ('webvtt-remove-notes','remove-two-review-notes-before-sharing-a-vtt','review.vtt','review'),
 ('webvtt-remove-notes','keep-a-telugu-caption-that-starts-with-note','styled.vtt','styled'),
 ('srt-append-segments','append-form-instructions-after-a-short-intro','walkthrough-inputs.zip','intro'),
 ('srt-append-segments','place-a-telugu-caption-segment-at-a-video-cut','lesson-inputs.zip','lesson'),
 ('wav-exact-repeat-blocks-audit','find-exact-repeated-audio-after-one-silent-block','loop.wav','mono'),
 ('wav-exact-repeat-blocks-audit','check-that-a-repeat-matches-both-stereo-channels','stereo.wav','stereo'),
]
LABELS = {
 'webvtt-remove-notes':('Remove notes','Download WebVTT','pdf-studio-vtt-without-notes.vtt','text/vtt','.vtt'),
 'srt-append-segments':('Append segments','Download SRT','pdf-studio-appended-segments.srt','application/x-subrip','.srt'),
 'wav-exact-repeat-blocks-audit':('Find repeated blocks','Download JSON report','pdf-studio-wav-exact-repeats.json','audio/wav','.wav'),
}
SETTINGS = {'intro':{'Second segment start (ms)':'2500'},'lesson':{'Second segment start (ms)':'4250'}}

def verify(path,kind,original):
    if kind in ('mono','stereo'):
        import json, io, wave
        with wave.open(io.BytesIO(original),'rb') as w:
            assert w.getsampwidth()==2 and w.getframerate()==8000
            channels=w.getnchannels()
            raw=w.readframes(w.getnframes())
        step=channels*16
        assert raw[:step]==raw[2*step:3*step] and raw[:step]!=raw[step:2*step]
        report=json.loads(path.read_text())
        assert report=={'channels':channels,'rate':8000,'frames':28 if kind=='mono' else 24,
            'framesPerBlock':8,'completeBlocks':3,'silentBlocks':1 if kind=='mono' else 0,
            'ignoredTailFrames':4 if kind=='mono' else 0,'repeats':[{'firstFrame':0,'repeatFrame':16}]}
        return
    text=path.read_text()
    times=re.findall(r'^.* --> .*$',text,re.M)
    if kind=='review':
        assert 'Boardroom 10' not in text and 'Check copy' not in text and 'intro\n' in text
        assert times==['00:00.000 --> 00:01.000 align:start','00:02.000 --> 00:03.000']
    if kind=='styled':
        assert 'NOTE: స్వాగతం' in text and 'editor comment' not in text and 'STYLE\n::cue' in text
        assert times==['00:00:00.000 --> 00:00:01.000']
    if kind=='intro':
        assert 'Choose a name.' in text and 'Open the form.' in text and 'Welcome.' in text
        assert times==['00:00:00,500 --> 00:00:01,800','00:00:02,500 --> 00:00:03,000','00:00:03,250 --> 00:00:03,750']
    if kind=='lesson':
        assert 'మొదటి భాగం' in text and 'రెండవ భాగం' in text
        assert times==['00:00:01,000 --> 00:00:04,250 X1:10','00:00:04,250 --> 00:00:05,250']

origin = sys.argv[1].rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
    for width in (1366, 360):
        mobile = width == 360
        visit = browser.new_context(viewport={'width': width, 'height': 840}, is_mobile=mobile, has_touch=mobile, accept_downloads=True, service_workers='block')
        page = visit.new_page()
        page.set_default_timeout(15000)
        leaks = []

        def tap(control):
            if mobile:
                control.tap()
            else:
                control.click()

        def guard(route):
            req = route.request
            safe = urlsplit(req.url).netloc == urlsplit(origin).netloc
            signature = unquote(req.url + str(req.headers) + (req.post_data or '')).lower()
            if any(x in signature for x in ['b44-media-private','స్వాగతం','రెండవ భాగం','boardroom 10']):
                leaks.append('private filename or payload in request')
            if not safe:
                if not re.fullmatch(r'https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js\?client=ca-pub-\d+',req.url):
                    leaks.append('unexpected external request '+req.url)
                return route.abort()
            return route.continue_()

        visit.route('**/*', guard)
        for tool, slug, filename, kind in CASES:
            guide = '/utilities/guides/'+slug
            tool_path = '/utilities/'+tool
            run, download, expected_filename, mime, ext = LABELS[tool]
            response = page.goto(origin+guide, timeout=90000)
            assert response and response.status == 200
            with page.expect_download() as sample:
                tap(page.locator(f'a[download][href="/samples/media-b44/{filename}"]'))
            original = Path(sample.value.path()).read_bytes()
            assert original == (ASSETS/filename).read_bytes()
            tap(page.locator(f'main a[href="{tool_path}"]').first)
            page.wait_for_url(origin+tool_path)
            page.wait_for_load_state('networkidle')
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            pick = page.locator('input[type=file]').first
            assert ext in pick.get_attribute('accept')
            result = page.locator('#file-utility-output')
            go = page.get_by_role('button', name=run, exact=True)
            save = page.get_by_role('button', name=download, exact=True)

            if filename.endswith('.zip'):
                from io import BytesIO
                from zipfile import ZipFile
                with ZipFile(BytesIO(original)) as archive:
                    parts=[archive.read(name) for name in archive.namelist()]
                assert len(parts)==2
            else:
                parts=[original]

            def pick_file(part_list):
                payload=[{'name':f'b44-media-private-{i+1}'+ext,'mimeType':mime,'buffer':data}
                         for i,data in enumerate(part_list)]
                pick.set_input_files(payload)

            def finish():
                pick_file(parts)
                for label, value in SETTINGS.get(kind, {}).items():
                    field=page.get_by_label(label, exact=True)
                    field.fill(value)
                tap(go)
                expect(result).not_to_have_value('',timeout=20000)
                with page.expect_download() as out:
                    tap(save)
                assert out.value.suggested_filename == expected_filename
                verify(Path(out.value.path()), kind, original)

            if filename.endswith('.zip'):
                pick_file(parts)
                swap=page.get_by_role('button',name='Swap first and second segments',exact=True)
                tap(swap)
                expect(page.get_by_text('First segment: b44-media-private-2.srt',exact=True)).to_be_visible()
                expect(page.get_by_text('Second segment: b44-media-private-1.srt',exact=True)).to_be_visible()
                tap(swap)
            tap(page.get_by_role('button', name='Try sample', exact=True))
            expect(result).not_to_have_value('',timeout=20000)
            tap(page.get_by_role('button', name='Clear', exact=True))
            expect(result).to_be_hidden()
            expect(result).to_have_value('')
            finish()
            pick_file([b'not a valid file']*len(parts))
            expect(result).to_be_hidden()
            expect(result).to_have_value('')
            tap(go)
            expect(page.get_by_role('alert')).to_be_visible()
            expect(save).to_be_disabled()
            finish()
            assert not leaks, leaks
            print('B44 MEDIA PASS', width, slug, flush=True)
        visit.close()
    browser.close()
