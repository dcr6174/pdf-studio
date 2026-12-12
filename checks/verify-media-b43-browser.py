"""Follow each B43 media guide through the actual local picker on desktop and touch."""
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'public/samples/media-b43'
CASES = [
 ('wav-peak-compressor','soften-two-sharp-speech-peaks-without-normalizing-the-clip','speech-peaks.wav','speech'),
 ('wav-peak-compressor','keep-a-stereo-pair-balanced-while-the-gain-recovers','stereo-recovery.wav','stereo'),
 ('wav-sample-bit-use-audit','check-whether-a-24-bit-archive-uses-its-low-byte','padded-mono24.wav','padded'),
 ('wav-sample-bit-use-audit','tell-a-silent-stereo-channel-from-unused-sample-bits','mixed-stereo16.wav','silent'),
 ('srt-rolling-prefix-cleaner','turn-progressive-demo-captions-into-one-new-piece-per-cue','rolling-steps.srt','rolling'),
 ('srt-rolling-prefix-cleaner','keep-a-repeated-telugu-line-and-a-new-caption-after-a-pause','gap-and-repeat.srt','gap'),
]
LABELS = {
 'wav-peak-compressor':('Compress peaks','Download WAV','pdf-studio-compressed-peaks.wav','audio/wav'),
 'wav-sample-bit-use-audit':('Audit sample bits','Download JSON report','pdf-studio-wav-bit-use.json','audio/wav'),
 'srt-rolling-prefix-cleaner':('Clean rolling prefixes','Download SRT','pdf-studio-rolling-clean.srt','application/x-subrip'),
}
SETTINGS = {'speech': {'Attack (ms)':'0','Release (ms)':'0'},
            'stereo': {'Attack (ms)':'0','Release (ms)':'1'}}

def verify(path,kind,original):
    if kind in ('padded','silent'):
        import json
        report=json.loads(path.read_text())
        assert (report['storedBits'], report['rate'], report['frames'])==((24,8000,5) if kind=='padded' else (16,8000,3))
        assert [(c['silent'],c['trailingZeroBits']) for c in report['channels']]==([(False,8)] if kind=='padded' else [(False,2),(True,None)])
        return
    if kind in ('rolling','gap'):
        text=path.read_text()
        source=original.decode('utf-8')
        assert re.findall(r'^.* --> .*$',text,re.M)==re.findall(r'^.* --> .*$',source,re.M)
        captions=[cue.splitlines()[-1] for cue in text.strip().split('\n\n')]
        assert captions==(['Open','the panel','now'] if kind=='rolling' else ['వినండి','మళ్లీ','వినండి మళ్లీ','వినండి మళ్లీ ఇప్పుడు'])
        return
    from wave import open as open_wav
    from struct import unpack
    expected=[1000,16000,22197,-22197,1000] if kind=='speech' else [22197,11098,-22197,-11098,6164,3082,6379,3190]
    with open_wav(str(path),'rb') as result:
        assert result.getnchannels()==(1 if kind=='speech' else 2) and result.getframerate()==8000 and result.getsampwidth()==2
        assert list(unpack('<'+'h'*len(expected),result.readframes(result.getnframes())))==expected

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
            if any(x in signature for x in ['b43-media-private','వినండి','మళ్లీ','open the panel']):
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
                tap(page.locator(f'a[download][href="/samples/media-b43/{filename}"]'))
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
                pick.set_input_files({'name': 'b43-media-private'+ext, 'mimeType': mime, 'buffer': data})

            def finish():
                pick_file(original)
                for label, value in SETTINGS.get(kind, {}).items():
                    field=page.get_by_label(label, exact=True)
                    field.fill(value)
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
            print('B43 MEDIA PASS', width, slug, flush=True)
        visit.close()
    browser.close()
