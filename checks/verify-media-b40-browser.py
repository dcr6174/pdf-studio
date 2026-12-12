"""Follow each B40 media guide through the actual local picker on desktop and touch."""
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'public/samples/media-b40'
CASES = [
 ('wav-to-aiff-pcm16','move-a-mono-voice-pcm-fixture-to-an-aiff-editor','voice-pcm.wav','voice'),
 ('wav-to-aiff-pcm16','check-stereo-order-before-an-aiff-handoff','stereo-master.wav','stereo'),
 ('srt-to-plain-ttml','move-a-museum-caption-track-to-plain-ttml','museum-caption.srt','museum'),
 ('srt-to-plain-ttml','convert-a-telugu-lesson-with-exact-cue-joins','telugu-lesson.srt','lesson'),
 ('wav-frequency-band-snapshot','compare-left-and-right-frequency-content-in-one-window','split-spectrum.wav','bands'),
 ('wav-frequency-band-snapshot','measure-a-mid-band-tone-after-a-silent-start','later-mid-tone.wav','later'),
]
LABELS = {
 'wav-to-aiff-pcm16':('Create AIFF','Download AIFF','pdf-studio-pcm-audio.aiff','audio/wav'),
 'srt-to-plain-ttml':('Create plain TTML','Download TTML','pdf-studio-captions.ttml','application/x-subrip'),
 'wav-frequency-band-snapshot':('Measure frequency bands','Download JSON report','pdf-studio-frequency-bands.json','audio/wav'),
}
SETTINGS = {
 'museum': {'Caption language tag':'en'},
 'lesson': {'Caption language tag':'te'},
 'bands': {'Window start (ms)':'0'},
 'later': {'Window start (ms)':'256'},
}

def verify(path,kind,original):
    from struct import unpack_from
    if kind in ('voice','stereo'):
        d=path.read_bytes()
        assert d[:4]==b'FORM' and d[8:16]==b'AIFFCOMM' and d[38:42]==b'SSND'
        rate,channels,samples=(22050,1,5) if kind=='voice' else (48000,2,6)
        assert unpack_from('>HIH',d,20)==(channels,samples//channels,16)
        assert unpack_from('>'+str(samples)+'h',d,54)==unpack_from('<'+str(samples)+'h',original,44)
        exponent,mantissa=unpack_from('>HQ',d,28)
        assert mantissa >> (16446-exponent)==rate
        return
    if kind in ('museum','lesson'):
        import xml.etree.ElementTree as ET
        d=ET.parse(path).getroot()
        assert d.attrib['{http://www.w3.org/XML/1998/namespace}lang']==('en' if kind=='museum' else 'te')
        rows=[(p.attrib['begin'],p.attrib['end'],list(p.itertext())) for p in d.findall('.//{http://www.w3.org/ns/ttml}p')]
        assert rows==([('125ms','1700ms',['Entry & exit','Use door < 3']),('2050ms','3000ms',['Lighting > normal'])] if kind=='museum' else [('10999ms','12035ms',['తెలుగు']),('12035ms','13000ms',['మరో పాఠం'])])
        return
    r=json.loads(path.read_text(encoding='utf8'))
    assert r['startFrame']==(4096 if kind=='later' else 0)
    assert r['frameCount']==2048
    assert [[b['percent'] for b in x['bandPercent']] for x in r['reports']]==([[0,100,0]] if kind=='later' else [[100,0,0],[0,0,100]])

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
            if any(x in signature for x in ['b40-media-private','తెలుగు','entry & exit','lighting > normal']):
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
            ext = Path(filename).suffix
            run, download, expected_filename, mime = LABELS[tool]
            response = page.goto(origin+guide, timeout=90000)
            assert response and response.status == 200
            with page.expect_download() as sample:
                tap(page.locator(f'a[download][href="/samples/media-b40/{filename}"]'))
            original = Path(sample.value.path()).read_bytes()
            assert original == (ASSETS/filename).read_bytes()
            tap(page.locator(f'main a[href="{tool_path}"]').first)
            page.wait_for_url(origin+tool_path)
            page.wait_for_load_state('networkidle')
            expect(page.locator(f'main a[href="{guide}"]').first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            pick = page.locator('input[type=file]').first
            assert ext in pick.get_attribute('accept')
            result = page.get_by_role('textbox', name='Result', exact=True)
            go = page.get_by_role('button', name=run, exact=True)
            save = page.get_by_role('button', name=download, exact=True)

            def pick_file(data):
                pick.set_input_files({'name': 'b40-media-private'+ext, 'mimeType': mime, 'buffer': data})

            def finish():
                pick_file(original)
                for label, value in SETTINGS.get(kind, {}).items():
                    page.get_by_label(label, exact=True).fill(value)
                tap(go)
                expect(result).not_to_have_value('')
                with page.expect_download() as out:
                    tap(save)
                assert out.value.suggested_filename == expected_filename
                verify(Path(out.value.path()), kind, original)

            tap(page.get_by_role('button', name='Try sample', exact=True))
            expect(result).not_to_have_value('')
            tap(page.get_by_role('button', name='Clear', exact=True))
            expect(result).to_have_value('')
            finish()
            pick_file(b'not a valid file')
            expect(result).to_have_value('')
            tap(go)
            expect(page.get_by_role('alert')).to_be_visible()
            expect(save).to_be_disabled()
            finish()
            assert not leaks, leaks
            print('B40 MEDIA PASS', width, slug, flush=True)
        visit.close()
    browser.close()
