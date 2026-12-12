"""Follow each B42 media guide through the actual local picker on desktop and touch."""
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'public/samples/media-b42'
CASES = [
 ('wav-stereo-width','narrow-an-interview-stereo-pair-without-changing-the-mono-sum','narrow.wav','narrow'),
 ('wav-stereo-width','widen-an-effects-bed-without-overflowing-pcm','wide.wav','wide'),
 ('wav-to-raw-pcm16','export-little-endian-mono-samples-for-an-importer','little.wav','little'),
 ('wav-to-raw-pcm16','prepare-big-endian-interleaved-samples-for-a-stereo-test','big.wav','big'),
 ('srt-directional-control-audit','locate-two-invisible-direction-marks-in-caption-lines','rtl-marks.srt','rtl'),
 ('srt-directional-control-audit','find-direction-isolates-after-an-emoji-in-a-caption-copy','isolate-marks.srt','isolation'),
]
LABELS = {
 'wav-stereo-width':('Adjust stereo width','Download WAV','pdf-studio-stereo-width.wav','audio/wav'),
 'wav-to-raw-pcm16':('Export raw PCM','Download PCM','pdf-studio-raw-audio.pcm','audio/wav'),
 'srt-directional-control-audit':('Audit direction marks','Download JSON report','pdf-studio-caption-direction-audit.json','application/x-subrip'),
}
SETTINGS = {'wide':{'Stereo width (%)':'200'},'big':{'PCM byte order':'Big-endian'}}

def verify(path,kind,original):
    if kind in ('little','big'):
        assert path.read_bytes().hex()==('0080feff0201ff7f' if kind=='little' else '0102fffe00007fff80000001')
        return
    if kind in ('rtl','isolation'):
        import json
        report=json.loads(path.read_text())
        assert report['cueCount']==(2 if kind=='rtl' else 1)
        assert report['markCount']==2
        fields=[(x['cue'],x['line'],x['column'],x['codePoint']) for x in report['entries']]
        assert fields==([('1',1,2,'U+200F'),('1',2,2,'U+061C')] if kind=='rtl' else [('7',1,2,'U+2067'),('7',1,9,'U+2069')])
        assert 'తెలుగు' not in path.read_text() and 'שלום' not in path.read_text()
        return
    from wave import open as open_wav
    from struct import unpack
    expected=[2500,1500,-250,250,2000,2000] if kind=='narrow' else [32767,-12767,-32768,32767,2000,-2000]
    with open_wav(str(path),'rb') as result:
        assert result.getnchannels()==2 and result.getframerate()==8000 and result.getsampwidth()==2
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
            if any(x in signature for x in ['b42-media-private','తెలుగు','שלום']):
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
                tap(page.locator(f'a[download][href="/samples/media-b42/{filename}"]'))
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
                pick.set_input_files({'name': 'b42-media-private'+ext, 'mimeType': mime, 'buffer': data})

            def finish():
                pick_file(original)
                for label, value in SETTINGS.get(kind, {}).items():
                    field=page.get_by_label(label, exact=True)
                    if label=='PCM byte order': field.select_option(value)
                    else: field.fill(value)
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
            print('B42 MEDIA PASS', width, slug, flush=True)
        visit.close()
    browser.close()
