"""Follow each B41 media guide through the actual local picker on desktop and touch."""
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / 'public/samples/media-b41'
CASES = [
 ('wav-high-pass-rumble-filter','strip-a-constant-offset-with-a-high-pass-copy','constant-mono.wav','dc'),
 ('wav-high-pass-rumble-filter','check-a-high-pass-transient-on-one-stereo-channel','stereo-step.wav','step'),
 ('wav-isolated-click-repair','repair-two-single-sample-clicks-in-a-mono-transfer','mono-clicks.wav','mono'),
 ('wav-isolated-click-repair','repair-channel-specific-spikes-without-mixing-stereo','stereo-clicks.wav','stereo'),
 ('srt-mask-literal-phrase','hide-a-repeated-meeting-location-in-public-captions','location.srt','srt'),
 ('srt-mask-literal-phrase','mask-a-telugu-name-without-moving-caption-boundaries','telugu-name.srt','uni'),
]
LABELS = {
 'wav-high-pass-rumble-filter':('Filter low frequencies','Download WAV','pdf-studio-high-pass.wav','audio/wav'),
 'wav-isolated-click-repair':('Repair isolated clicks','Download WAV','pdf-studio-click-repair.wav','audio/wav'),
 'srt-mask-literal-phrase':('Mask phrase','Download SRT','pdf-studio-masked-captions.srt','application/x-subrip'),
}
SETTINGS = {
 'step': {'Cutoff frequency (Hz)':'200'},
 'stereo': {'Jump threshold (PCM units)':'12000'},
 'uni': {'Exact phrase to mask':'సీత'},
}

def verify(path,kind,original):
    if kind in ('srt','uni'):
        old=original.decode('utf8')
        phrase='Hall 27' if kind=='srt' else 'సీత'
        assert path.read_text(encoding='utf8')==old.replace(phrase,'█')
        return
    from wave import open as open_wav
    from struct import unpack
    expected={
      'dc':(1,[0,0,0,0,0,0]),
      'step':(2,[0,0,855,0,730,0,624,0,533,0,456,0]),
      'mono':(1,[100,110,115,120,130,140,145,150,160,170]),
      'stereo':(2,[0,500,0,510,0,515,0,520,0,525,0,530,0,535,0,540,0,550,0,560]),
    }
    channels,samples=expected[kind]
    with open_wav(str(path),'rb') as result:
        assert result.getnchannels()==channels and result.getframerate()==8000 and result.getsampwidth()==2
        assert list(unpack('<'+'h'*len(samples),result.readframes(result.getnframes())))==samples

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
            if any(x in signature for x in ['b41-media-private','సీత','meet at hall 27','hall 28 stays']):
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
                tap(page.locator(f'a[download][href="/samples/media-b41/{filename}"]'))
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
                pick.set_input_files({'name': 'b41-media-private'+ext, 'mimeType': mime, 'buffer': data})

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
            print('B41 MEDIA PASS', width, slug, flush=True)
        visit.close()
    browser.close()
